# BoraAli 🛒

Lista de compras cooperativa para férias — organiza as compras em grupo!

## Funcionalidades

- 🔐 **Login com Google** (OAuth)
- 👥 **Grupos** — Cria um grupo e partilha o código com amigos
- 📝 **Lista de compras** — Adiciona artigos com quantidade e unidade
- ✅ **Marcar como comprado** — Todos veem em tempo real
- 👑 **Admin do grupo** — Pode eliminar o grupo e gerir membros
- 💰 **Comparar preços** — Estima o custo da lista no Continente, Pingo Doce, Auchan e Lidl (cada grupo escolhe as lojas)
- 📤 **Enviar lista** — Copia a lista para um assistente de IA, partilha-a por mensagem ou (para o dono do proxy) põe-na no carrinho Continente
- 📱 **PWA** — Funciona como app no telemóvel

## Setup

### 1. Criar projeto Firebase

1. Vai a [Firebase Console](https://console.firebase.google.com/)
2. Cria um novo projeto chamado "BoraAli" (ou o nome que quiseres)
3. Ativa **Authentication** → Sign-in method → **Google** (ativa-o)
4. Cria uma **Realtime Database** (não Firestore) na região europe-west1
5. Nas regras da Realtime Database, usa:

```json
{
  "rules": {
    "users": {
      "$uid": {
        ".read": "$uid === auth.uid",
        ".write": "$uid === auth.uid"
      }
    },
    "groups": {
      "$groupId": {
        ".read": "data.child('members').child(auth.uid).exists()",
        ".write": "data.child('members').child(auth.uid).exists() || !data.exists()",
        "members": {
          "$uid": {
            ".write": "$uid === auth.uid"
          }
        }
      }
    },
    "codes": {
      ".read": "auth != null",
      ".write": "auth != null"
    }
  }
}
```

### 2. Configurar a app

1. No Firebase Console → Project Settings → Web app → copia a config
2. Edita `app.js` e substitui o `FIREBASE_CONFIG` com os teus valores

### 3. Deploy no GitHub Pages

1. Cria um repositório no GitHub
2. Push dos ficheiros
3. Settings → Pages → Source: "main" branch, pasta "/ (root)"
4. No Firebase Console → Authentication → Authorized domains → adiciona o domínio do GitHub Pages (ex: `teu-user.github.io`)

### 4. Proxy de preços (opcional, Cloudflare Workers grátis)

Os supermercados não têm API pública nem permitem pedidos do browser (CORS). O comparador usa um
pequeno proxy em `worker/` que lê as páginas de pesquisa de cada loja e devolve JSON. Corre no plano
grátis da Cloudflare Workers (100 mil pedidos por dia, sem cartão).

1. Cria uma conta grátis em https://dash.cloudflare.com/sign-up
2. Na pasta `worker/`: `npx wrangler login` e depois `npx wrangler deploy`
3. Copia o URL que aparece (ex: `https://borali-precos.<conta>.workers.dev`) para `PRICE_PROXY_URL` no `app.js`

Sem o URL configurado, a faixa "Comparar preços" da lista não aparece e a vista de preços mostra que o comparador ainda não está ligado.
O proxy só responde a pedidos de `ALLOWED_ORIGINS` (em `worker/wrangler.toml`) e guarda os resultados
em cache durante 6 horas. Se um site mudar e o parser de uma loja deixar de funcionar, as outras continuam.

#### Continente (MCP oficial)

O site do Continente bloqueia pedidos automáticos, por isso o proxy usa o servidor MCP oficial
(`https://mcp.continente.pt/mcp`) com o login do dono do proxy, **só com permissão `catalog:read`**
(pesquisar o catálogo; sem acesso ao carrinho nem a encomendas). Configuração, uma vez, na pasta `worker/`:

1. `npx wrangler kv namespace create CONTINENTE_KV` e colar o `id` no bloco `[[kv_namespaces]]` do `wrangler.toml`
2. `npx wrangler deploy`
3. `node scripts/continente-login.mjs` — abre o login do Continente no browser; o acesso fica guardado no KV
   (nunca em ficheiros nem no GitHub)

Se o login expirar ou for revogado, o Continente aparece como "sem resposta da loja" até repetir o passo 3.
`GET /continente/status` devolve também `state` (`ok`, `not_configured`, `expired` ou `scope_missing`) e `POST /continente/basket` devolve `code` (`auth_expired`, `not_configured`, `upstream`) nos erros. Quando o `state` não é `ok`, o dono vê na folha "Enviar lista" o aviso "Ligação ao Continente expirada", com os passos para voltar a ligar e um botão "Já voltei a ligar" que repete a verificação sem perder a lista. Depois de alterar o Worker, publica-o com `npx wrangler deploy`.

#### Carrinho Continente (só para o dono do proxy)

No botão **Enviar lista** (na lista de compras e na vista de preços), **Copiar lista** está disponível para todos (para
colar no Claude/ChatGPT com o conector do Continente) e **Partilhar por mensagem** envia a lista simples.
**Carrinho Continente** só aparece para os utilizadores em `OWNER_UIDS`: mostra o produto do Continente
escolhido para cada artigo, deixa rever as quantidades e adiciona-os ao carrinho da conta usada no login
(o mesmo da app e do site). O proxy valida o ID token do Firebase em cada pedido e recusa outros utilizadores.
O login pede `basket:read basket:write` mas **nunca `order:create`**: a encomenda é sempre finalizada na app ou no site.

1. `npx wrangler secret put OWNER_UIDS` — o UID do dono (Firebase → Authentication → Users → User UID)
2. `npx wrangler deploy` e repetir `node scripts/continente-login.mjs` (para conceder as permissões do carrinho)

Os artigos enviados ficam marcados em `groups/{id}/items/{itemId}/continenteSentAt` e `continenteSentQty`.
Isto usa o MCP do Continente de uma forma para a qual não foi pensado (um servidor em vez de um assistente),
e os termos de uso não são públicos: o Continente pode bloquear este acesso.

## Estrutura da Base de Dados

```
├── users/
│   └── {uid}/
│       ├── name
│       ├── email
│       ├── photoURL
│       └── groups/
│           └── {groupId}: true
├── groups/
│   └── {groupId}/
│       ├── name
│       ├── code (6 chars)
│       ├── master (uid do criador)
│       ├── createdAt
│       ├── members/
│       │   └── {uid}/
│       │       ├── name
│       │       ├── email
│       │       ├── photoURL
│       │       └── joinedAt
│       └── items/
│           └── {itemId}/
│               ├── name
│               ├── quantity
│               ├── unit
│               ├── addedBy (uid)
│               ├── addedByName
│               ├── addedAt
│               ├── checked
│               ├── checkedBy
│               ├── checkedByName
│               ├── checkedAt
│               ├── continenteSentAt   (opcional: enviado para o carrinho Continente)
│               └── continenteSentQty
│       └── settings/
│           └── priceStores/
│               └── {continente|pingodoce|auchan|lidl}: false   (omisso = loja ligada)
└── codes/
    └── {CODE}: {groupId}
```

## Tecnologias

- HTML/CSS/JS vanilla (sem frameworks)
- Firebase Authentication (Google OAuth)
- Firebase Realtime Database
- GitHub Pages (hosting gratuito)

## Plano Gratuito Firebase (Spark)

- Auth: ilimitado
- Realtime Database: 1 GB armazenamento, 10 GB/mês transferência
- Mais que suficiente para listas de compras entre amigos!
