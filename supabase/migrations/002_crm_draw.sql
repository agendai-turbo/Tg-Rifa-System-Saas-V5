-- ============================================================
-- MIGRATION 002 — CRM de Clientes + Números Sorteados
-- Execute no SQL Editor do Supabase (após schema.sql base)
-- ============================================================

-- ============================================================
-- TABELA: customers (CRM)
-- Identificador único: customer_whatsapp
-- ============================================================
create table if not exists public.customers (
  id                 uuid        primary key default gen_random_uuid(),
  name               text        not null,
  whatsapp           text        not null unique,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists customers_whatsapp_idx on public.customers(whatsapp);

-- ============================================================
-- TABELA: raffle_draw_numbers
-- Números sorteados por rifa (pode haver múltiplos sorteios)
-- ============================================================
create table if not exists public.raffle_draw_numbers (
  id          uuid        primary key default gen_random_uuid(),
  raffle_id   uuid        not null references public.raffles(id) on delete cascade,
  number      integer     not null,
  drawn_at    timestamptz not null default now(),
  unique (raffle_id, number)
);

create index if not exists draw_numbers_raffle_idx on public.raffle_draw_numbers(raffle_id);

-- ============================================================
-- NOVA SETTING: winner_message
-- ============================================================
insert into public.settings (key, value)
values (
  'winner_message',
  'Parabéns! 🎉 Você foi o vencedor da ação {raffle_name}! Entre em contato para retirar seu prêmio.'
)
on conflict (key) do nothing;

-- ============================================================
-- RLS
-- ============================================================
alter table public.customers          enable row level security;
alter table public.raffle_draw_numbers enable row level security;

-- customers: inserção/leitura pública (checkout cria/atualiza), update admin
create policy "customers_public_insert" on public.customers for insert with check (true);
create policy "customers_public_read"   on public.customers for select using (true);
create policy "customers_public_update" on public.customers for update using (true);
create policy "customers_admin_delete"  on public.customers for delete using (auth.role() = 'authenticated');

-- draw_numbers: leitura pública, escrita apenas admin
create policy "draw_public_read"   on public.raffle_draw_numbers for select using (true);
create policy "draw_admin_insert"  on public.raffle_draw_numbers for insert with check (auth.role() = 'authenticated');
create policy "draw_admin_delete"  on public.raffle_draw_numbers for delete using (auth.role() = 'authenticated');
