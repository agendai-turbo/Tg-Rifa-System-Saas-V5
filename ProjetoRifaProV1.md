# 🎟️ Rifa Pro V1 — Documento de Arquitetura e Levantamento (DAL)

> Versão: 1.0.0 · Julho 2026  
> Repositório: https://github.com/agendai-turbo/RIFA-V1  
> Deploy: Vercel + Supabase

---

## Sumário

1. [Apresentação para o Cliente](#1-apresentação-para-o-cliente)
2. [Visão Geral do Produto](#2-visão-geral-do-produto)
3. [Stack Tecnológica](#3-stack-tecnológica)
4. [Arquitetura do Sistema](#4-arquitetura-do-sistema)
5. [Estrutura de Pastas](#5-estrutura-de-pastas)
6. [Banco de Dados — Schema Completo](#6-banco-de-dados--schema-completo)
7. [Storage Buckets](#7-storage-buckets)
8. [Migrations — Histórico de Versões](#8-migrations--histórico-de-versões)
9. [Serviços e Camada de Dados](#9-serviços-e-camada-de-dados)
10. [Hooks Customizados](#10-hooks-customizados)
11. [Contexto Global](#11-contexto-global)
12. [Rotas e Páginas](#12-rotas-e-páginas)
13. [Componentes](#13-componentes)
14. [PWA — Progressive Web App](#14-pwa--progressive-web-app)
15. [Responsividade e UX Mobile](#15-responsividade-e-ux-mobile)
16. [Identidade Visual Dinâmica](#16-identidade-visual-dinâmica)
17. [Segurança — Row Level Security](#17-segurança--row-level-security)
18. [Fluxos Operacionais](#18-fluxos-operacionais)
19. [Variáveis de Ambiente](#19-variáveis-de-ambiente)
20. [Deploy — Vercel + Supabase](#20-deploy--vercel--supabase)
21. [Referência Rápida](#21-referência-rápida)

---

## 1. Apresentação para o Cliente

---

### 🏆 O que você tem nas mãos

Você acabou de receber um sistema completo de rifas online — pronto para usar, pronto para vender, pronto para crescer.

Não é um formulário simples. Não é uma planilha. É uma plataforma profissional que coloca a sua rifa na internet em minutos, com tudo que você precisa para vender, controlar e sortear com segurança.

---

### 📱 Seus clientes vão amar

Imagine um cliente abrindo o celular, entrando no link da sua rifa e vendo isso:

- A foto do prêmio logo de cara, grande e bonita
- Os números disponíveis em um grid colorido e intuitivo
- Seleção de números com um toque
- Pagamento via PIX com a chave aparecendo na tela
- Botão direto para mandar o comprovante no seu WhatsApp

**Tudo isso sem precisar baixar nada.** Funciona direto no navegador do celular, rápido como um app nativo. E se quiser, o cliente pode até instalar na tela inicial do celular como se fosse um aplicativo de verdade.

---

### 🛡️ Você no controle total

No painel do administrador — que só você acessa, com senha — você tem:

**Dashboard de Pedidos**
Todos os pedidos em tempo real. Pendentes, confirmados, cancelados. Você confirma o pagamento com um clique, e o número do cliente fica bloqueado automaticamente para mais ninguém comprar.

**Gerenciador de Rifas**
Crie quantas rifas quiser. Cada uma com nome, prêmio, valor por número, data do sorteio e foto. O sistema gera todos os bilhetes numerados automaticamente — você não precisa fazer nada manualmente.

**Sorteio Integrado**
No dia do sorteio, você digita o número sorteado e o sistema encontra o ganhador na hora. Nome, WhatsApp, quais números ele comprou. Com um botão você já envia a mensagem de parabéns direto pelo WhatsApp — com o texto que você configurou.

**CRM de Clientes**
Todo cliente que compra um bilhete entra automaticamente na sua lista de clientes, identificado pelo WhatsApp. Você tem o histórico completo de compras de cada pessoa. Pode cadastrar clientes manualmente, adicionar notas internas, e entrar em contato direto pelo WhatsApp com um clique.

**Identidade Visual**
O sistema leva a cara da sua empresa. Você coloca sua logo e o nome da sua empresa nas configurações — e eles aparecem na topbar, na tela de login, na página inicial e até no favicon da aba do navegador. Tudo muda na hora, sem precisar de programador.

---

### 💡 Por que isso é diferente de tudo que você já usou

| O que você tinha antes | O que você tem agora |
|---|---|
| Grupos de WhatsApp bagunçados | Sistema organizado com status de cada pedido |
| Planilha manual de clientes | CRM automático com histórico completo |
| Foto do prêmio no status | Página profissional com imagem e informações |
| Sorteio na mão ou live | Ferramenta integrada que encontra o ganhador em segundos |
| Link genérico | Sua logo, seu nome, sua identidade visual |
| Só funciona no PC | Perfeito no celular, tablet e computador |

---

### 🚀 Em resumo

Você tem um negócio de rifas. Agora ele tem uma plataforma à altura. Profissional, bonito, fácil de usar — para você e para seus clientes.

---

## 2. Visão Geral do Produto

**Rifa Pro V1** é uma aplicação web full-stack para gestão e venda de rifas online.

| Dimensão | Detalhe |
|---|---|
| **Tipo** | SPA (Single Page Application) + PWA |
| **Público** | B2C — operador (admin) + clientes finais |
| **Acesso público** | Lista de rifas + página de compra de bilhetes |
| **Acesso privado** | Painel admin com autenticação Supabase Auth |
| **Pagamento** | PIX manual + confirmação via WhatsApp |
| **Hospedagem** | Vercel (frontend) + Supabase (backend) |
| **Repositório** | https://github.com/agendai-turbo/RIFA-V1 |

---

## 3. Stack Tecnológica

### Frontend
| Tecnologia | Versão | Função |
|---|---|---|
| React | 18.3.1 | UI framework |
| TypeScript | 5.5.3 | Tipagem estática |
| Vite | 5.4.6 | Bundler e dev server |
| Tailwind CSS | 3.4.11 | Estilização utilitária |
| Radix UI | variadas | Componentes acessíveis (Dialog, Label, Select, Toast) |
| React Router DOM | 6.26.2 | Roteamento SPA |
| Zustand | 5.0.0 | Estado global de autenticação |
| Lucide React | 0.441.0 | Ícones SVG |
| class-variance-authority | 0.7.0 | Variantes de componentes |
| tailwind-merge | 2.5.2 | Merge de classes Tailwind |
| tailwindcss-animate | 1.0.7 | Animações CSS |

### Backend (Supabase)
| Serviço | Uso |
|---|---|
| PostgreSQL | Banco de dados principal |
| Supabase Auth | Autenticação do admin (email + senha) |
| Supabase Storage | Imagens de rifas + logo da empresa |
| Supabase Realtime | Atualização em tempo real dos tickets |
| Row Level Security | Controle de acesso por tabela |

### Build & Deploy
| Ferramenta | Uso |
|---|---|
| vite-plugin-pwa | Geração automática de Service Worker + Manifest |
| Workbox | Estratégias de cache (CacheFirst, NetworkFirst, StaleWhileRevalidate) |
| sharp | Geração de ícones PNG para o PWA |
| Vercel | Hospedagem e CI/CD do frontend |

---

## 4. Arquitetura do Sistema

```
┌──────────────────────────────────────────────────────────────────┐
│                         CLIENTE (Browser)                         │
│                                                                    │
│  ┌────────────────┐   ┌──────────────────┐   ┌────────────────┐  │
│  │  Página Pública│   │  Página da Rifa  │   │  Painel Admin  │  │
│  │       /        │   │   /rifa/:id      │   │   /admin/*     │  │
│  └───────┬────────┘   └────────┬─────────┘   └───────┬────────┘  │
│          │                     │                      │            │
│          └─────────────────────┴──────────────────────┘            │
│                                │                                   │
│                  React Router + SettingsContext                    │
│                  (logo, nome da empresa, pix, wpp)                 │
│                                │                                   │
│                     Supabase JS Client SDK                         │
└────────────────────────────────┬───────────────────────────────────┘
                                 │ HTTPS
┌────────────────────────────────▼───────────────────────────────────┐
│                          SUPABASE                                   │
│                                                                     │
│  ┌─────────────┐  ┌──────────┐  ┌────────────────┐  ┌──────────┐  │
│  │  PostgreSQL │  │   Auth   │  │    Storage     │  │ Realtime │  │
│  │             │  │  (JWT)   │  │  raffle-images │  │ tickets  │  │
│  │  raffles    │  │          │  │  brand-assets  │  │  table   │  │
│  │  orders     │  │  admin   │  │                │  │          │  │
│  │  tickets    │  │  only    │  │  (público)     │  │          │  │
│  │  customers  │  │          │  │                │  │          │  │
│  │  settings   │  │          │  │                │  │          │  │
│  │  draw_nums  │  │          │  │                │  │          │  │
│  └─────────────┘  └──────────┘  └────────────────┘  └──────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 5. Estrutura de Pastas

```
RifaV2/
├── public/
│   ├── manifest.json              # Web App Manifest (PWA)
│   ├── favicon.svg                # Favicon padrão SVG
│   ├── favicon.png                # Favicon padrão PNG
│   └── icons/                     # Ícones PWA (72→512px)
│       ├── icon-72x72.png
│       ├── icon-96x96.png
│       ├── icon-128x128.png
│       ├── icon-144x144.png
│       ├── icon-152x152.png
│       ├── icon-192x192.png
│       ├── icon-384x384.png
│       └── icon-512x512.png
│
├── scripts/
│   ├── create-admin.mjs           # Cria usuário admin no Supabase
│   ├── generate-icons.mjs         # Gera SVGs dos ícones PWA
│   └── generate-icons-png.mjs     # Converte SVGs → PNGs via sharp
│
├── src/
│   ├── App.tsx                    # Roteamento principal + AppShell
│   ├── main.tsx                   # Entry point + registro PWA
│   ├── index.css                  # Tema dark global + utilitários
│   ├── vite-env.d.ts              # Tipos Vite + PWA
│   │
│   ├── components/
│   │   ├── admin/
│   │   │   ├── AdminLayout.tsx    # Layout com topbar + sidebar
│   │   │   ├── CreateRaffleForm.tsx # Formulário de criação de rifa
│   │   │   ├── CustomerFormModal.tsx # Modal criar/editar cliente CRM
│   │   │   ├── DrawPanel.tsx      # Painel de sorteio
│   │   │   ├── ImageUploader.tsx  # Upload de foto da rifa
│   │   │   ├── LogoUploader.tsx   # Upload de logo da empresa (PNG)
│   │   │   └── OrderCard.tsx      # Card de pedido no dashboard
│   │   │
│   │   ├── auth/
│   │   │   └── ProtectedRoute.tsx # Guard de rota autenticada
│   │   │
│   │   ├── raffle/
│   │   │   ├── CheckoutForm.tsx   # Formulário de compra (fixed mobile)
│   │   │   ├── PixModal.tsx       # Modal com chave PIX + link WhatsApp
│   │   │   ├── TicketGrid.tsx     # Grid de números clicável
│   │   │   └── TicketLegend.tsx   # Legenda de status dos números
│   │   │
│   │   └── ui/
│   │       ├── badge.tsx          # Componente Badge
│   │       ├── button.tsx         # Componente Button (variantes)
│   │       ├── card.tsx           # Componente Card
│   │       ├── dialog.tsx         # Componente Dialog (Radix)
│   │       ├── input.tsx          # Componente Input
│   │       ├── label.tsx          # Componente Label
│   │       └── InstallPrompt.tsx  # Banner PWA "Instalar App"
│   │
│   ├── context/
│   │   └── SettingsContext.tsx    # Context global: settings reativas
│   │
│   ├── hooks/
│   │   ├── useAuth.ts             # Auth: signIn, signOut, user
│   │   ├── useCRM.ts              # CRUD de clientes CRM
│   │   ├── useDraw.ts             # Sorteio: busca ganhador
│   │   ├── useLogoFavicon.ts      # Favicon + title dinâmicos
│   │   ├── useOrders.ts           # CRUD de pedidos
│   │   ├── useRaffle.ts           # Busca de rifas
│   │   ├── useSettings.ts         # CRUD de settings
│   │   └── useTickets.ts          # Grid de tickets + seleção
│   │
│   ├── lib/
│   │   ├── supabase.ts            # Cliente Supabase
│   │   └── utils.ts               # cn(), formatCurrency(), formatDate()
│   │
│   ├── pages/
│   │   ├── HomePage.tsx           # Lista pública de rifas
│   │   ├── RafflePage.tsx         # Página pública de compra
│   │   └── admin/
│   │       ├── CRMPage.tsx        # Gerenciamento de clientes
│   │       ├── DashboardPage.tsx  # Pedidos + sorteio
│   │       ├── LoginPage.tsx      # Login do admin
│   │       ├── RafflesPage.tsx    # Gerenciamento de rifas + fotos
│   │       └── SettingsPage.tsx   # Logo, nome, PIX, WhatsApp, msg
│   │
│   ├── services/
│   │   ├── authService.ts         # signIn, signOut
│   │   ├── customerService.ts     # CRUD clientes (upsert, create, update, remove)
│   │   ├── drawService.ts         # Registrar e buscar sorteio
│   │   ├── orderService.ts        # Criar, confirmar, cancelar pedidos
│   │   ├── raffleService.ts       # CRUD rifas + uploadImage + deleteImage
│   │   ├── settingsService.ts     # Leitura/escrita settings + uploadLogo
│   │   └── ticketService.ts       # Gerar, reservar, confirmar, liberar tickets
│   │
│   ├── store/
│   │   └── authStore.ts           # Zustand: estado de autenticação global
│   │
│   └── types/
│       └── index.ts               # Todos os tipos TypeScript do projeto
│
├── supabase/
│   ├── schema.sql                 # Schema base (raffles, orders, tickets, settings)
│   ├── create_admin.sql           # Helper SQL para criar admin
│   └── migrations/
│       ├── 002_crm_draw.sql       # customers + raffle_draw_numbers + RLS
│       ├── 003_raffle_image_customer_notes.sql  # image_url + notes + bucket raffle-images
│       └── 004_brand_identity.sql # company_name + logo_url + bucket brand-assets
│
├── .env                           # Variáveis reais (NÃO commitado)
├── .env.example                   # Template de variáveis (commitado, sem valores)
├── .gitignore                     # node_modules, dist, .env
├── index.html                     # HTML com meta PWA, OG, apple-touch
├── package.json
├── tailwind.config.js             # Tema dark + breakpoint xs (375px) customizado
├── tsconfig.json
├── vite.config.ts                 # Vite + vite-plugin-pwa (Workbox)
├── DicasDeUso.md                  # Guia operacional completo
├── MudançaDeIdVisual.md           # Histórico de mudanças de identidade
└── ProjetoRifaProV1.md            # Este documento
```

---
