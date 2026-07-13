# RifaV2 — Documento de Arquitetura e Lógica (DAL)

> Leia este documento antes de qualquer implementação no projeto.
> Ele descreve com exatidão cada camada, tabela, serviço, hook, página e regra de negócio do sistema.

---

## 1. Visão Geral

**RifaV2** é uma aplicação web PWA full-stack para gestão e venda de rifas online.
Permite que um operador/admin crie rifas, gerencie vendas, realize sorteios e acompanhe o financeiro.
Clientes acessam a página pública, escolhem números e pagam via PIX.

| Item | Valor |
|------|-------|
| Stack Frontend | React 18 + TypeScript + Vite |
| Estilo | Tailwind CSS + Radix UI + CVA |
| Backend/DB | Supabase (PostgreSQL + PostgREST + Auth + Storage + Realtime) |
| Estado global | Zustand (auth) + React Context (settings) |
| Roteamento | React Router DOM v6 |
| PWA | vite-plugin-pwa + Workbox |
| Ícones | Lucide React |

---

## 2. Variáveis de Ambiente

Arquivo: `.env` (nunca comitar — está no `.gitignore`)
Modelo: `.env.example`

```env
VITE_SUPABASE_URL=https://SEU_PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sua_anon_key_aqui
```

O cliente Supabase é instanciado em `src/lib/supabase.ts` e exportado como `supabase`.
Lança erro na inicialização se as variáveis estiverem ausentes.

---

## 3. Scripts disponíveis

```bash
npm run dev       # servidor de desenvolvimento (Vite)
npm run build     # tsc + vite build (produção)
npm run preview   # preview do build
npm run lint      # ESLint
node scripts/create-admin.mjs  # cria usuário admin no Supabase Auth
node scripts/generate-icons.mjs     # gera ícones SVG
node scripts/generate-icons-png.mjs # gera ícones PNG (requer sharp)
```

---

## 4. Estrutura de Pastas

```
RifaV2/
├── public/
│   ├── favicon.svg / favicon.png
│   ├── manifest.json          ← PWA manifest
│   └── icons/                 ← ícones 72–512px (PNG + SVG)
├── scripts/                   ← utilitários de setup
├── supabase/
│   ├── schema.sql             ← schema base (recria do zero)
│   └── migrations/            ← migrations incrementais 002–009
├── src/
│   ├── App.tsx                ← roteamento principal
│   ├── main.tsx               ← bootstrap React + PWA SW
│   ├── index.css              ← Tailwind base + tokens CSS
│   ├── types/index.ts         ← todos os tipos TypeScript
│   ├── lib/
│   │   ├── supabase.ts        ← cliente Supabase singleton
│   │   └── utils.ts           ← cn, formatCurrency, formatDate, formatPhone, generateRaffleSlug
│   ├── store/
│   │   └── authStore.ts       ← Zustand: user + loading
│   ├── context/
│   │   └── SettingsContext.tsx ← settings globais (pix, whatsapp, logo, nome)
│   ├── services/              ← toda comunicação com Supabase
│   ├── hooks/                 ← lógica de estado React
│   ├── pages/
│   │   ├── HomePage.tsx
│   │   ├── RafflePage.tsx
│   │   └── admin/
│   └── components/
│       ├── admin/
│       ├── raffle/
│       ├── auth/
│       └── ui/
└── RifaV2Dal.md               ← este arquivo
```

---

## 5. Banco de Dados — Supabase PostgreSQL

### 5.1 Como aplicar o banco

Execute **em ordem** no SQL Editor do Supabase:
1. `supabase/schema.sql` (recria tudo do zero — usar apenas em banco novo)
2. `supabase/migrations/002_crm_draw.sql`
3. `supabase/migrations/004_brand_identity.sql`
4. `supabase/migrations/005_fix_missing_image_url.sql`
5. `supabase/migrations/006_raffle_slug.sql`
6. `supabase/migrations/007_financial.sql`
7. `supabase/migrations/008_raffle_status.sql`
8. `supabase/migrations/009_orders_customer_fk.sql`

Todas as migrations são **idempotentes** (podem ser executadas múltiplas vezes sem efeito colateral).

---

### 5.2 Tabela: `raffles`

Representa uma ação/rifa criada pelo admin.

| Coluna | Tipo | Obs |
|--------|------|-----|
| `id` | uuid PK | gerado automaticamente |
| `slug` | text UNIQUE | URL amigável: `DD-MM-AAAA-nome-da-acao` (migration 006) |
| `name` | text NOT NULL | nome exibido ao público |
| `prize` | text NOT NULL | descrição textual do prêmio |
| `prize_value` | numeric(10,2) | valor monetário do prêmio — usado no financeiro (migration 007) |
| `ticket_price` | numeric(10,2) NOT NULL | preço por número inteiro |
| `total_numbers` | integer NOT NULL | quantidade total de números gerados |
| `draw_date` | date NOT NULL | data do sorteio |
| `image_url` | text | URL pública no bucket `raffle-images` (migration 005) |
| `status` | text DEFAULT 'active' | `'active'` ou `'closed'` (migration 008) |
| `closed_at` | timestamptz | data/hora do encerramento manual (migration 008) |
| `created_at` | timestamptz NOT NULL | |

**RLS:** leitura pública; insert/update/delete requer `auth.role() = 'authenticated'`.

**Índices:** `raffles_slug_idx`, `raffles_status_idx`

---

### 5.3 Tabela: `orders`

Representa um pedido de compra feito por um cliente.

| Coluna | Tipo | Obs |
|--------|------|-----|
| `id` | uuid PK | |
| `customer_name` | text NOT NULL | nome informado no checkout |
| `customer_whatsapp` | text NOT NULL | WhatsApp normalizado (só dígitos) |
| `customer_id` | uuid FK→customers.id | preenchido via trigger (migration 009) |
| `raffle_id` | uuid FK→raffles.id CASCADE | |
| `total_amount` | numeric(10,2) NOT NULL | valor total do pedido |
| `status` | text DEFAULT 'pending' | `'pending'` \| `'confirmed'` \| `'canceled'` |
| `created_at` | timestamptz NOT NULL | |

**RLS:** insert e select públicos; update/delete requer autenticação.

**Trigger `trg_orders_set_customer_id`:** ao inserir ou atualizar `customer_whatsapp`, preenche automaticamente `customer_id` buscando em `customers` pelo whatsapp normalizado.

**Índices:** `orders_raffle_id_idx`, `orders_status_idx`, `orders_customer_id_idx`, `orders_created_at_idx`

---

### 5.4 Tabela: `tickets`

Cada linha representa um número específico de uma rifa.
Um número pode ter múltiplos registros quando comprado em cotas (quota=50).

| Coluna | Tipo | Obs |
|--------|------|-----|
| `id` | uuid PK | |
| `raffle_id` | uuid FK→raffles.id CASCADE | |
| `number` | integer NOT NULL | número do bilhete (começa em 0) |
| `status` | text DEFAULT 'available' | `'available'` \| `'pending'` \| `'confirmed'` |
| `order_id` | uuid FK→orders.id SET NULL | |
| `quota` | integer DEFAULT 100 | `50` = meia cota \| `100` = cota inteira |

**UNIQUE:** `(raffle_id, number)` para quota=100. Para quota=50, podem existir até 2 registros por número.

**RLS:** leitura e escrita públicas; delete requer autenticação.

**Realtime:** ativado para essa tabela — o frontend escuta mudanças em tempo real.

**Índices:** `tickets_raffle_id_idx`, `tickets_order_id_idx`, `tickets_status_idx`

---

### 5.5 Tabela: `customers`

CRM de clientes. Identificador único: `whatsapp`.

| Coluna | Tipo | Obs |
|--------|------|-----|
| `id` | uuid PK | |
| `name` | text NOT NULL | |
| `whatsapp` | text UNIQUE NOT NULL | apenas dígitos, sem formatação |
| `notes` | text | observações do operador (migration 005) |
| `created_at` | timestamptz NOT NULL | |
| `updated_at` | timestamptz NOT NULL | atualizado em cada upsert |

**RLS:** insert/select/update públicos; delete requer autenticação.

**Índices:** `customers_whatsapp_idx`

---

### 5.6 Tabela: `raffle_draw_numbers`

Números sorteados por rifa (múltiplos sorteios possíveis).

| Coluna | Tipo | Obs |
|--------|------|-----|
| `id` | uuid PK | |
| `raffle_id` | uuid FK→raffles.id CASCADE | |
| `number` | integer NOT NULL | número sorteado |
| `drawn_at` | timestamptz NOT NULL DEFAULT now() | |

**UNIQUE:** `(raffle_id, number)` — mesmo número não pode ser sorteado duas vezes.

**RLS:** leitura pública; insert/delete requer autenticação.

---

### 5.7 Tabela: `settings`

Configurações chave/valor do sistema.

| key | Descrição |
|-----|-----------|
| `pix_key` | Chave PIX para pagamentos |
| `whatsapp_number` | WhatsApp do admin para contato |
| `winner_message` | Mensagem enviada ao ganhador (suporta `{raffle_name}` e `{customer_name}`) |
| `company_name` | Nome da empresa exibido em toda a UI |
| `logo_url` | URL pública da logo no bucket `brand-assets` |

**RLS:** leitura pública; insert/update requer autenticação.

---

### 5.8 Storage Buckets

| Bucket | Público | Tamanho máx | Formatos | Uso |
|--------|---------|-------------|----------|-----|
| `raffle-images` | sim | 5 MB | jpeg, png, webp, gif | Fotos de capa das rifas |
| `brand-assets` | sim | 2 MB | png | Logo da empresa |

---

## 6. Tipos TypeScript (`src/types/index.ts`)

```typescript
// Status
type TicketStatus  = 'available' | 'pending' | 'confirmed'
type OrderStatus   = 'pending' | 'confirmed' | 'canceled'
type RaffleStatus  = 'active' | 'closed'
type TicketQuota   = 50 | 100   // 50 = meia cota, 100 = cota inteira

// Entidades principais
interface Raffle { id, slug, name, prize, prize_value, ticket_price,
                   total_numbers, draw_date, image_url, status, closed_at, created_at }
interface Ticket { id, raffle_id, number, status, order_id, quota }
interface Order  { id, customer_name, customer_whatsapp, raffle_id,
                   total_amount, status, created_at, tickets? }

// CRM
interface Customer     { id, name, whatsapp, notes, created_at, updated_at, orders? }
interface CustomerOrder { id, raffle_id, raffle_name?, total_amount, status,
                          created_at, ticket_numbers }

// Financeiro
interface RaffleFinancialSummary { raffle_id, raffle_name, draw_date, total_numbers,
  ticket_price, prize_value, sold_count, gross_revenue, prize_deduction,
  net_profit, is_profit }
interface PeriodFinancialSummary { gross_revenue, prize_deduction, net_profit,
  confirmed_orders, sold_tickets, by_raffle: RaffleFinancialSummary[] }

// Sorteio
interface DrawNumber { id, raffle_id, number, drawn_at }
interface DrawResult { draw: DrawNumber, winner: { customer_name, customer_whatsapp,
  order_id, ticket_numbers } | null }
```

---

## 7. Serviços (`src/services/`)

### 7.1 `raffleService`

| Método | Descrição |
|--------|-----------|
| `getAll()` | Retorna rifas com `status='active'` ordenadas por `created_at DESC` |
| `getFinished()` | Retorna rifas com `status='closed'` ordenadas por `closed_at DESC` |
| `getBySlugOrId(slugOrId)` | Busca por slug primeiro, fallback por UUID |
| `create(payload)` | Cria rifa + gera slug automático via `generateRaffleSlug()` |
| `update(id, payload)` | Atualiza campos parcialmente |
| `delete(id)` | Remove a rifa (cascade em orders e tickets) |
| `close(id)` | Define `status='closed'` e `closed_at=now()` |
| `reopen(id)` | Define `status='active'` e `closed_at=null` |
| `uploadImage(raffleId, file)` | Faz upload no bucket `raffle-images`, retorna URL pública |
| `deleteImage(publicUrl)` | Remove imagem do bucket extraindo o path da URL |

---

### 7.2 `orderService`

| Método | Descrição |
|--------|-----------|
| `getAll(raffleId?)` | Todos os pedidos, opcionalmente filtrados por rifa. Inclui `tickets(*)` |
| `getById(id)` | Pedido por ID com tickets |
| `create(payload)` | **Fluxo completo:** 1) upsert CRM, 2) insere pedido como `pending`, 3) reserva tickets |
| `confirm(orderId)` | Status → `confirmed` + confirma todos os tickets do pedido |
| `cancel(orderId)` | Libera tickets + status → `canceled` |

**Regra crítica:** ao criar um pedido (`create`), o CRM é atualizado via `customerService.upsert()` dentro de `try/catch` isolado — uma falha no CRM nunca bloqueia a venda.

---

### 7.3 `ticketService`

| Método | Descrição |
|--------|-----------|
| `getByRaffle(raffleId)` | Tickets ordenados por número |
| `generateTickets(raffleId, total)` | Cria `total` tickets em batches de 500 |
| `reserveTickets(numbers, raffleId, orderId, quotaMap?)` | Muda status para `pending`. Suporta cotas 50%/100% |
| `confirmTickets(orderId)` | Muda todos os tickets do pedido para `confirmed` |
| `releaseTickets(orderId)` | Volta tickets para `available` e remove `order_id` |
| `subscribeToRaffle(raffleId, cb)` | Realtime via Supabase channel. Callback recebe array atualizado |

**Lógica de cotas:**
- `quota=100`: único registro por número, reserva direto se `status='available'`
- `quota=50`: busca registro existente com `quota=50` e `status='available'`; se não existe, cria novo registro para esse número

---

### 7.4 `customerService`

| Método | Descrição |
|--------|-----------|
| `upsert(name, whatsapp)` | Cria ou atualiza cliente pelo WhatsApp. Estratégia defensiva: upsert nativo → fallback manual |
| `create(payload)` | Criação manual pelo operador. Valida duplicata de WhatsApp |
| `update(id, payload)` | Atualiza nome, WhatsApp ou notas. Preserva campos não enviados |
| `remove(id)` | Remove do CRM (pedidos históricos permanecem) |
| `getAll()` | Lista simples sem pedidos |
| `getById(id)` | Por UUID |
| `getCRMList()` | **Dois SELECTs + merge em memória:** busca customers e orders separadamente, agrupa por WhatsApp normalizado. Evita join PostgREST sem FK. |

**Regra:** WhatsApp é sempre normalizado (`.replace(/\D/g, '')`) antes de salvar.

---

### 7.5 `drawService`

| Método | Descrição |
|--------|-----------|
| `getByRaffle(raffleId)` | Números já sorteados, ordenados por `drawn_at DESC` |
| `registerAndFind(raffleId, number)` | Upsert em `raffle_draw_numbers` + busca ganhador pelo ticket + busca todos os tickets do pedido ganhador |
| `remove(drawId)` | Remove número sorteado |

---

### 7.6 `settingsService`

| Método | Descrição |
|--------|-----------|
| `getAll()` | Lê todas as chaves da tabela `settings`, aplica defaults |
| `updateAll(settings)` | Upsert em lote das chaves fornecidas |
| `uploadLogo(file)` | Remove versão antiga → upload PNG no bucket `brand-assets` → retorna URL com cache-buster |
| `removeLogo()` | Remove arquivo do bucket + limpa `logo_url` nas settings |

---

### 7.7 `financialService`

| Método | Descrição |
|--------|-----------|
| `getRaffleFinancial(raffleId)` | Resumo de uma rifa: arrecadado, tickets vendidos, dedução do prêmio, lucro/prejuízo |
| `getPeriodFinancial(startDate, endDate)` | Resumo de um período: agrega pedidos confirmados + detalhamento por rifa |
| `getToday()` | Atalho para hoje |
| `getThisWeek()` | Segunda-feira até hoje |
| `getThisMonth()` | 1º do mês até hoje |

**Fórmula financeira:**
```
gross_revenue    = soma dos total_amount (pedidos confirmed)
prize_deduction  = prize_value da rifa (ou 0 se não informado)
net_profit       = gross_revenue - prize_deduction
is_profit        = net_profit >= 0
```

---

### 7.8 `authService`

| Método | Descrição |
|--------|-----------|
| `signIn(email, password)` | Login via Supabase Auth |
| `signOut()` | Logout |
| `getSession()` | Sessão atual |
| `onAuthStateChange(callback)` | Listener de mudanças de auth |

---

## 8. Hooks (`src/hooks/`)

### 8.1 `useAuth`
- Lê sessão inicial ao montar (`authService.getSession()`)
- Escuta `onAuthStateChange` para manter `user` atualizado em tempo real
- Persiste estado em Zustand (`authStore`) — compartilhado entre componentes
- Expõe: `{ user, loading, signIn, signOut, isAdmin }`
- `isAdmin = !!user` (qualquer usuário autenticado é admin)

---

### 8.2 `useRaffles` / `useRaffle` / `useFinishedRaffles`
- `useRaffles()` — busca rifas `status='active'`; expõe `{ raffles, loading, error, refresh }`
- `useRaffle(slugOrId)` — busca rifa por slug ou UUID; usado na página pública
- `useFinishedRaffles(enabled)` — lazy: só busca quando `enabled=true`; re-fetch a cada mudança de `enabled`; expõe `{ raffles, loading, error, refresh }`

---

### 8.3 `useOrders(raffleId?)`
- Busca pedidos opcionalmente filtrados por rifa
- Mantém lista completa (`allOrders`) e lista filtrada (`orders`) por `filterStatus`
- Expõe: `{ orders, allOrders, loading, error, filterStatus, setFilterStatus, createOrder, confirmOrder, cancelOrder, refresh }`

---

### 8.4 `useTickets(raffleId)`
- Busca tickets + subscreve Realtime
- Gerencia seleção de números e mapa de cotas
- Remove automaticamente da seleção números que forem comprados por outro cliente em tempo real
- Expõe: `{ tickets, loading, error, selectedNumbers, quotaMap, toggleNumber, setNumberQuota, deselectNumber, clearSelection, isNumberAvailableForSelection, refresh }`

**Comportamento de toggle:** clicar num número já selecionado desseleciona; para selecionar um novo número, usa-se `setNumberQuota(number, quota)` (chamado pelo popup de cota no `TicketGrid`)

---

### 8.5 `useDraw(raffleId)`
- Controla o input de número e a chamada ao `drawService.registerAndFind()`
- Expõe: `{ inputNumber, setInputNumber, draw, result, loading, error, reset }`

---

### 8.6 `useCRM`
- Chama `customerService.getCRMList()` no mount
- Filtra por `search` (nome ou WhatsApp) localmente
- Expõe: `{ customers, allCustomers, loading, error, search, setSearch, refresh, createCustomer, updateCustomer, removeCustomer }`
- Atualização otimista: `createCustomer` insere no topo da lista local sem refetch

---

### 8.7 `useSettings` / `useSettingsContext`
- `useSettings()` — hook isolado para a página de configurações
- `useSettingsContext()` — acessa `SettingsContext` (carregado uma vez no bootstrap, disponível em toda a app)
- `refreshSettings()` do contexto propaga alterações globalmente sem reload

---

### 8.8 `useOperator`
- Hook central do Modo Operador — wizard em 3 passos: `tickets → customer → confirm`
- Gerencia seleção de números/cotas, cliente selecionado, loading/error
- `confirmSale()`: cria pedido (`pending`) e imediatamente confirma — venda presencial = pagamento à vista
- Após confirmação: salva `lastSale` para banner de sucesso e reinicia estado
- Expõe: `{ selectedRaffle, selectedNumbers, quotaMap, selectedCustomer, step, loading, error, lastSale, total, selectRaffle, toggleNumber, setNumberQuota, clearNumbers, goToCustomer, goBackToTickets, selectCustomer, goBackToCustomer, createAndSelectCustomer, confirmSale, dismissLastSale }`

---

### 8.9 `useFinancial` (3 hooks)

| Hook | Uso |
|------|-----|
| `useRaffleFinancial(raffleId)` | Resumo financeiro de uma rifa específica |
| `usePeriodFinancial(startDate, endDate)` | Resumo de período customizado (lazy — só busca quando ambas as datas não são null) |
| `useDashboardFinancial()` | Carrega hoje + semana + mês em paralelo (`Promise.all`) |

---

### 8.10 `useLogoFavicon`
- Efeito colateral: atualiza `document.title` e o `<link rel="icon">` dinamicamente
- Chamado em `AppShell` com `settings.logo_url` e `settings.company_name`
- Garante que o favicon e título do browser reflitam a marca configurada

---

## 9. Roteamento (`src/App.tsx`)

| Rota | Componente | Proteção |
|------|-----------|----------|
| `/` | `HomePage` | Pública |
| `/rifa/:id` | `RafflePage` | Pública (`:id` aceita slug ou UUID) |
| `/admin/login` | `LoginPage` | Pública |
| `/admin/dashboard` | `DashboardPage` | `ProtectedRoute` |
| `/admin/raffles` | `RafflesPage` | `ProtectedRoute` |
| `/admin/operator` | `OperatorPage` | `ProtectedRoute` |
| `/admin/crm` | `CRMPage` | `ProtectedRoute` |
| `/admin/settings` | `SettingsPage` | `ProtectedRoute` |
| `/admin` | redirect → `/admin/dashboard` | — |
| `*` | redirect → `/` | — |

`ProtectedRoute` verifica `useAuth().isAdmin`; enquanto carrega mostra spinner; se não autenticado redireciona para `/admin/login`.

O componente raiz `AppShell` chama `useLogoFavicon` para sincronizar favicon e título do browser com as settings do banco.

---

## 10. Páginas

### 10.1 `HomePage` (pública)
- Lista rifas ativas (`useRaffles`) com imagem, nome, prêmio, valor por número e data de sorteio
- Exibe logo e nome da empresa das settings (via `useSettingsContext`)
- Cada card tem link para `/rifa/:slug`

---

### 10.2 `RafflePage` (pública)
- Parâmetro de rota: `:id` — aceita slug ou UUID
- Exibe: imagem, título, prêmio, valor por número, disponíveis, data sorteio, barra de progresso
- `TicketGrid` — grid de números com popup de cota (50%/100%) ao clicar
- `CheckoutForm` — nome + WhatsApp → cria pedido
- `PixModal` — exibe chave PIX, valor, números comprados e botão WhatsApp do admin
- Checkout mobile: fixo na parte inferior da tela (`fixed bottom`)
- Checkout desktop: inline abaixo do grid

**Fluxo de compra:**
1. Cliente clica no número → popup escolhe cota (50% ou 100%)
2. Preenche nome e WhatsApp no `CheckoutForm`
3. `createOrder()` → `orderService.create()` → upsert CRM + cria pedido `pending` + reserva tickets
4. `PixModal` abre com QR/chave PIX
5. Admin confirma pagamento no dashboard → status → `confirmed`

---

### 10.3 `LoginPage` (admin)
- Formulário email + senha → `authService.signIn()`
- Redireciona para dashboard se já autenticado

---

### 10.4 `DashboardPage` (admin — protegida)
- **Seção Sorteio:** `DrawPanel` + seletor de rifa (quando há mais de uma)
- **Resumo Financeiro:** `FinancialDashboardCard` — abas Hoje / Semana / Mês / Período
- **Stats de pedidos:** 4 cards (Total, Pendentes, Confirmados, Cancelados)
- **Filtros de status:** pills clicáveis
- **Lista de pedidos:** `OrderCard` com ações confirmar/cancelar

---

### 10.5 `RafflesPage` (admin — protegida)
- **Rifas ativas** — grid de cards com as ações:
  - **Ver Ação** → `RaffleDashboardModal` (grid de números + lista de pedidos + PDF)
  - **Financeiro** → `RaffleFinancialModal` (arrecadado, vendidos, prêmio, lucro/prejuízo)
  - **Ação Concluída** → modal de confirmação → `raffleService.close()`
  - **Add foto / Foto** → `ImageUploader`
  - **Link externo** → abre rifa no navegador
  - **Editar** → modal com nome, prêmio, valor, data, prize_value
  - **Excluir** → modal de confirmação → remove imagem do storage + deleta (cascade)
- **Histórico de ações encerradas** — expansível; cada card encerrado tem:
  - Ver Histórico → `RaffleHistoryModal`
  - Financeiro → `RaffleFinancialModal`
  - **Restaurar Ação** → modal de confirmação → `raffleService.reopen()`
- **Criar Rifa** → `CreateRaffleForm` em modal

---

### 10.6 `OperatorPage` (admin — protegida)
- Modo de venda presencial — wizard 3 passos com indicador de progresso visual
- **Passo 1 (tickets):** seletor de rifa + `OperatorTicketGrid` + barra de seleção sticky com total
- **Passo 2 (customer):** `OperatorCustomerSelector` — busca existente ou cria na hora
- **Passo 3 (confirm):** `OperatorConfirmPanel` — revisão final + confirmar
- Após venda: `OperatorSaleSuccess` (banner verde com resumo)
- Pedido criado já como `confirmed` (pagamento presencial à vista)

---

### 10.7 `CRMPage` (admin — protegida)
- Lista de clientes com busca por nome/WhatsApp
- Cada cliente expansível mostra todos os pedidos com números, valor, status e rifa
- Ações por cliente: editar (nome, WhatsApp, notas) e remover
- Botão criar cliente manualmente
- Regra exibida na UI: "Todo cliente que efetuar uma compra é identificado automaticamente"
- Remoção do CRM não remove pedidos históricos

---

### 10.8 `SettingsPage` (admin — protegida)
4 cards independentes:
1. **Logo da Empresa** — upload PNG (máx 2MB), prévia inline, botão remover
2. **Nome da Empresa** — texto livre até 60 chars, preview do título do browser
3. **Pagamento e Contato** — chave PIX + WhatsApp do admin
4. **Mensagem de Premiação** — template com `{raffle_name}` e `{customer_name}`, preview ao vivo

Cada card salva independentemente. `refreshSettings()` do contexto propaga mudanças imediatamente para toda a UI sem reload.

---

## 11. Componentes

### 11.1 Componentes Admin (`src/components/admin/`)

| Componente | Responsabilidade |
|------------|-----------------|
| `AdminLayout` | Layout com topbar (logo + nome + nav) e área de conteúdo |
| `CreateRaffleForm` | Formulário de criação de rifa: nome, prêmio, prize_value, preço/número, qtd. números, data, foto |
| `DrawPanel` | Painel de sorteio: input de número, botão sortear, exibe ganhador ou "sem ganhador" |
| `RaffleDashboardModal` | Modal completo da ação: grid interativo, resumo (confirmados/pendentes/disponíveis), lista de pedidos, geração de PDF/impressão |
| `RaffleHistoryModal` | Modal de histórico de rifas encerradas |
| `RaffleFinancialModal` | Modal financeiro por ação: total apurado, números vendidos, dedução do prêmio, lucro/prejuízo |
| `FinancialDashboardCard` | Card do dashboard com abas Hoje/Semana/Mês/Período customizado |
| `OrderCard` | Card de pedido com status badge, números, cliente, WhatsApp, botões confirmar/cancelar |
| `CustomerFormModal` | Modal criar/editar cliente (nome, WhatsApp, notas) |
| `ImageUploader` | Upload de foto de rifa com preview, remoção |
| `LogoUploader` | Upload específico de logo PNG com preview e botão remover |

#### Sub-componentes do Operador (`admin/operator/`)
| Componente | Responsabilidade |
|------------|-----------------|
| `OperatorTicketGrid` | Grid de tickets para o operador — clique abre popup de cota |
| `OperatorCustomerSelector` | Busca de cliente por nome/WhatsApp + criação inline |
| `OperatorConfirmPanel` | Revisão final da venda presencial |
| `OperatorSaleSuccess` | Banner de confirmação pós-venda com resumo da transação |

---

### 11.2 Componentes de Rifa (`src/components/raffle/`)

| Componente | Responsabilidade |
|------------|-----------------|
| `TicketGrid` | Grid de números para o cliente público. Cores: verde=confirmado, amarelo=pendente, cinza=disponível. Clique em disponível abre popup de cota |
| `TicketLegend` | Legenda de cores do grid |
| `CheckoutForm` | Formulário nome + WhatsApp + resumo de seleção. Mobile: fixo na base da tela |
| `PixModal` | Modal pós-pedido: valor, chave PIX, lista de números comprados, link WhatsApp do admin |
| `QuotaSelector` | Popup de escolha de cota (50% / 100%) ao clicar num número disponível |

---

### 11.3 Componentes de Auth (`src/components/auth/`)

| Componente | Responsabilidade |
|------------|-----------------|
| `ProtectedRoute` | Wrapper que redireciona para `/admin/login` se não autenticado |

---

### 11.4 Componentes UI (`src/components/ui/`)

Baseados em Radix UI primitivos + Tailwind + CVA (class-variance-authority):

| Componente | Base |
|------------|------|
| `Button` | Variantes: `default`, `outline`, `destructive`, `success`, `ghost`, `link`. Tamanhos: `sm`, `default`, `lg` |
| `Input` | Input estilizado padrão |
| `Label` | Label acessível via Radix |
| `Badge` | Variantes: `default`, `secondary`, `outline`, `success`, `warning`, `destructive` |
| `Card` | Container com borda e sombra |
| `Dialog` | Modal via Radix Dialog (DialogContent, DialogHeader, DialogTitle, DialogDescription) |
| `InstallPrompt` | Banner PWA "Instalar app" para mobile |

---

## 12. Estado Global e Context

### 12.1 `authStore` (Zustand)
```typescript
{ user: User | null, loading: boolean, setUser, setLoading }
```
Compartilhado entre `useAuth` e `ProtectedRoute` sem prop drilling.

### 12.2 `SettingsContext`
```typescript
{ settings: AppSettings, loading: boolean, refreshSettings: () => Promise<void> }
```
- Provider envolve toda a app em `main.tsx`
- Carrega settings uma vez no bootstrap
- `refreshSettings()` recarrega do banco e propaga para todos os consumidores
- Consumido via `useSettingsContext()` em qualquer componente

---

## 13. Utilitários (`src/lib/utils.ts`)

| Função | Uso |
|--------|-----|
| `cn(...classes)` | Merge de classes Tailwind com `clsx` + `tailwind-merge` |
| `formatCurrency(value)` | Formata número para BRL: `R$ 1.500,00` |
| `formatDate(dateStr)` | Formata para `DD/MM/AAAA` |
| `formatPhone(phone)` | Formata 11 dígitos para `(XX) XXXXX-XXXX` |
| `generateRaffleSlug(name, date?)` | Gera slug: normaliza acentos, minúsculas, hífens. Formato: `DD-MM-AAAA-nome-da-acao`. Limite: 60 chars no nome |

---

## 14. PWA

- Configurado via `vite-plugin-pwa` com Workbox
- `manifest.json` em `/public/` define nome, ícones, cores e modo standalone
- Service Worker registrado em `main.tsx` com `registerSW()`:
  - `onNeedRefresh`: recarrega automaticamente ao detectar nova versão
  - `onOfflineReady`: app funciona offline
- Ícones gerados por scripts em `/scripts/` em tamanhos 72–512px (PNG + SVG)
- `InstallPrompt` exibe banner de instalação em dispositivos mobile

---

## 15. Design System e CSS

- **Tema:** dark com tokens CSS em `src/index.css`
- **Cores principais:**
  - `primary`: `#F5581C` (laranja — brand color)
  - `background`: `#0E0E10`
  - `card`: `#16161A`
  - `foreground`: `#F2F2F3`
  - `muted-foreground`: `#A0A0A5`
  - sucesso: `#3DD16A`
  - aviso: `#F5B92F`
  - destrutivo: vermelho padrão
- **Classes utilitárias customizadas:**
  - `gradient-accent` — gradiente laranja do brand
  - `shadow-card`, `shadow-card-hover`, `shadow-button`, `shadow-accent`
- Todos os componentes usam `border-white/6`, `bg-white/3` etc. para transparência suave sobre o fundo escuro

---

## 16. Regras de Negócio Críticas

### 16.1 Ciclo de vida de um ticket
```
available → pending (reservado ao criar pedido)
pending   → confirmed (ao confirmar pagamento)
pending   → available (ao cancelar pedido — releaseTickets)
```

### 16.2 Ciclo de vida de um pedido
```
pending   → confirmed (admin confirma pagamento)
pending   → canceled  (admin cancela — libera tickets)
```
Pedidos do Modo Operador: criados como `pending` e imediatamente confirmados.

### 16.3 Ciclo de vida de uma rifa
```
active → closed  (operador marca "Ação Concluída")
closed → active  (operador clica "Restaurar Ação")
```
Rifas `closed` **não aparecem** na página pública (`getAll()` filtra por `status='active'`).
Rifas `closed` aparecem na seção "Ações Encerradas" do admin.

### 16.4 Cadastro automático de clientes (CRM)
Todo checkout público ou venda do operador chama `customerService.upsert(name, whatsapp)`:
- Se WhatsApp já existe → atualiza nome, preserva notas
- Se não existe → cria novo registro
- Falha no CRM **nunca bloqueia** a venda (try/catch isolado em `orderService.create`)

### 16.5 Cotas de bilhetes (50% / 100%)
- `quota=100`: o número tem exatamente 1 registro; só pode ser comprado por 1 pessoa
- `quota=50`: o número pode ter até 2 registros; 2 compradores dividem o bilhete
- Ao comprar 50%: busca registro `quota=50, status=available`; se não existe, cria novo
- `total_amount` do pedido é calculado: `ticket_price × (quota/100)` por número

### 16.6 Sorteio
- Admin digita o número sorteado no `DrawPanel`
- `drawService.registerAndFind()` registra em `raffle_draw_numbers` e busca o ganhador
- Ganhador = cliente cujo ticket com aquele número está `confirmed` ou `pending`
- Retorna nome, WhatsApp, ID do pedido e todos os números do mesmo pedido
- É possível registrar múltiplos números sorteados para uma mesma rifa

### 16.7 Slug de URL
- Gerado automaticamente ao criar a rifa: `DD-MM-AAAA-nome-da-acao`
- Rifas antigas sem slug usam o próprio UUID como slug (migration 006)
- `RafflePage` aceita slug ou UUID no parâmetro `:id` (tentativa por slug → fallback por UUID)

### 16.8 CRM — Query sem join PostgREST
O `customerService.getCRMList()` usa **dois SELECTs + merge em memória** porque não há FK direta entre `customers` e `orders` no PostgREST. A ligação é feita em JavaScript agrupando pedidos por `customer_whatsapp` normalizado. A migration 009 adiciona `customer_id` com FK e trigger para usos futuros.

---

## 17. Fluxos Completos

### 17.1 Compra pelo cliente público
1. Cliente acessa `/` → vê lista de rifas ativas
2. Clica em "Ver números e participar" → vai para `/rifa/:slug`
3. Clica num número → popup escolhe 50% ou 100%
4. Preenche nome + WhatsApp no `CheckoutForm`
5. Submit → `orderService.create()`:
   - Upsert em `customers`
   - Insere `orders` com status `pending`
   - `reserveTickets()` — muda tickets para `pending`
6. `PixModal` abre com chave PIX, valor, números
7. Admin vê pedido no dashboard → clica "Confirmar" → `orderService.confirm()`:
   - `orders.status = 'confirmed'`
   - `tickets.status = 'confirmed'`

### 17.2 Venda presencial (Operador)
1. Admin acessa `/admin/operator`
2. Seleciona rifa → clica números → escolhe cotas
3. Clica "Próximo: Cliente" → passo 2
4. Busca cliente por nome/WhatsApp ou cria novo
5. Clica "Confirmar Venda" → `useOperator.confirmSale()`:
   - `orderService.create()` → pedido `pending` + tickets `pending`
   - `orderService.confirm()` → pedido `confirmed` + tickets `confirmed`
6. Banner de sucesso exibe resumo

### 17.3 Encerramento de uma rifa
1. Admin em `/admin/raffles` → card da rifa → "Ação Concluída"
2. Modal de confirmação com aviso
3. Confirma → `raffleService.close(id)` → `status='closed'`, `closed_at=now()`
4. Rifa some da lista ativa, aparece em "Ações Encerradas"
5. Pode ser restaurada clicando "Restaurar Ação" → `raffleService.reopen(id)`

---

## 18. Arquivos que NÃO devem ser comitados

| Arquivo | Motivo |
|---------|--------|
| `.env` | Contém credenciais do Supabase |
| `node_modules/` | Dependências |
| `dist/` | Build de produção |
| `dev-dist/` | Build de desenvolvimento do SW |

---

## 19. Como adicionar uma nova feature — checklist

1. **Banco:** criar migration `0XX_nome.sql` em `supabase/migrations/` (idempotente com `IF NOT EXISTS`)
2. **Tipos:** atualizar `src/types/index.ts`
3. **Service:** criar ou atualizar em `src/services/`
4. **Hook:** criar ou atualizar em `src/hooks/`
5. **Componente:** criar em `src/components/admin/` ou `src/components/raffle/`
6. **Página:** atualizar página relevante em `src/pages/`
7. **Rota:** se nova página, adicionar em `src/App.tsx`
8. **DAL:** atualizar este documento (`RifaV2Dal.md`)

---

## 20. Dependências principais

| Pacote | Versão | Uso |
|--------|--------|-----|
| `react` | ^18.3 | UI |
| `react-router-dom` | ^6.26 | Roteamento |
| `@supabase/supabase-js` | ^2.45 | Backend/DB/Auth/Storage |
| `zustand` | ^5.0 | Estado global (auth) |
| `tailwindcss` | ^3.4 | CSS utilitário |
| `@radix-ui/react-dialog` | ^1.1 | Modal acessível |
| `@radix-ui/react-label` | ^2.1 | Label acessível |
| `@radix-ui/react-slot` | ^1.1 | Composição de componentes |
| `lucide-react` | ^0.441 | Ícones |
| `class-variance-authority` | ^0.7 | Variantes de componentes |
| `clsx` + `tailwind-merge` | ^2.x | Merge de classes CSS |
| `vite-plugin-pwa` | ^1.3 | PWA / Service Worker |

---

*Documento gerado em: Julho 2026 — RifaV2*
