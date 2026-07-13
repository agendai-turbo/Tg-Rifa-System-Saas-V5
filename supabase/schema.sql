-- ============================================================
-- RIFA ONLINE - Schema Supabase
-- Execute no SQL Editor do seu projeto Supabase
--
-- ATENÇÃO: este script faz DROP das tabelas existentes antes
-- de recriar. Execute apenas em banco novo ou de teste.
-- ============================================================

-- Remove tabelas na ordem correta (respeita foreign keys)
drop table if exists public.tickets  cascade;
drop table if exists public.orders   cascade;
drop table if exists public.raffles  cascade;
drop table if exists public.settings cascade;

-- ============================================================
-- TABELA: raffles
-- ============================================================
create table public.raffles (
  id            uuid        primary key default gen_random_uuid(),
  slug          text        unique,
  name          text        not null,
  prize         text        not null,
  ticket_price  numeric(10,2) not null,
  total_numbers integer     not null,
  draw_date     date        not null,
  image_url     text        default null,
  created_at    timestamptz not null default now()
);

-- ============================================================
-- TABELA: orders
-- ============================================================
create table public.orders (
  id                uuid        primary key default gen_random_uuid(),
  customer_name     text        not null,
  customer_whatsapp text        not null,
  raffle_id         uuid        not null references public.raffles(id) on delete cascade,
  total_amount      numeric(10,2) not null,
  status            text        not null default 'pending'
                                check (status in ('pending', 'confirmed', 'canceled')),
  created_at        timestamptz not null default now()
);

-- ============================================================
-- TABELA: tickets
-- ============================================================
create table public.tickets (
  id        uuid    primary key default gen_random_uuid(),
  raffle_id uuid    not null references public.raffles(id) on delete cascade,
  number    integer not null,
  status    text    not null default 'available'
                    check (status in ('available', 'pending', 'confirmed')),
  order_id  uuid    references public.orders(id) on delete set null,
  unique (raffle_id, number)
);

-- ============================================================
-- TABELA: settings (chave/valor)
-- ============================================================
create table public.settings (
  key        text        primary key,
  value      text        not null,
  updated_at timestamptz not null default now()
);

-- Valores padrão
insert into public.settings (key, value) values
  ('pix_key',         'chavepix@email.com'),
  ('whatsapp_number', '5511999999999')
on conflict (key) do nothing;

-- ============================================================
-- INDEXES
-- ============================================================
create index tickets_raffle_id_idx on public.tickets(raffle_id);
create index tickets_order_id_idx  on public.tickets(order_id);
create index tickets_status_idx    on public.tickets(status);
create index orders_raffle_id_idx  on public.orders(raffle_id);
create index orders_status_idx     on public.orders(status);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.raffles  enable row level security;
alter table public.orders   enable row level security;
alter table public.tickets  enable row level security;
alter table public.settings enable row level security;

-- raffles: leitura pública / escrita autenticada
create policy "raffles_public_read"  on public.raffles for select using (true);
create policy "raffles_admin_insert" on public.raffles for insert with check (auth.role() = 'authenticated');
create policy "raffles_admin_update" on public.raffles for update using (auth.role() = 'authenticated');
create policy "raffles_admin_delete" on public.raffles for delete using (auth.role() = 'authenticated');

-- orders: inserção pública (cliente cria pedido) / update/delete autenticado
create policy "orders_public_insert" on public.orders for insert with check (true);
create policy "orders_public_read"   on public.orders for select using (true);
create policy "orders_admin_update"  on public.orders for update using (auth.role() = 'authenticated');
create policy "orders_admin_delete"  on public.orders for delete using (auth.role() = 'authenticated');

-- tickets: leitura e escrita públicas (reserva pelo cliente) / delete autenticado
create policy "tickets_public_read"   on public.tickets for select using (true);
create policy "tickets_public_insert" on public.tickets for insert with check (true);
create policy "tickets_public_update" on public.tickets for update using (true);
create policy "tickets_admin_delete"  on public.tickets for delete using (auth.role() = 'authenticated');

-- settings: leitura pública / escrita autenticada
create policy "settings_public_read"  on public.settings for select using (true);
create policy "settings_admin_update" on public.settings for update using (auth.role() = 'authenticated');
create policy "settings_admin_insert" on public.settings for insert with check (auth.role() = 'authenticated');

-- ============================================================
-- REALTIME
-- Após executar este SQL, ative o Realtime para a tabela
-- "tickets" em: Database → Replication → Tables
-- ============================================================
