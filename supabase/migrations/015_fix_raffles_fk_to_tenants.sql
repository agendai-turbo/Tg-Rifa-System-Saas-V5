-- ============================================================
-- MIGRATION: 015_fix_raffles_fk_to_tenants.sql
-- Descrição: Corrige a Foreign Key raffles_tenant_id_fkey para apontar
-- para a tabela public.tenants(id) em vez de users.
-- ============================================================

-- 1. RAFFLES: Apontar FK para public.tenants(id)
ALTER TABLE public.raffles DROP CONSTRAINT IF EXISTS raffles_tenant_id_fkey;
ALTER TABLE public.raffles
  ADD CONSTRAINT raffles_tenant_id_fkey
  FOREIGN KEY (tenant_id)
  REFERENCES public.tenants(id)
  ON DELETE CASCADE;

-- 2. ORDERS: Apontar FK para public.tenants(id)
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_tenant_id_fkey;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_tenant_id_fkey
  FOREIGN KEY (tenant_id)
  REFERENCES public.tenants(id)
  ON DELETE CASCADE;

-- 3. TICKETS: Apontar FK para public.tenants(id)
ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_tenant_id_fkey;
ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_tenant_id_fkey
  FOREIGN KEY (tenant_id)
  REFERENCES public.tenants(id)
  ON DELETE CASCADE;
