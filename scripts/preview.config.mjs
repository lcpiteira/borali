// Pré-visualizações do BoraAli (lidas por scripts/preview.mjs).
// O site usa Firebase compat (CDN). Aqui o Firebase é substituído por um falso em memória
// (scripts/fakes/firebase-compat.js) com os dados de demonstração abaixo. Google Identity Services é bloqueado.

const now = Date.now();
const H = 36e5;
const ME = 'u-luis';
const MEMBERS = {
  [ME]: { name: 'Luís Piteira', email: 'luis@example.com', photoURL: '', joinedAt: now - 72 * H },
  'u-ana': { name: 'Ana Costa', email: 'ana@example.com', photoURL: '', joinedAt: now - 70 * H },
  'u-rui': { name: 'Rui Matos', email: 'rui@example.com', photoURL: '', joinedAt: now - 60 * H },
  'u-ines': { name: 'Inês Faria', email: 'ines@example.com', photoURL: '', joinedAt: now - 50 * H },
};
const nameOf = (uid) => MEMBERS[uid].name;

const item = (name, quantity, unit, category, by, extra = {}) => ({
  name, quantity, unit, category, addedBy: by, addedByName: nameOf(by), addedAt: now - 10 * H, checked: false, ...extra,
});
const bought = (by) => ({ checked: true, checkedBy: by, checkedByName: nameOf(by), checkedAt: now - 2 * H });
const expense = (description, euros, category, paidBy, participants, hoursAgo) => ({
  description, amountCents: Math.round(euros * 100), category, paidBy, paidByName: nameOf(paidBy), participants,
  createdBy: paidBy, createdByName: nameOf(paidBy), createdAt: now - hoursAgo * H, deleted: false,
});
const everyone = Object.keys(MEMBERS);

function seed() {
  return {
    // utilizador com sessão iniciada
    user: { uid: ME, displayName: MEMBERS[ME].name, email: MEMBERS[ME].email, photoURL: '' },
    // árvore da Realtime Database
    db: {
      users: {
        [ME]: { name: MEMBERS[ME].name, email: MEMBERS[ME].email, photoURL: '', groups: { g1: true, g2: true } },
      },
      groups: {
        g1: {
          name: 'Férias no Algarve',
          code: 'ALG24X',
          master: ME,
          createdAt: now - 72 * H,
          members: MEMBERS,
          items: {
            i01: item('Bananas', 1, 'kg', 'frutas', 'u-ana'),
            i02: item('Tomates', 6, 'un', 'frutas', ME),
            i03: item('Leite meio-gordo', 6, 'L', 'lacticinios', 'u-rui'),
            i04: item('Iogurtes naturais', 8, 'un', 'lacticinios', 'u-ines', bought('u-ana')),
            i05: item('Pão de forma', 2, 'un', 'padaria', ME),
            i06: item('Frango para grelhar', 2, 'kg', 'carne', 'u-rui'),
            i07: item('Sardinhas', 1, 'kg', 'carne', 'u-ana', bought(ME)),
            i08: item('Arroz agulha', 2, 'pacote', 'mercearia', 'u-ines'),
            i09: item('Azeite', 1, 'L', 'mercearia', ME),
            i10: item('Água das pedras', 12, 'un', 'bebidas', 'u-rui'),
            i11: item('Cerveja', 24, 'un', 'bebidas', 'u-rui', bought('u-rui')),
            i12: item('Protetor solar', 1, 'un', 'higiene', 'u-ana'),
            i13: item('Detergente da loiça', 1, 'un', 'limpeza', 'u-ines'),
            i14: item('Gelado de baunilha', 2, 'un', 'congelados', ME),
          },
          expenses: {
            e1: expense('Supermercado (1.ª ida)', 86.4, 'mercearia', ME, everyone, 48),
            e2: expense('Peixaria', 32.5, 'carne', 'u-ana', everyone, 30),
            e3: expense('Bebidas para o jantar', 21.9, 'bebidas', 'u-rui', [ME, 'u-rui', 'u-ines'], 20),
          },
          settlements: {},
        },
        g2: {
          name: 'Fim de semana em Sintra',
          code: 'SNT7QK',
          master: 'u-ana',
          createdAt: now - 400 * H,
          members: { [ME]: MEMBERS[ME], 'u-ana': MEMBERS['u-ana'] },
          items: { j1: item('Travesseiros', 6, 'un', 'padaria', 'u-ana') },
        },
      },
      codes: { ALG24X: 'g1', SNT7QK: 'g2' },
      config: {},
    },
  };
}

const openGroup = [{ click: '.group-card' }, { wait: 300 }];
const openList = [...openGroup, { click: '#statPending' }, { wait: 200 }];
const openExpenses = [...openGroup, { click: '#statBalance' }, { wait: 200 }];

export default {
  entry: 'index.html',
  locale: 'pt-PT',
  seed,

  init: ({ seed, mockAI }) => {
    const db = seed ? JSON.parse(JSON.stringify(seed.db || {})) : {};
    if (mockAI) db.config = { ...(db.config || {}), geminiApiKey: 'preview' };
    window.__FAKE_FIREBASE__ = { user: seed ? seed.user : null, data: db };

    // Proxy de preços simulado (sem rede): preços inventados mas estáveis por artigo e loja.
    // "seed": { "continenteOwner": true } faz aparecer o carrinho Continente.
    const realFetch = window.fetch;
    const factors = { continente: 1.0, pingodoce: 1.07, auchan: 0.96, lidl: 0.9 };
    const json = (body) => Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    window.fetch = function (url) {
      const u = String(url);
      if (!/workers\.dev|borali-precos/.test(u)) return realFetch.apply(this, arguments);
      if (u.includes('/continente/status')) return json({ owner: !!(seed && seed.continenteOwner), basket: !!(seed && seed.continenteOwner) });
      if (u.includes('/continente/basket')) return json({ results: [], basket: { totalCents: 0 } });
      const q = new URL(u).searchParams.get('q') || '';
      let h = 7;
      for (const ch of q) h = (h * 31 + ch.charCodeAt(0)) % 9973;
      const base = 79 + (h % 450);
      const results = {};
      Object.keys(factors).forEach((k) => {
        const own = k === 'lidl' ? 'Milbona' : (k === 'continente' ? 'Continente' : 'Marca própria');
        results[k] = { ok: true, products: [
          { id: k + '-' + h + '-1', name: q + ' ' + own, brand: own, priceCents: Math.round(base * factors[k]), size: '1 un', unitPrice: null, url: 'https://example.com' },
          { id: k + '-' + h + '-2', name: q + ' Premium', brand: 'Premium', priceCents: Math.round(base * factors[k] * 1.45), size: '1 un', unitPrice: null, url: 'https://example.com' },
        ] };
      });
      return new Promise((r) => setTimeout(() => r(new Response(JSON.stringify({ query: q, results }), { status: 200 })), 120));
    };
  },

  intercept: [
    { match: /gstatic\.com\/firebasejs\/.*\/firebase-app-compat\.js/, file: 'fakes/firebase-compat.js' },
    { match: /gstatic\.com\/firebasejs\/.*-(auth|database)-compat\.js/, body: '' },
  ],

  // pronto quando o ecrã certo está visível (login sem sessão; grupos com sessão)
  ready: ({ loggedIn }) => {
    const shown = (id) => { const el = document.getElementById(id); return el && el.style.display !== 'none'; };
    return loggedIn ? shown('groupsScreen') && document.querySelector('#groupsList > *') : shown('loginScreen');
  },

  screens: {
    login: { label: 'Login (usar com "seed": false)' },
    groups: { label: 'Os meus grupos' },
    home: { label: 'Painel do 1.º grupo', steps: openGroup },
    list: { label: 'Lista de compras do 1.º grupo', steps: openList },
    distribute: { label: 'Ecrã "Dividir compras"', steps: [...openGroup, { click: '#openDistributeBtn' }, { wait: 200 }] },
    editItem: { label: 'Modal de editar artigo', steps: [...openList, { click: '#pendingItems .item-main' }, { wait: 200 }] },
    expenses: { label: 'Despesas', steps: openExpenses },
    addExpense: { label: 'Modal de nova despesa', steps: [...openExpenses, { click: '#addExpenseBtn' }, { wait: 200 }] },
    groupInfo: { label: 'Modal de convite e membros', steps: [...openGroup, { click: '#groupInfoBtn' }, { wait: 200 }] },
    ai: { label: 'Assistente IA aberto', steps: [...openList, { click: '#aiFab' }, { wait: 200 }] },
    prices: { label: 'Vista de preços (proxy simulado)', steps: [...openList, { click: '#openPricesBtn' }, { wait: 1500 }] },
    sendList: { label: 'Folha "Enviar lista"', steps: [...openList, { click: '#openSendListBtn' }, { wait: 300 }] },
    basket: { label: 'Carrinho Continente (usar com "seed": { "continenteOwner": true })', steps: [...openList, { click: '#openSendListBtn' }, { wait: 400 }, { click: '#sendToBasketBtn' }, { wait: 1500 }] },
  },

  defaultShots: [
    { name: 'login-mobile', screen: 'login', seed: false, caption: 'Login · telemóvel' },
    { name: 'groups-mobile', screen: 'groups', caption: 'Grupos · telemóvel' },
    { name: 'home-mobile', screen: 'home', caption: 'Painel do grupo · telemóvel' },
    { name: 'list-mobile', screen: 'list', caption: 'Lista de compras · telemóvel' },
    { name: 'expenses-mobile', screen: 'expenses', caption: 'Despesas · telemóvel' },
    { name: 'groups-desktop', screen: 'groups', viewport: 'desktop', caption: 'Grupos · computador' },
    { name: 'home-desktop', screen: 'home', viewport: 'desktop', caption: 'Painel do grupo · computador' },
    { name: 'list-desktop', screen: 'list', viewport: 'desktop', caption: 'Lista de compras · computador' },
  ],

  notes: `Dados: seed = { user, db } (db = árvore da Realtime Database). O grupo "g1" (Férias no Algarve) é o primeiro
e tem 4 membros, 14 artigos (3 comprados) e 3 despesas; o utilizador "u-luis" é admin.
Exemplos de "seed" num shot (fundido em profundidade; null apaga):
  lista vazia:           { "db": { "groups": { "g1": { "items": null } } } }
  ida às compras ativa:  { "db": { "groups": { "g1": { "shoppingRun": { "startedAt": 0, "startedBy": "u-luis",
                            "startedByName": "Luís Piteira", "assignments": { "frutas": "u-luis", "bebidas": "u-rui" } } } } } }
  sem grupos:            { "db": { "users": { "u-luis": { "groups": null } } } }  (o ecrã "groups" espera por um elemento na lista; a mensagem vazia conta)
Seletores úteis: .group-card, #statPending (abre a lista), #statBalance (abre as despesas), [data-goto=home|list|expenses],
.item-check, .item-main (abre a edição), #itemName, #addItemBtn, #addExpenseBtn, #groupInfoBtn, #aiFab, #aiSendBtn,
#openDistributeBtn, #startRunBtn, #openCreateBtn, #openJoinBtn. No computador (>= 900px): .view-tab[data-goto=...], #brandHomeBtn.
Preços: o proxy é simulado (preços inventados e estáveis); "continenteOwner": true no seed mostra o carrinho Continente.
IA: "mockAI": { "parts": [{ "text": "..." }] } ou "mockAI": "texto" simula a resposta do Gemini.`,
};
