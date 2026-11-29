#!/usr/bin/env node
// Gera screenshots do site sem backend real e sem rede, para pré-visualizar alterações nos issues.
// Núcleo genérico (claude-issue-kit). O que é específico do projeto está em scripts/preview.config.mjs.
//
// Uso:  node scripts/preview.mjs <spec.json> [pastaDeSaida=.preview]
//       node scripts/preview.mjs --default            (ecrãs principais definidos na configuração)
//       node scripts/preview.mjs --help               (ecrãs, passos e dados de demonstração deste projeto)
//
// spec.json:
// {
//   "prototype": true,                      // true = ainda não está no código (protótipo do plano)
//   "mockAI": { ... },                       // resposta simulada do Gemini (objeto ou texto); opcional
//   "shots": [{
//     "name": "lista-telemovel",             // [a-z0-9-]
//     "caption": "Lista de compras no telemóvel",
//     "screen": "list",                      // ecrã pré-definido em preview.config.mjs (rota + passos); opcional
//     "route": "#/notes",                    // sufixo do URL (hash ou ?query); opcional
//     "theme": "light" | "dark",             // omissível: light
//     "viewport": "mobile" | "desktop",      // omissível: mobile
//     "seed": { ... },                       // fundido em profundidade com os dados de demonstração (null apaga); false = sem sessão
//     "steps": [ {"click":"sel"}, {"fill":["sel","texto"]}, {"press":"Enter"}, {"hover":"sel"},
//                {"wait":300}, {"select":"sel"}, {"longpress":"sel"}, {"eval":"js"} ],
//     "selector": ".card",                   // opcional: fotografa só este elemento
//     "fullPage": false
//   }]
// }
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const config = (await import(pathToFileURL(path.join(HERE, 'preview.config.mjs')).href)).default;

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};
const VIEWPORTS = {
  desktop: { viewport: { width: 1280, height: 800 } },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
const ALWAYS_ALLOWED = [/(^|\.)fonts\.(googleapis|gstatic)\.com$/];

// ---------- servidor estático do repositório (config.rewrite permite alterar ficheiros só para a pré-visualização) ----------
async function startServer() {
  const server = http.createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p === '/') p = `/${config.entry || 'index.html'}`;
      const file = path.join(ROOT, p);
      if (!file.startsWith(ROOT) || file.includes(`${path.sep}.`)) throw new Error('fora do âmbito');
      let body = await fs.readFile(file);
      const rewrite = config.rewrite?.[p];
      if (rewrite) body = Buffer.from(rewrite(body.toString()));
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}

// ---------- passos ----------
async function runSteps(page, steps = []) {
  for (const s of steps) {
    if (s.click) await page.click(s.click, { timeout: 5000 });
    else if (s.fill) await page.fill(s.fill[0], String(s.fill[1]), { timeout: 5000 });
    else if (s.press) await page.keyboard.press(s.press);
    else if (s.hover) await page.hover(s.hover, { timeout: 5000 });
    else if (s.wait) await page.waitForTimeout(Math.min(+s.wait, 5000));
    else if (s.eval) await page.evaluate(s.eval);
    else if (s.select) {
      await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        const r = document.createRange();
        r.selectNodeContents(el);
        const g = getSelection();
        g.removeAllRanges();
        g.addRange(r);
      }, s.select);
      await page.waitForTimeout(900);
    } else if (s.longpress) {
      const box = await (await page.waitForSelector(s.longpress, { timeout: 5000 })).boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(700);
      await page.mouse.up();
      await page.waitForTimeout(500);
    } else throw new Error(`passo desconhecido: ${JSON.stringify(s)}`);
    await page.waitForTimeout(120);
  }
}

// Fusão em profundidade para "seed": objetos fundem-se, null apaga a chave, o resto substitui.
function deepMerge(base, over) {
  if (!over || typeof over !== 'object' || Array.isArray(over)) return over;
  const out = base && typeof base === 'object' && !Array.isArray(base) ? { ...base } : {};
  for (const [k, v] of Object.entries(over)) {
    if (v === null) delete out[k];
    else out[k] = deepMerge(out[k], v);
  }
  return out;
}

// Resposta simulada do Gemini (generativelanguage.googleapis.com)
function geminiMock(mockAI) {
  if (Array.isArray(mockAI?.parts)) return { candidates: [{ content: { role: 'model', parts: mockAI.parts } }] };
  const text = typeof mockAI === 'string' ? mockAI : JSON.stringify(mockAI);
  return { candidates: [{ content: { role: 'model', parts: [{ text }] } }] };
}

function help() {
  const screens = Object.entries(config.screens || {}).map(([k, v]) => `  ${k.padEnd(14)} ${v.label || ''}`).join('\n');
  console.log(`Ecrãs pré-definidos ("screen"):\n${screens || '  (nenhum)'}\n\n${config.notes || ''}`);
}

async function main() {
  const [arg, outArg] = process.argv.slice(2);
  if (!arg) {
    console.error('Uso: node scripts/preview.mjs <spec.json | --default | --help> [pastaDeSaida]');
    process.exit(2);
  }
  if (arg === '--help') return help();
  const spec = arg === '--default' ? { shots: config.defaultShots || [] } : JSON.parse(await fs.readFile(arg, 'utf8'));
  const out = path.resolve(outArg || '.preview');
  await fs.mkdir(out, { recursive: true });

  const intercepts = await Promise.all(
    (config.intercept || []).map(async (i) => ({ ...i, body: i.file ? await fs.readFile(path.join(HERE, i.file), 'utf8') : i.body ?? '' })),
  );

  const { server, base } = await startServer();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const done = [];
  try {
    for (const shot of spec.shots || []) {
      if (!/^[a-z0-9-]+$/.test(shot.name || '')) throw new Error(`nome inválido: ${shot.name}`);
      const preset = shot.screen ? config.screens?.[shot.screen] : null;
      if (shot.screen && !preset) throw new Error(`ecrã desconhecido: ${shot.screen} (ver --help)`);
      const theme = shot.theme === 'dark' ? 'dark' : 'light';
      const viewport = shot.viewport === 'desktop' ? 'desktop' : 'mobile';
      const context = await browser.newContext({ ...VIEWPORTS[viewport], colorScheme: theme, locale: config.locale || 'pt-PT' });
      const page = await context.newPage();
      page.on('pageerror', (e) => console.warn(`  [${shot.name}] erro na página: ${e.message}`));

      // sem rede externa (determinístico): só o servidor local, fontes, substituições e IA simulada
      await page.route('**/*', (route) => {
        const url = route.request().url();
        const u = new URL(url);
        const hit = intercepts.find((i) => i.match.test(url));
        if (hit) return route.fulfill({ contentType: hit.contentType || 'text/javascript', body: hit.body });
        if (u.hostname === '127.0.0.1' || ALWAYS_ALLOWED.some((r) => r.test(u.hostname))) return route.continue();
        if (u.hostname === 'generativelanguage.googleapis.com' && spec.mockAI !== undefined) {
          return route.fulfill({ contentType: 'application/json', body: JSON.stringify(geminiMock(spec.mockAI)) });
        }
        return route.abort();
      });

      const seed = shot.seed === false ? null : deepMerge(config.seed(), shot.seed || {});
      if (config.init) await context.addInitScript(config.init, { theme, seed, mockAI: spec.mockAI !== undefined });

      const route = shot.route ?? preset?.route ?? '';
      await page.goto(`${base}/${config.entry || 'index.html'}${route}`, { waitUntil: 'domcontentloaded' });
      if (config.ready) await page.waitForFunction(config.ready, { loggedIn: !!seed }, { timeout: 10000 });
      await page.evaluate(() => document.fonts.ready);
      await runSteps(page, [...(preset?.steps || []), ...(shot.steps || [])]);
      await page.waitForTimeout(300);

      const file = path.join(out, `${shot.name}.png`);
      if (shot.selector) await (await page.waitForSelector(shot.selector, { timeout: 5000 })).screenshot({ path: file });
      else await page.screenshot({ path: file, fullPage: !!shot.fullPage });
      done.push({ file: `${shot.name}.png`, caption: shot.caption || shot.name, viewport });
      console.log(`ok  ${shot.name}`);
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  await fs.writeFile(path.join(out, 'captions.json'), JSON.stringify({ prototype: !!spec.prototype, files: done }, null, 2));
  console.log(`${done.length} imagens em ${out}`);
}

main().catch((e) => {
  console.error('erro:', e.message);
  process.exit(1);
});
