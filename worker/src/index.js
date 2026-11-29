// BoraAli — proxy de preços de supermercados (Cloudflare Worker, plano grátis).
//
// GET /search?q=leite&stores=continente,auchan,pingodoce,lidl&limit=8
//   → { query, results: { continente: { ok, products: [...] }, lidl: { ok: false, error } } }
// GET /stores → lista das lojas suportadas
//
// Cada produto: { id, name, brand, priceCents, unitPrice, size, category, image, url }
// Continente: usa o MCP oficial (https://mcp.continente.pt/mcp) com o login do dono do proxy,
// só com permissão catalog:read. O acesso fica no KV CONTINENTE_KV (ver scripts/continente-login.mjs).
// Restantes lojas: não têm API pública, por isso isto lê as páginas de pesquisa dos sites.
// Se um site mudar, só o parser dessa loja deixa de funcionar (as outras continuam).

const CACHE_TTL_SECONDS = 6 * 60 * 60;
const FETCH_TIMEOUT_MS = 9000;
const MAX_LIMIT = 15;
const DEFAULT_ORIGINS = 'https://lcpiteira.github.io,http://localhost,http://127.0.0.1';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

// === Lojas ===
export const STORES = {
    continente: {
        label: 'Continente',
        search: searchContinenteMcp
    },
    auchan: {
        label: 'Auchan',
        url: function (q) { return 'https://www.auchan.pt/pt/pesquisa?q=' + encodeURIComponent(q); },
        parse: parseAuchan
    },
    pingodoce: {
        label: 'Pingo Doce',
        url: function (q) { return 'https://www.pingodoce.pt/on/demandware.store/Sites-pingo-doce-Site/default/Search-Show?q=' + encodeURIComponent(q); },
        parse: parsePingoDoce
    },
    lidl: {
        label: 'Lidl',
        url: function (q) { return 'https://www.lidl.pt/q/api/search?q=' + encodeURIComponent(q) + '&assortment=PT&locale=pt_PT&version=v2.0.0'; },
        parse: parseLidl
    }
};

// === Helpers ===
const ENTITIES = {
    quot: '"', amp: '&', apos: "'", lt: '<', gt: '>', nbsp: ' ', euro: '€', ordm: 'º', ordf: 'ª', deg: '°',
    aacute: 'á', agrave: 'à', acirc: 'â', atilde: 'ã', eacute: 'é', egrave: 'è', ecirc: 'ê', iacute: 'í',
    oacute: 'ó', ocirc: 'ô', otilde: 'õ', uacute: 'ú', ccedil: 'ç', uuml: 'ü',
    Aacute: 'Á', Agrave: 'À', Acirc: 'Â', Atilde: 'Ã', Eacute: 'É', Ecirc: 'Ê', Iacute: 'Í',
    Oacute: 'Ó', Ocirc: 'Ô', Otilde: 'Õ', Uacute: 'Ú', Ccedil: 'Ç'
};

export function decodeEntities(str) {
    if (!str) return '';
    return str.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, function (m, e) {
        if (e[0] === '#') {
            var code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
            return isNaN(code) ? m : String.fromCodePoint(code);
        }
        return Object.prototype.hasOwnProperty.call(ENTITIES, e) ? ENTITIES[e] : m;
    });
}

function cleanText(str) {
    return decodeEntities(String(str || '').replace(/<[^>]*>/g, ' ')).replace(/[​]/g, '').replace(/\s+/g, ' ').trim();
}

function toCents(value) {
    var n = typeof value === 'number' ? value : parseFloat(String(value || '').replace(',', '.'));
    return isFinite(n) && n > 0 ? Math.round(n * 100) : null;
}

function absUrl(base, href) {
    if (!href) return null;
    try { return new URL(decodeEntities(href), base).href; } catch (e) { return null; }
}

function firstMatch(re, str) {
    var m = re.exec(str);
    return m ? m[1] : null;
}

// Parte o HTML em blocos que começam no marcador de cada cartão de produto.
function splitTiles(html, marker) {
    var tiles = [];
    var idx = html.indexOf(marker);
    while (idx !== -1) {
        var next = html.indexOf(marker, idx + marker.length);
        tiles.push(html.slice(idx, next === -1 ? idx + 20000 : next));
        idx = next;
    }
    return tiles;
}

function parseJsonAttr(raw) {
    try { return JSON.parse(decodeEntities(raw)); } catch (e) { return null; }
}

function dedupe(products) {
    var seen = {};
    return products.filter(function (p) {
        if (!p || !p.name || !p.priceCents) return false;
        var key = p.id || p.name;
        if (seen[key]) return false;
        seen[key] = true;
        return true;
    });
}

// === Parsers ===
export function parseAuchan(html) {
    var base = 'https://www.auchan.pt/';
    return dedupe(splitTiles(html, 'data-gtm-new="').map(function (tile) {
        var data = parseJsonAttr(firstMatch(/data-gtm-new="([^"]*)"/, tile));
        if (!data) return null;
        return {
            id: String(data.item_id || ''),
            name: cleanText(data.item_name),
            brand: cleanText(data.item_brand),
            priceCents: toCents(data.price),
            unitPrice: cleanText(firstMatch(/auc-measures--price-per-unit[^"]*"[^>]*>([^<]*)</, tile)) || null,
            size: null,
            category: cleanText(data.item_category4 || data.item_category3 || data.item_category2 || data.item_category),
            image: absUrl(base, firstMatch(/data-src="([^"]+)"/, tile)),
            url: absUrl(base, firstMatch(/<a href="(\/pt\/[^"]+\.html)"/, tile))
        };
    }));
}

export function parsePingoDoce(html) {
    var base = 'https://www.pingodoce.pt/';
    return dedupe(splitTiles(html, 'class="product-tile-pd"').map(function (tile) {
        var info = parseJsonAttr(firstMatch(/data-gtm-info='([^']*)'/, tile));
        var data = info && info.items && info.items[0];
        if (!data) return null;
        var unitText = cleanText(firstMatch(/class="product-unit"[^>]*>([\s\S]*?)<\/(?:span|div|p)>/, tile));
        var unitParts = unitText ? unitText.split('|') : [];
        return {
            id: String(data.item_id || ''),
            name: cleanText(data.item_name),
            brand: cleanText(data.item_brand),
            priceCents: toCents(data.price),
            unitPrice: unitParts.length > 1 ? unitParts[1].trim() : null,
            size: unitParts.length ? unitParts[0].trim() : null,
            category: cleanText(data.item_category || data.item_category2),
            image: absUrl(base, firstMatch(/class="product-tile-component-image"[^>]*src="([^"]+)"/, tile)),
            url: absUrl(base, firstMatch(/class="product-tile-image-link" href="([^"]+)"/, tile))
        };
    }));
}

export function parseLidl(text) {
    var json;
    try { json = JSON.parse(text); } catch (e) { return []; }
    var items = (json && json.items) || [];
    return dedupe(items.map(function (it) {
        var d = it && it.gridbox && it.gridbox.data;
        if (!d || !d.price || !d.price.price) return null;
        var keyfacts = d.keyfacts || {};
        var cat = String(keyfacts.wonCategoryPrimary || d.category || '').split('/');
        return {
            id: String(d.productId || d.itemId || ''),
            name: cleanText(d.fullTitle || d.title),
            brand: cleanText(d.brand && d.brand.name),
            priceCents: toCents(d.price.price),
            unitPrice: d.price.basePrice && d.price.basePrice.text ? cleanText(d.price.basePrice.text) + ' €' : null,
            size: d.price.packaging && d.price.packaging.text ? cleanText(d.price.packaging.text) : null,
            category: cleanText(cat[cat.length - 1]),
            image: d.image || null,
            url: absUrl('https://www.lidl.pt/', d.canonicalUrl)
        };
    }));
}

// === Continente (MCP oficial) ===
const CONTINENTE_ISSUER = 'https://mcp.continente.pt';
const CONTINENTE_MCP = 'https://mcp.continente.pt/mcp';
const CONTINENTE_KV_KEY = 'continente_auth';
var continenteRefreshing = null; // evita refrescar o token duas vezes em paralelo no mesmo isolate

async function refreshContinenteToken(env, auth) {
    var res = await fetch(CONTINENTE_ISSUER + '/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            grant_type: 'refresh_token',
            refresh_token: auth.refresh_token,
            client_id: auth.client_id,
            resource: CONTINENTE_MCP
        })
    });
    var body = await res.json().catch(function () { return {}; });
    if (!res.ok || !body.access_token) {
        // Outro pedido pode ter rodado o refresh token entretanto: volta a ler o KV uma vez.
        var latest = await env.CONTINENTE_KV.get(CONTINENTE_KV_KEY, 'json');
        if (latest && latest.access_token && latest.expires_at > Date.now() + 60000) return latest.access_token;
        throw new Error('login Continente expirado (' + (body.error || res.status) + ')');
    }
    var next = Object.assign({}, auth, {
        access_token: body.access_token,
        refresh_token: body.refresh_token || auth.refresh_token,
        expires_at: Date.now() + (Number(body.expires_in) || 3600) * 1000,
        updated_at: new Date().toISOString()
    });
    await env.CONTINENTE_KV.put(CONTINENTE_KV_KEY, JSON.stringify(next));
    return next.access_token;
}

async function getContinenteToken(env) {
    if (!env || !env.CONTINENTE_KV) throw new Error('Continente não configurado');
    var auth = await env.CONTINENTE_KV.get(CONTINENTE_KV_KEY, 'json');
    if (!auth || !auth.refresh_token) throw new Error('Continente não configurado');
    if (auth.access_token && auth.expires_at > Date.now() + 60000) return auth.access_token;
    if (!continenteRefreshing) {
        continenteRefreshing = refreshContinenteToken(env, auth).finally(function () { continenteRefreshing = null; });
    }
    return continenteRefreshing;
}

// Faz um pedido JSON-RPC ao MCP; a resposta pode vir em JSON ou em SSE.
async function mcpRequest(token, sessionId, message) {
    var headers = {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
        'MCP-Protocol-Version': '2025-06-18'
    };
    if (sessionId) headers['Mcp-Session-Id'] = sessionId;
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, FETCH_TIMEOUT_MS);
    try {
        var res = await fetch(CONTINENTE_MCP, { method: 'POST', headers: headers, body: JSON.stringify(message), signal: controller.signal });
        if (res.status === 401) throw new Error('login Continente recusado (401)');
        if (!res.ok && res.status !== 202) throw new Error('MCP HTTP ' + res.status);
        var text = await res.text();
        var data = null;
        if (message.id !== undefined && text) {
            if ((res.headers.get('content-type') || '').indexOf('text/event-stream') !== -1) {
                text.split('\n').forEach(function (line) {
                    if (line.indexOf('data:') !== 0) return;
                    try {
                        var msg = JSON.parse(line.slice(5));
                        if (msg.id === message.id) data = msg;
                    } catch (e) { /* linha incompleta */ }
                });
            } else {
                data = JSON.parse(text);
            }
            if (!data) throw new Error('MCP sem resposta');
            if (data.error) throw new Error('MCP: ' + (data.error.message || 'erro'));
        }
        return { data: data, sessionId: res.headers.get('mcp-session-id') || sessionId };
    } finally {
        clearTimeout(timer);
    }
}

async function searchContinenteMcp(query, env) {
    var token = await getContinenteToken(env);
    var init = await mcpRequest(token, null, {
        jsonrpc: '2.0', id: 1, method: 'initialize',
        params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'BoraAli', version: '1.0' } }
    });
    var sid = init.sessionId;
    await mcpRequest(token, sid, { jsonrpc: '2.0', method: 'notifications/initialized' });
    var call = await mcpRequest(token, sid, {
        jsonrpc: '2.0', id: 2, method: 'tools/call',
        params: { name: 'search_product', arguments: { query: query, limit: 20 } }
    });
    var result = call.data && call.data.result;
    if (!result) return [];
    var payload = result.structuredContent;
    if (!payload && result.content && result.content[0] && result.content[0].text) {
        try { payload = JSON.parse(result.content[0].text); } catch (e) { payload = null; }
    }
    if (result.isError || !payload) throw new Error('MCP: ' + ((result.content && result.content[0] && result.content[0].text) || 'resposta inválida').slice(0, 120));
    if (payload.status === 'failed' || payload.status === 'needs_user_action') throw new Error('MCP: ' + (payload.summary || payload.status));
    return dedupe((payload.results || []).filter(function (p) { return p.available !== false; }).map(function (p) {
        return {
            id: String(p.sku || ''),
            name: cleanText(p.name),
            brand: '',
            priceCents: toCents(p.priceEur),
            unitPrice: null,
            size: null,
            category: '',
            image: p.imageUrl || null,
            url: 'https://www.continente.pt/pesquisa/?q=' + encodeURIComponent(p.name || query)
        };
    }));
}

// === Pesquisa ===
async function fetchWithTimeout(url) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, FETCH_TIMEOUT_MS);
    try {
        return await fetch(url, {
            signal: controller.signal,
            redirect: 'follow',
            headers: {
                'User-Agent': UA,
                'Accept': 'text/html,application/json;q=0.9,*/*;q=0.8',
                'Accept-Language': 'pt-PT,pt;q=0.9'
            }
        });
    } finally {
        clearTimeout(timer);
    }
}

async function searchStore(key, query, limit, ctx, env) {
    var store = STORES[key];
    var cache = typeof caches !== 'undefined' ? caches.default : null;
    var cacheKey = new Request('https://cache.borali/' + key + '?q=' + encodeURIComponent(query.toLowerCase()));
    if (cache) {
        var hit = await cache.match(cacheKey);
        if (hit) {
            var cached = await hit.json();
            return { ok: true, cached: true, products: cached.slice(0, limit) };
        }
    }
    var products;
    if (store.search) {
        products = await store.search(query, env);
    } else {
        var res = await fetchWithTimeout(store.url(query));
        if (!res.ok) throw new Error('HTTP ' + res.status);
        products = store.parse(await res.text());
    }
    if (cache) {
        var toCache = new Response(JSON.stringify(products), {
            headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=' + CACHE_TTL_SECONDS }
        });
        var put = cache.put(cacheKey, toCache);
        if (ctx && ctx.waitUntil) ctx.waitUntil(put); else await put;
    }
    return { ok: true, products: products.slice(0, limit) };
}

export async function search(query, storeKeys, limit, ctx, env) {
    var results = {};
    await Promise.all(storeKeys.map(async function (key) {
        try {
            results[key] = await searchStore(key, query, limit, ctx, env);
        } catch (err) {
            results[key] = { ok: false, error: err && err.name === 'AbortError' ? 'timeout' : String((err && err.message) || err) };
        }
    }));
    return results;
}

// === HTTP ===
function corsHeaders(request, env) {
    var origin = request.headers.get('Origin') || '';
    var allowed = String((env && env.ALLOWED_ORIGINS) || DEFAULT_ORIGINS).split(',').map(function (s) { return s.trim(); });
    var ok = allowed.some(function (a) {
        return origin === a || (a.indexOf('http://localhost') === 0 || a.indexOf('http://127.0.0.1') === 0) && origin.indexOf(a + ':') === 0;
    });
    var headers = { 'Vary': 'Origin' };
    if (ok) {
        headers['Access-Control-Allow-Origin'] = origin;
        headers['Access-Control-Allow-Methods'] = 'GET, OPTIONS';
        headers['Access-Control-Max-Age'] = '86400';
    }
    return headers;
}

function json(body, status, extra) {
    return new Response(JSON.stringify(body), {
        status: status || 200,
        headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, extra || {})
    });
}

export default {
    async fetch(request, env, ctx) {
        var cors = corsHeaders(request, env);
        if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
        if (request.method !== 'GET') return json({ error: 'method' }, 405, cors);

        var url = new URL(request.url);
        if (url.pathname === '/stores') {
            return json(Object.keys(STORES).map(function (k) { return { key: k, label: STORES[k].label }; }), 200, cors);
        }
        if (url.pathname !== '/search') return json({ error: 'not found' }, 404, cors);

        var query = (url.searchParams.get('q') || '').trim().slice(0, 80);
        if (query.length < 2) return json({ error: 'q demasiado curto' }, 400, cors);
        var requested = (url.searchParams.get('stores') || Object.keys(STORES).join(',')).split(',');
        var storeKeys = requested.filter(function (k, i) { return STORES[k] && requested.indexOf(k) === i; });
        if (!storeKeys.length) return json({ error: 'nenhuma loja válida' }, 400, cors);
        var limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(url.searchParams.get('limit'), 10) || 8));

        var results = await search(query, storeKeys, limit, ctx, env);
        return json({ query: query, results: results }, 200, Object.assign({ 'Cache-Control': 'public, max-age=600' }, cors));
    }
};
