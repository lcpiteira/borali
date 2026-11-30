# BoraAli (repositório `borali`)

Lista de compras cooperativa para férias: grupos com código de convite, lista partilhada em tempo real, "ida às compras" com distribuição de tarefas por categoria, despesas partilhadas com saldos e liquidações, e um assistente IA (Gemini) que adiciona artigos. Interface em **português europeu**. Produção: https://lcpiteira.github.io/borali/

## Stack e regras
- HTML/CSS/JS puro, **sem build, sem bundler, sem npm no site**. Três ficheiros principais: `index.html` (todos os ecrãs e modais, alternados com `style.display`), `app.js` (um único IIFE), `style.css`. PWA via `manifest.json`.
- `app.js` usa funções clássicas (`function`, `var`/`let`/`const`, sem arrow functions). Segue esse estilo e a organização por secções (`// === ... ===`).
- Firebase **compat** carregado por CDN (`firebase-*-compat.js` 10.12.2): Auth (Google via Google Identity Services + email/password) e Realtime Database. A config web em `FIREBASE_CONFIG` é pública por desenho.
- As regras da Realtime Database estão no `README.md` e são aplicadas à mão na consola do Firebase. Se uma alteração precisar de regras novas, mostra no plano o JSON completo a colar.
- IA: Gemini chamado diretamente do browser; a chave está na base de dados em `config/geminiApiKey` (nunca em ficheiros).
- **Tudo tem de ser grátis** (Firebase Spark, GitHub Pages, Gemini free tier). Nunca adicionar serviços pagos nem dependências que exijam cartão.
- HTML construído com strings: **escapar sempre texto dinâmico com `escapeHtml()`**.
- Estilo visual "C + F": fundo creme (`--bg`), laranja para a ação principal (`--primary`), azul-petróleo para compras e valores positivos (`--teal`), títulos em Bricolage Grotesque (`--font-display`) e texto em Inter, cartões e botões muito arredondados. **Sem emojis na interface**: ícones em SVG de linha (ver `CATEGORY_ICONS` em `app.js`). Segue o que já existe em `style.css`; pensa primeiro no telemóvel.
- Navegação do grupo: painel (`#viewHome`) → lista (`#viewList`), preços (`#viewPrices`, aberta pela faixa da lista) e despesas (`#viewExpenses`), alternados por `setView()`. "Enviar lista" (copiar para IA, partilhar, carrinho Continente) é uma folha própria (`#sendListModal`); o carrinho Continente abre em `#basketModal`, fora do comparador. Ações secundárias abrem em folhas (`.modal-overlay` + `.modal`) que sobem de baixo.
- Responsivo: o CSS base é o telemóvel; a partir de 900px (`@media (min-width: 900px)` no fim de `style.css`) entra o layout de computador (barra de topo com separadores Painel/Lista/Despesas, painel em três colunas, grupos em grelha). Testa sempre as duas larguras.
- Valores em dinheiro guardam-se em cêntimos inteiros (`amountCents`).

## Dados (Realtime Database)
`users/{uid}/groups/{groupId}: true` · `groups/{groupId}`: `name, code, master, createdAt, members/{uid}, items/{id}, shoppingRun, expenses/{id}, settlements/{id}` · `codes/{CODE}: groupId` · `config/geminiApiKey`. Detalhe no `README.md` e em `scripts/preview.config.mjs` (dados de demonstração).

<!-- claude-issue-kit:begin (gerado; atualizar com install.sh --update) -->
## Como trabalhar a partir de issues
1. Quando pedirem um **plano**: responde só com um comentário (ficheiros a alterar, passos, riscos, dúvidas). Não alteres ficheiros nem abras pull request.
2. Só implementa quando o dono pedir explicitamente (ex.: "implementa"). Trabalha numa branch nova, nunca diretamente em `main`.
3. Mudanças pequenas e focadas, a seguir o estilo do código à volta. Verifica a sintaxe dos ficheiros JS alterados (`node --check`).
4. Se mexeres na estrutura dos dados ou nas regras da base de dados, explica o impacto nos dados existentes.
5. Nunca escrevas segredos, chaves ou tokens em ficheiros.

## Pré-visualização visual (obrigatória quando a interface muda)
Sempre que um plano ou uma implementação alterar algo visível no site, gera imagens do resultado. Um passo do workflow publica-as depois num comentário (tu **não** publicas imagens nem fazes commit de `.preview/`).

- **No plano (antes de haver código):** faz um **protótipo temporário** no diretório de trabalho, escreve `.preview/spec.json` com `"prototype": true`, corre `node scripts/preview.mjs .preview/spec.json` e **reverte tudo** com `git checkout -- .` e `git clean -fd`. Nunca faças commit do protótipo. A pasta `.preview/` é ignorada pelo git e sobrevive à reversão. No comentário do plano escreve que a pré-visualização aparece num comentário seguinte.
- **Na implementação:** depois de alterar o código, corre o script com `"prototype": false` sobre o código final. Não faças commit de `.preview/`.
- **O que fotografar:** os ecrãs alterados, **telemóvel primeiro** e depois desktop (e tema escuro, se o site o tiver e as cores contarem). Máximo de cerca de 8 imagens. Usa `"screen"` para os ecrãs pré-definidos, `steps` para chegar a estados específicos (clicar, preencher, abrir modais) e `seed` para dados específicos (ex.: lista vazia). Se o ecrã depender da IA (Gemini), usa `mockAI`.
- Formato do `spec.json`: comentário no topo de `scripts/preview.mjs`. Ecrãs, seletores e dados deste projeto: `node scripts/preview.mjs --help` e `scripts/preview.config.mjs`. `node scripts/preview.mjs --default` fotografa os ecrãs principais.
- Se a alteração não tem efeito visual (regras, dados, refactor, workflows), não geres imagens e diz isso no plano.
- O script corre o site sem rede e sem backend real (dados de demonstração). Não precisa de chaves.

## Deploy e ambientes temporários
- O GitHub Pages serve a branch **`gh-pages`**, gerada pelo workflow `pages.yml` (via `scripts/pages.sh`). **Nunca editar `gh-pages` à mão.** O deploy de produção acontece a cada push para `main`.
- Cada branch `claude/issue-N-*` ganha um **ambiente temporário** em `.../pr-preview/issue-N/` (mesmo login e mesmos dados reais da produção) e um comentário com o link no issue. É removido quando o issue ou o pull request fecha.
- O site publicado é só o que está commitado, sem `.github/`, `scripts/`, `CLAUDE.md`, `README.md` nem o que estiver em `scripts/pages-exclude.txt`. Usa sempre **caminhos relativos** (o site corre numa subpasta).
- Como os ambientes usam a base de dados real, mudanças na estrutura dos dados têm de ser compatíveis com os dados existentes (ou avisa no plano).
<!-- claude-issue-kit:end -->
