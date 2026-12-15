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

function continenteAuthError(code, message) {
    var e = new Error(message);
    e.code = code;
    return e;
}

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
        throw continenteAuthError('auth_expired', 'login Continente expirado (' + (body.error || res.status) + ')');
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
    if (!env || !env.CONTINENTE_KV) throw continenteAuthError('not_configured', 'Continente não configurado');
    var auth = await env.CONTINENTE_KV.get(CONTINENTE_KV_KEY, 'json');
    if (!auth || !auth.refresh_token) throw continenteAuthError('not_configured', 'Continente não configurado');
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
        if (res.status === 401) throw continenteAuthError('auth_expired', 'login Continente recusado (401)');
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

// Abre uma sessão MCP com o token do dono e devolve uma função para chamar ferramentas.
async function openContinenteSession(env) {
    var token = await getContinenteToken(env);
    var init = await mcpRequest(token, null, {
        jsonrpc: '2.0', id: 1, method: 'initialize',
        params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'BoraAli', version: '1.0' } }
    });
    var sid = init.sessionId;
    await mcpRequest(token, sid, { jsonrpc: '2.0', method: 'notifications/initialized' });
    var nextId = 2;
    return async function callTool(name, args) {
        var call = await mcpRequest(token, sid, {
            jsonrpc: '2.0', id: nextId++, method: 'tools/call', params: { name: name, arguments: args }
        });
        var result = call.data && call.data.result;
        if (!result) throw new Error('MCP sem resultado');
        var payload = result.structuredContent;
        if (!payload && result.content && result.content[0] && result.content[0].text) {
            try { payload = JSON.parse(result.content[0].text); } catch (e) { payload = null; }
        }
        if (result.isError || !payload) {
            throw new Error('MCP: ' + ((result.content && result.content[0] && result.content[0].text) || 'resposta inválida').slice(0, 160));
        }
        return payload;
    };
}

async function searchContinenteMcp(query, env) {
    var callTool = await openContinenteSession(env);
    var payload = await callTool('search_product', { query: query, limit: 20 });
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

// === Carrinho Continente (só para o dono do proxy) ===
const FIREBASE_PROJECT_ID = 'boraali-87a41';
const FIREBASE_JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const MAX_BASKET_ITEMS = 40;
var firebaseKeys = null; // { keys, expiresAt }

function b64urlToBytes(str) {
    var b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
}

function b64urlToJson(str) {
    return JSON.parse(new TextDecoder().decode(b64urlToBytes(str)));
}

async function getFirebaseKeys() {
    if (firebaseKeys && firebaseKeys.expiresAt > Date.now()) return firebaseKeys.keys;
    var res = await fetch(FIREBASE_JWKS_URL);
    if (!res.ok) throw new Error('chaves Firebase indisponíveis');
    var body = await res.json();
    var maxAge = parseInt(firstMatch(/max-age=(\d+)/, res.headers.get('cache-control') || ''), 10) || 3600;
    firebaseKeys = { keys: body.keys || [], expiresAt: Date.now() + maxAge * 1000 };
    return firebaseKeys.keys;
}

// Valida um ID token do Firebase Auth (RS256) e devolve o uid.
export async function verifyFirebaseIdToken(idToken) {
    var parts = String(idToken || '').split('.');
    if (parts.length !== 3) throw new Error('token inválido');
    var header = b64urlToJson(parts[0]);
    var payload = b64urlToJson(parts[1]);
    if (header.alg !== 'RS256' || !header.kid) throw new Error('token inválido');
    var jwk = (await getFirebaseKeys()).filter(function (k) { return k.kid === header.kid; })[0];
    if (!jwk) throw new Error('token inválido');
    var key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    var ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlToBytes(parts[2]),
        new TextEncoder().encode(parts[0] + '.' + parts[1]));
    var now = Math.floor(Date.now() / 1000);
    if (!ok ||
        payload.aud !== FIREBASE_PROJECT_ID ||
        payload.iss !== 'https://securetoken.google.com/' + FIREBASE_PROJECT_ID ||
        !(payload.exp > now) || payload.iat > now + 300 ||
        !payload.sub) {
        throw new Error('token inválido');
    }
    return payload.sub;
}

async function getRequestUid(request) {
    var auth = request.headers.get('Authorization') || '';
    if (auth.indexOf('Bearer ') !== 0) return null;
    try { return await verifyFirebaseIdToken(auth.slice(7)); } catch (e) { return null; }
}

function isOwner(uid, env) {
    if (!uid) return false;
    return String((env && env.OWNER_UIDS) || '').split(',').map(function (s) { return s.trim(); }).indexOf(uid) !== -1;
}

// Adiciona produtos ao carrinho Continente do dono, um a um (add_to_basket não é idempotente: sem novas tentativas).
async function addToContinenteBasket(items, env) {
    var callTool = await openContinenteSession(env);
    var results = [];
    for (var i = 0; i < items.length; i++) {
        var it = items[i];
        try {
            var r = await callTool('add_to_basket', { productId: it.sku, quantity: it.quantity });
            results.push({ sku: it.sku, ok: r.status === 'success' || r.success === true, status: r.status || null, summary: r.summary || '' });
        } catch (err) {
            results.push({ sku: it.sku, ok: false, status: 'error', summary: String((err && err.message) || err) });
        }
    }
    var basket = null;
    try {
        var b = await callTool('view_basket', {});
        var t = b.totals || {};
        basket = { totalItems: t.totalItems, totalCents: toCents(t.totalEur), minOrderCents: toCents(t.minOrderEur) };
    } catch (e) { /* o carrinho foi alterado mesmo que a leitura final falhe */ }
    return { results: results, basket: basket };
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
        headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
        headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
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
        var url = new URL(request.url);

        if (url.pathname === '/continente/status' && request.method === 'GET') {
            var statusUid = await getRequestUid(request);
            var owner = isOwner(statusUid, env);
            var configured = false;
            var basketScope = false;
            var state = 'not_configured';
            if (owner && env.CONTINENTE_KV) {
                var auth = await env.CONTINENTE_KV.get(CONTINENTE_KV_KEY, 'json');
                configured = !!(auth && auth.refresh_token);
                basketScope = configured && String(auth.scope || '').split(' ').indexOf('basket:write') !== -1;
                if (configured && !basketScope) {
                    state = 'scope_missing';
                } else if (configured) {
                    try {
                        await getContinenteToken(env);
                        state = 'ok';
                    } catch (err) {
                        state = (err && err.code === 'not_configured') ? 'not_configured' : 'expired';
                    }
                }
            }
            return json({ owner: owner, configured: configured, basket: basketScope && state === 'ok', state: state }, 200, Object.assign({ 'Cache-Control': 'no-store' }, cors));
        }
        if (url.pathname === '/continente/basket' && request.method === 'POST') {
            if (!isOwner(await getRequestUid(request), env)) return json({ error: 'sem permissão' }, 403, cors);
            var body = await request.json().catch(function () { return null; });
            var items = (body && Array.isArray(body.items) ? body.items : []).map(function (it) {
                return { sku: String((it && it.sku) || '').replace(/[^0-9A-Za-z_-]/g, '').slice(0, 30), quantity: Math.min(99, Math.max(1, parseInt(it && it.quantity, 10) || 1)) };
            }).filter(function (it) { return it.sku; });
            if (!items.length) return json({ error: 'sem artigos' }, 400, cors);
            if (items.length > MAX_BASKET_ITEMS) return json({ error: 'demasiados artigos' }, 400, cors);
            try {
                return json(await addToContinenteBasket(items, env), 200, Object.assign({ 'Cache-Control': 'no-store' }, cors));
            } catch (err) {
                var errCode = (err && err.code) || 'upstream';
                var errStatus = errCode === 'auth_expired' ? 401 : (errCode === 'not_configured' ? 503 : 502);
                return json({ error: String((err && err.message) || err), code: errCode }, errStatus, cors);
            }
        }
        if (request.method !== 'GET') return json({ error: 'method' }, 405, cors);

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
