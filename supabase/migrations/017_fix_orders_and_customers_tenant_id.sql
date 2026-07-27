-- ============================================================
-- MIGRATION: 017_fix_orders_and_customers_tenant_id.sql
-- Descrição: Ajusta orders.tenant_id e clientes para evitar restrição not-null
-- ============================================================

-- 1. Garante que orders.tenant_id existe e permite NULL (para nunca bloquear checkout)
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE;
ALTER TABLE public.orders ALTER COLUMN tenant_id DROP NOT NULL;

-- 2. Se a tabela customers possuir tenant_id, garante que permite NULL
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'tenant_id'
  ) THEN
    ALTER TABLE public.customers ALTER COLUMN tenant_id DROP NOT NULL;
  END IF;
END $$;
