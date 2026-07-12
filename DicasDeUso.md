# 📘 Dicas de Uso — Rifa Online

> Guia completo de operação, arquitetura e configuração do sistema.  
> Atualizado em: Julho 2026

---

## Sumário

1. [Visão Geral da Arquitetura](#1-visão-geral-da-arquitetura)
2. [Estrutura do Banco de Dados](#2-estrutura-do-banco-de-dados)
3. [Fluxo Operacional Completo](#3-fluxo-operacional-completo)
4. [CRM — Gerenciamento de Clientes](#4-crm--gerenciamento-de-clientes)
5. [Fotos das Rifas — Padrão e Configuração](#5-fotos-das-rifas--padrão-e-configuração)
6. [Passo a Passo: Criar o Bucket no Supabase](#6-passo-a-passo-criar-o-bucket-no-supabase)
7. [Configuração Inicial do Sistema](#7-configuração-inicial-do-sistema)
8. [PWA — Instalação nos Dispositivos](#8-pwa--instalação-nos-dispositivos)
9. [Referência Rápida](#9-referência-rápida)

---

## 1. Visão Geral da Arquitetura

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND (React + Vite)               │
│                                                              │
│  ┌──────────────┐   ┌─────────────────┐   ┌──────────────┐  │
│  │  Página      │   │  Página da      │   │  Painel      │  │
│  │  Inicial     │   │  Rifa (pública) │   │  Admin       │  │
│  │  /           │   │  /rifa/:id      │   │  /admin/*    │  │
│  └──────┬───────┘   └───────┬─────────┘   └──────┬───────┘  │
│         │                   │                     │          │
│         └───────────────────┴─────────────────────┘          │
│                             │                                │
│                    Supabase JS SDK                           │
└─────────────────────────────┬───────────────────────────────┘
                              │
┌─────────────────────────────▼───────────────────────────────┐
│                    SUPABASE (Backend)                         │
│                                                              │
│  ┌────────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │  Database  │  │  Auth    │  │ Storage  │  │ Realtime │  │
│  │ PostgreSQL │  │ (admin)  │  │ (fotos)  │  │(tickets) │  │
│  └────────────┘  └──────────┘  └──────────┘  └──────────┘  │
└─────────────────────────────────────────────────────────────┘
```

**Stack:**
- **Frontend:** React 18, TypeScript, Vite 5, Tailwind CSS 3, Radix UI
- **Estado:** Zustand (auth) + hooks customizados
- **Backend:** Supabase (PostgreSQL + Auth + Storage + Realtime)
- **PWA:** vite-plugin-pwa + Workbox (service worker automático)
- **Pagamentos:** PIX manual (chave configurável) + WhatsApp para confirmação

---

## 2. Estrutura do Banco de Dados

### Tabelas principais

```
raffles                     orders
───────────────────         ──────────────────────────
id           uuid PK        id               uuid PK
name         text           customer_name    text
prize        text           customer_whatsapp text
ticket_price numeric        raffle_id        uuid → raffles
total_numbers integer       total_amount     numeric
draw_date    date           status           pending|confirmed|canceled
image_url    text (nullable)created_at       timestamptz
created_at   timestamptz

tickets                     customers (CRM)
───────────────────         ──────────────────────────
id           uuid PK        id           uuid PK
raffle_id    uuid → raffles  name         text
number       integer        whatsapp     text UNIQUE
status       available|     notes        text (nullable)
             pending|       created_at   timestamptz
             confirmed      updated_at   timestamptz
order_id     uuid → orders

settings                    raffle_draw_numbers
───────────────────         ──────────────────────────
key          text PK        id         uuid PK
value        text           raffle_id  uuid → raffles
updated_at   timestamptz    number     integer
                            drawn_at   timestamptz
```

### Chaves de configuração (tabela `settings`)

| Chave | Descrição | Exemplo |
|-------|-----------|---------|
| `pix_key` | Chave PIX exibida ao cliente | `cpf@email.com` |
| `whatsapp_number` | Número para receber comprovantes | `5511999999999` |
| `winner_message` | Mensagem enviada ao ganhador | `Parabéns! Você ganhou {raffle_name}!` |

---

## 3. Fluxo Operacional Completo

### 3.1 Criar uma Rifa

```
Admin → Gerenciar Rifas → Nova Rifa
  1. Adicionar foto (opcional) — botão seletor
  2. Preencher: nome, prêmio, valor por nº, quantidade, data
  3. Clicar "Criar Rifa"
     → sistema cria rifa + gera todos os tickets
     → faz upload da foto (se selecionada) para o Storage
```

### 3.2 Fluxo do Cliente (pública)

```
Cliente acessa /rifa/:id
  ↓
Visualiza imagem + informações da rifa
  ↓
Seleciona números no grid
  ↓
Preenche nome + WhatsApp → "Reservar"
  ↓
Sistema:
  • Cria ou atualiza cliente no CRM (upsert por WhatsApp)
  • Cria pedido com status "pending"
  • Reserva os tickets (status → "pending")
  ↓
Modal PIX:
  • Exibe valor + chave PIX para copiar
  • Botão "Enviar comprovante via WhatsApp"
```

### 3.3 Confirmar Pagamento (Admin)

```
Admin → Dashboard → Pedidos
  ↓
Localiza pedido "Pendente"
  ↓
Clica "Confirmar"
  → pedido → "confirmed"
  → tickets → "confirmed" (numeração bloqueada)
```

### 3.4 Realizar Sorteio

```
Admin → Dashboard → Sorteio
  ↓
Seleciona a rifa (se houver mais de uma)
  ↓
Informa o número sorteado → "Buscar"
  ↓
Sistema localiza o ticket + pedido + cliente
  ↓
Exibe dados do ganhador
  ↓
Clica "Notificar via WhatsApp" → abre conversa com mensagem pré-formatada
```

---

## 4. CRM — Gerenciamento de Clientes

### Cadastro Automático

Todo cliente que efetua uma compra é **automaticamente registrado** no CRM:
- **Identificador único:** número de WhatsApp
- **Vinculação:** ID único (UUID) + WhatsApp são a identidade do cliente
- Se o mesmo WhatsApp comprar novamente, o cadastro é **atualizado** (não duplicado)
- O histórico de pedidos fica sempre vinculado ao cliente pelo WhatsApp

### Cadastro Manual

O operador pode cadastrar clientes fixos antes de qualquer compra:
```
CRM → Novo cliente
  • Nome completo (obrigatório)
  • WhatsApp com DDD (obrigatório — chave única)
  • Observações internas (opcional — visível só para o admin)
```

### Edição de Cliente

Clique no ícone ✏️ ao lado do cliente para editar:
- Nome, WhatsApp, e observações internas
- O WhatsApp editado não pode conflitar com outro cadastro existente

### Identificação Visual

Cada cliente exibe:
- **#ID:** 8 primeiros caracteres do UUID (ex: `#3f8a21c0`)
- **WhatsApp:** link direto para conversa
- **Badges:** total de pedidos + valor total confirmado
- **Nota:** prévia da observação interna (se existir)

### Exclusão

O botão 🗑️ remove o cliente do CRM. **Os pedidos anteriores permanecem** no histórico de pedidos — apenas o cadastro de cliente é removido.

---

## 5. Fotos das Rifas — Padrão e Configuração

### Especificações técnicas recomendadas

| Propriedade | Valor |
|-------------|-------|
| **Dimensões** | **1200 × 630 px** (ratio 16:9) |
| **Tamanho máximo** | 5 MB |
| **Formatos aceitos** | JPEG, PNG, WebP |
| **Qualidade JPEG** | 80–90% (equilíbrio qualidade/tamanho) |
| **Resolução** | 72 DPI (para web) |

**Por que 1200 × 630 px?**
- Ratio 16:9 se adapta perfeitamente a qualquer largura de tela
- Mesmo tamanho usado para previews do WhatsApp e redes sociais
- No mobile (375px): renderiza como ~375 × 210 px — nítido e proporcional
- No desktop (1200px+): ocupa toda a largura do card — sem perda de qualidade

### Como a imagem é exibida

```
Página pública (/rifa/:id):
  ┌─────────────────────────────────┐
  │  [FOTO DA RIFA — aspect-video]  │  ← acima do título
  └─────────────────────────────────┘
  🏆 Nome da Rifa
  Participe e concorra!
  ...

Lista de rifas (/):
  ┌─────────────────────────────────┐
  │  [FOTO DA RIFA — aspect-video]  │  ← topo do card
  └─────────────────────────────────┘
  Nome da Rifa          [Ativa]
  🏆 Prêmio · R$ x,xx · Data
  [Ver números e participar]
```

### Fluxo de upload

```
Admin → Gerenciar Rifas
  → "Adicionar foto" (botão seletor na criação)
  → ou "Gerenciar foto" (no card da rifa já criada)
  
  Ao selecionar:
    1. Preview inline aparece imediatamente
    2. Badge "Nova foto" indica que ainda não foi salva
    3. Hover na imagem → botões "Trocar foto" e "Remover"
    4. Clicar "Salvar foto" → upload para Supabase Storage
```

---

## 6. Passo a Passo: Criar o Bucket no Supabase

> O arquivo `supabase/migrations/003_raffle_image_customer_notes.sql` já contém
> os comandos SQL para criar o bucket automaticamente. Se preferir fazer
> manualmente pelo Dashboard, siga os passos abaixo.

### Opção A — Via SQL Editor (recomendado)

1. Acesse seu projeto em [supabase.com](https://supabase.com)
2. Vá em **SQL Editor** → **New query**
3. Cole e execute o conteúdo de `supabase/migrations/003_raffle_image_customer_notes.sql`
4. ✅ Pronto — bucket criado com todas as políticas RLS configuradas

### Opção B — Via Dashboard (manual)

#### Passo 1: Criar o bucket

1. No menu lateral, clique em **Storage**
2. Clique no botão **New bucket**
3. Preencha:
   - **Name:** `raffle-images`
   - **Public bucket:** ✅ ativado (imagens devem ser acessíveis publicamente)
   - **File size limit:** `5242880` (5 MB)
   - **Allowed MIME types:** `image/jpeg, image/png, image/webp, image/gif`
4. Clique em **Save**

#### Passo 2: Configurar políticas RLS

Vá em **Storage → Policies** e crie as seguintes políticas para o bucket `raffle-images`:

**Política 1 — Leitura pública**
```
Name:    raffle_images_public_read
Operation: SELECT
Target roles: (todos / anon)
Policy: bucket_id = 'raffle-images'
```

**Política 2 — Upload autenticado**
```
Name:    raffle_images_admin_upload
Operation: INSERT
Target roles: authenticated
Policy: bucket_id = 'raffle-images'
```

**Política 3 — Update autenticado**
```
Name:    raffle_images_admin_update
Operation: UPDATE
Target roles: authenticated
Policy: bucket_id = 'raffle-images'
```

**Política 4 — Delete autenticado**
```
Name:    raffle_images_admin_delete
Operation: DELETE
Target roles: authenticated
Policy: bucket_id = 'raffle-images'
```

#### Passo 3: Verificar a URL pública

Após o bucket criado, a URL base das imagens segue o padrão:
```
https://<seu-projeto>.supabase.co/storage/v1/object/public/raffle-images/<path>
```

#### Passo 4: Adicionar coluna image_url na tabela raffles

Se você não rodou a migration 003, execute manualmente:
```sql
ALTER TABLE public.raffles
  ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT NULL;
```

#### Passo 5: Adicionar coluna notes na tabela customers

```sql
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS notes TEXT DEFAULT NULL;
```

### Checklist final

- [ ] Bucket `raffle-images` criado com visibilidade pública
- [ ] 4 políticas RLS configuradas
- [ ] Coluna `image_url` adicionada à tabela `raffles`
- [ ] Coluna `notes` adicionada à tabela `customers`
- [ ] Variáveis de ambiente `.env` configuradas (VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY)

---

## 7. Configuração Inicial do Sistema

### Variáveis de ambiente

Copie `.env.example` para `.env` e preencha:
```bash
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Criar o primeiro admin

```bash
node scripts/create-admin.mjs
```

### Configurar dados de pagamento

1. Acesse `/admin/login`
2. Vá em **Configurações**
3. Preencha:
   - **Chave PIX:** sua chave (CPF, email, telefone ou aleatória)
   - **WhatsApp:** número que receberá os comprovantes (com DDD, sem +55)
   - **Mensagem de premiação:** texto enviado ao ganhador via WhatsApp

### Executar as migrations

Execute na ordem no SQL Editor do Supabase:
1. `supabase/schema.sql` — schema base
2. `supabase/migrations/002_crm_draw.sql` — CRM e sorteio
3. `supabase/migrations/003_raffle_image_customer_notes.sql` — fotos e notas

---

## 8. PWA — Instalação nos Dispositivos

### Android (Chrome / Edge)

O banner de instalação aparece automaticamente após alguns segundos de uso.

1. Toque em **"Adicionar à tela inicial"** no banner
2. Ou: menu do Chrome (⋮) → **"Instalar aplicativo"**
3. O ícone aparece na tela inicial como um app nativo

### iOS (Safari)

O Safari não exibe o banner automático. O app mostra instruções:

1. Toque no botão **Compartilhar** (⬆️) no Safari
2. Role para baixo e toque em **"Adicionar à Tela de Início"**
3. Toque em **Adicionar**

### Desktop (Chrome / Edge)

1. Ícone de instalação (➕) na barra de endereços
2. Ou: menu do Chrome → **"Instalar Rifa Online"**

### Comportamento offline

Após instalado, o app funciona em modo offline para:
- ✅ Visualizar rifas já carregadas (cache)
- ✅ Ver a interface completa
- ❌ Criar novos pedidos (requer conexão com Supabase)
- ❌ Carregar novas rifas não visitadas anteriormente

---

## 9. Identidade Visual — Logo e Nome da Empresa

### Onde são exibidos

| Local | Logo | Nome |
|-------|------|------|
| Topbar do Admin (canto superior esquerdo) | ✅ | ✅ |
| Tela de Login | ✅ | ✅ |
| Página Inicial (/) | ✅ | ✅ |
| Favicon do navegador / aba | ✅ dinâmico | — |
| Título da aba do navegador | — | ✅ dinâmico |

### Configuração da Logo

```
Admin → Configurações → Logo da Empresa
  1. Clique em "Selecionar logo"
  2. Escolha um arquivo PNG (obrigatório)
  3. Preview aparece instantaneamente
  4. Clique "Salvar logo" → upload para bucket brand-assets
  → Topbar, Login e HomePage atualizam imediatamente
```

**Especificações:**
- Formato: **apenas PNG**
- Tamanho máximo: 2 MB
- Dimensão: qualquer tamanho aceito — sistema usa `object-contain` para preservar proporção sem distorção nem corte
- Recomendado: imagem quadrada (ex: 512 × 512 px) para melhor exibição na topbar (28 × 28 px) e favicon

### Passo a Passo: Criar o Bucket brand-assets no Supabase

#### Opção A — Via SQL Editor (recomendado)

1. Acesse seu projeto em [supabase.com](https://supabase.com)
2. Vá em **SQL Editor** → **New query**
3. Cole e execute o conteúdo de `supabase/migrations/004_brand_identity.sql`
4. ✅ Bucket criado com todas as políticas RLS configuradas

#### Opção B — Via Dashboard (manual)

**Passo 1: Criar o bucket**

1. No menu lateral, clique em **Storage**
2. Clique em **New bucket**
3. Preencha:
   - **Name:** `brand-assets`
   - **Public bucket:** ✅ ativado
   - **File size limit:** `2097152` (2 MB)
   - **Allowed MIME types:** `image/png`
4. Clique em **Save**

**Passo 2: Configurar políticas RLS**

Vá em **Storage → Policies** e crie para o bucket `brand-assets`:

```sql
-- Leitura pública
CREATE POLICY "brand_assets_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'brand-assets');

-- Upload autenticado
CREATE POLICY "brand_assets_admin_upload" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'brand-assets' AND auth.role() = 'authenticated');

-- Update autenticado
CREATE POLICY "brand_assets_admin_update" ON storage.objects
  FOR UPDATE USING (bucket_id = 'brand-assets' AND auth.role() = 'authenticated');

-- Delete autenticado
CREATE POLICY "brand_assets_admin_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'brand-assets' AND auth.role() = 'authenticated');
```

**Passo 3: Adicionar settings no banco**

```sql
INSERT INTO public.settings (key, value)
VALUES ('company_name', 'Rifa Online'), ('logo_url', '')
ON CONFLICT (key) DO NOTHING;
```

#### Checklist do bucket brand-assets

- [ ] Bucket `brand-assets` criado com visibilidade pública
- [ ] Limite de arquivo: 2 MB
- [ ] MIME types restritos a `image/png`
- [ ] 4 políticas RLS configuradas
- [ ] Settings `company_name` e `logo_url` inseridas na tabela settings

### Como a Logo vira Favicon

O hook `useLogoFavicon` (ativo em toda a aplicação via `App.tsx`) monitora `logo_url` nas settings:
- Quando uma logo é salva → remove o `<link rel="icon">` existente e insere um novo apontando para a URL da logo
- Quando a logo é removida → volta para `/favicon.png` (padrão)
- Atualização imediata, sem precisar recarregar a página

---

## 10. Referência Rápida

### Rotas do sistema

| Rota | Tipo | Descrição |
|------|------|-----------|
| `/` | Pública | Lista de rifas disponíveis |
| `/rifa/:id` | Pública | Página de participação da rifa |
| `/admin/login` | Pública | Login do administrador |
| `/admin/dashboard` | Admin | Pedidos + Sorteio |
| `/admin/raffles` | Admin | Criar e gerenciar rifas |
| `/admin/crm` | Admin | Clientes cadastrados |
| `/admin/settings` | Admin | PIX, WhatsApp, mensagem |

### Status dos pedidos

| Status | Significado |
|--------|-------------|
| `pending` | Aguardando pagamento PIX |
| `confirmed` | Pagamento confirmado pelo admin |
| `canceled` | Pedido cancelado (números liberados) |

### Status dos tickets

| Status | Significado |
|--------|-------------|
| `available` | Número disponível para compra |
| `pending` | Reservado, aguardando pagamento |
| `confirmed` | Pago e confirmado |

### Atalhos do teclado (DrawPanel)

- `Enter` no campo do número → aciona a busca do ganhador

---

*Documento gerado automaticamente pelo sistema Rifa Online.*
