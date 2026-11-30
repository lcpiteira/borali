#!/usr/bin/env node
// Login único no MCP oficial do Continente para o proxy de preços do BoraAli.
//
// Uso (na pasta worker/):  node scripts/continente-login.mjs
//
// 1. Regista (uma vez) um cliente OAuth "BoraAli" com endereço de regresso em localhost.
// 2. Abre o browser na página de login do Continente: entras TU com a tua conta.
// 3. Recebe o código em http://localhost:8765/callback e troca-o por tokens
//    (catalog:read para preços; basket:read/basket:write para o carrinho do dono; nunca order:create).
// 4. Guarda { client_id, refresh_token } no KV do Worker (binding CONTINENTE_KV) com o wrangler.
//
// Os tokens nunca são mostrados no ecrã. O ficheiro temporário é apagado no fim.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const ISSUER = 'https://mcp.continente.pt';
const RESOURCE = 'https://mcp.continente.pt/mcp';
const PORT = 8765;
const REDIRECT_URI = `http://localhost:${PORT}/callback`;
const SCOPE = 'catalog:read basket:read basket:write';
const KV_BINDING = 'CONTINENTE_KV';
const KV_KEY = 'continente_auth';

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function registerClient() {
  const res = await fetch(`${ISSUER}/oauth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_name: 'BoraAli',
      redirect_uris: [REDIRECT_URI],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
      scope: SCOPE,
    }),
  });
  const body = await res.json();
  if (!res.ok || !body.client_id) throw new Error(`Registo falhou: ${body.error || res.status} ${body.error_description || ''}`);
  return body.client_id;
}

function waitForCode(expectedState) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, `http://localhost:${PORT}`);
      if (url.pathname !== '/callback') { res.writeHead(404).end(); return; }
      const error = url.searchParams.get('error');
      const code = url.searchParams.get('code');
      const ok = !error && code && url.searchParams.get('state') === expectedState;
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(ok
        ? '<h2>✅ Continente ligado ao BoraAli.</h2><p>Podes fechar esta janela e voltar ao terminal.</p>'
        : `<h2>❌ Não foi possível ligar.</h2><p>${error || 'Resposta inválida'}</p>`);
      server.close();
      if (ok) resolve(code); else reject(new Error(error || 'state inválido ou código em falta'));
    });
    server.listen(PORT, '127.0.0.1');
    setTimeout(() => { server.close(); reject(new Error('Tempo esgotado (5 min) à espera do login')); }, 5 * 60 * 1000);
  });
}

async function exchangeCode(clientId, code, verifier) {
  const res = await fetch(`${ISSUER}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
      client_id: clientId,
      code_verifier: verifier,
      resource: RESOURCE,
    }),
  });
  const body = await res.json();
  if (!res.ok || !body.refresh_token) throw new Error(`Troca do código falhou: ${body.error || res.status} ${body.error_description || ''}`);
  return body;
}

async function main() {
  console.log('A registar o cliente BoraAli no Continente…');
  const clientId = await registerClient();

  const verifier = b64url(crypto.randomBytes(48));
  const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
  const state = b64url(crypto.randomBytes(16));
  const authUrl = `${ISSUER}/oauth/authorize?` + new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    scope: SCOPE,
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    resource: RESOURCE,
  });

  const codePromise = waitForCode(state);
  console.log('\nA abrir o browser para entrares com a tua conta Continente.');
  console.log('Se não abrir, copia este endereço para o browser:\n' + authUrl + '\n');
  spawnSync(process.platform === 'darwin' ? 'open' : 'xdg-open', [authUrl], { stdio: 'ignore' });

  const code = await codePromise;
  const tokens = await exchangeCode(clientId, code, verifier);

  const auth = {
    client_id: clientId,
    refresh_token: tokens.refresh_token,
    access_token: tokens.access_token,
    expires_at: Date.now() + (Number(tokens.expires_in) || 3600) * 1000,
    scope: tokens.scope || SCOPE,
    updated_at: new Date().toISOString(),
  };
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'borali-')), 'auth.json');
  fs.writeFileSync(tmp, JSON.stringify(auth), { mode: 0o600 });
  try {
    console.log('A guardar o acesso no KV do Worker (wrangler)…');
    execFileSync('npx', ['wrangler', 'kv', 'key', 'put', KV_KEY, '--path', tmp, '--binding', KV_BINDING, '--remote'], { stdio: 'inherit' });
  } finally {
    fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  }
  console.log(`\n✅ Feito. Permissões concedidas: ${auth.scope}`);
  console.log('O comparador do BoraAli já pode mostrar preços do Continente.');
}

main().catch((err) => {
  console.error('\n❌ ' + err.message);
  process.exit(1);
});
