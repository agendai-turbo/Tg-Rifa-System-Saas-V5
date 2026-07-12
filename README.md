# 🎟️ Rifa Online

Sistema completo de rifa online com área pública para clientes e painel admin.

## Stack
- **React 18** + **TypeScript** + **Vite**
- **TailwindCSS** + componentes estilo shadcn/ui
- **Supabase** (Auth + Postgres + Realtime)
- **React Router v6**
- **Zustand** (state global de auth)

---

## Configuração rápida

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente
Copie `.env.example` para `.env` e preencha:
```
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anonima
VITE_PIX_KEY=seu-pix@email.com
VITE_WHATSAPP_NUMBER=5511999999999
```

### 3. Criar banco de dados no Supabase
- Acesse [supabase.com](https://supabase.com) e crie um projeto
- Vá em **SQL Editor** e execute todo o conteúdo de `supabase/schema.sql`
- Ative **Realtime** para a tabela `tickets`:
  - Database → Replication → habilite `tickets`

### 4. Criar usuário admin
- No Supabase: **Authentication → Users → Invite user**
- Use esse email/senha para fazer login em `/admin/login`

### 5. Rodar o projeto
```bash
npm run dev
```

---

## Rotas

| Rota | Descrição |
|------|-----------|
| `/` | Listagem de rifas (público) |
| `/rifa/:id` | Página de uma rifa com grid de números |
| `/admin/login` | Login do admin |
| `/admin/dashboard` | Lista de pedidos (autenticado) |
| `/admin/raffles` | Criar e listar rifas (autenticado) |

---

## Estrutura de pastas

```
src/
├── components/
│   ├── admin/          # AdminLayout, CreateRaffleForm, OrderCard
│   ├── auth/           # ProtectedRoute
│   ├── raffle/         # TicketGrid, CheckoutForm, PixModal
│   └── ui/             # Button, Input, Card, Badge, Dialog...
├── hooks/              # useAuth, useRaffle, useTickets, useOrders
├── pages/
│   ├── admin/          # LoginPage, DashboardPage, RafflesPage
│   ├── HomePage.tsx
│   └── RafflePage.tsx
├── services/           # raffleService, ticketService, orderService, authService
├── store/              # authStore (Zustand)
├── types/              # Tipos TypeScript compartilhados
└── lib/                # supabase.ts, utils.ts
```

---

## Fluxo do cliente

1. Cliente acessa a rifa em `/rifa/:id`
2. Visualiza grid de números colorido (verde/amarelo/vermelho)
3. Seleciona os números desejados
4. Preenche nome + WhatsApp e clica em "Reservar"
5. Sistema cria o pedido (status `pending`) e reserva os tickets
6. Modal exibe chave PIX e botão para enviar comprovante no WhatsApp

## Fluxo do admin

1. Admin faz login em `/admin/login`
2. No dashboard vê todos os pedidos com filtro por status
3. Confirma pagamento → tickets viram `confirmed`
4. Ou cancela → tickets voltam para `available`
5. Em `/admin/raffles` cria novas rifas (números gerados automaticamente)

---

## Deploy (Vercel)

```bash
# Build
npm run build

# Vercel
vercel --prod
```

Adicione as variáveis de ambiente no painel da Vercel antes de fazer o deploy.
