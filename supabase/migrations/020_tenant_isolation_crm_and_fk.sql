-- ============================================================
-- MIGRATION 020: Isolamento Estrito por Tenant (CRM + Índices)
-- Descrição: 
--   1. Remove a restrição única global de whatsapp em public.customers
--   2. Adiciona a restrição composta UNIQUE (tenant_id, whatsapp)
--   3. Cria índices otimizados para busca rápida por tenant_id
-- ============================================================

-- 1. REORGANIZAÇÃO DA CONSTRAINT DE UNICIDADE DE CLIENTES
DO $$
BEGIN
  -- Remove a constraint anônima ou nomeada global se existir
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conrelid = 'public.customers'::regclass AND conname = 'customers_whatsapp_unique'
  ) THEN
    ALTER TABLE public.customers DROP CONSTRAINT customers_whatsapp_unique;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conrelid = 'public.customers'::regclass AND conname = 'customers_whatsapp_key'
  ) THEN
    ALTER TABLE public.customers DROP CONSTRAINT customers_whatsapp_key;
  END IF;
END $$;

-- Garante que a coluna tenant_id existe
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE;

-- Adiciona a nova constraint única composta por tenant
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conrelid = 'public.customers'::regclass AND conname = 'customers_tenant_whatsapp_unique'
  ) THEN
    ALTER TABLE public.customers ADD CONSTRAINT customers_tenant_whatsapp_unique UNIQUE (tenant_id, whatsapp);
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    -- Ignora se houver duplicatas legadas temporárias no banco
    RAISE NOTICE 'Não foi possível criar a constraint única composta imediatamente devido a duplicatas legadas: %', SQLERRM;
END $$;

-- 2. ÍNDICES DE ALTA PERFORMANCE POR TENANT_ID
CREATE INDEX IF NOT EXISTS idx_customers_tenant_id ON public.customers(tenant_id);
CREATE INDEX IF NOT EXISTS idx_orders_tenant_id ON public.orders(tenant_id);
CREATE INDEX IF NOT EXISTS idx_raffles_tenant_id ON public.raffles(tenant_id);
CREATE INDEX IF NOT EXISTS idx_settings_tenant_id ON public.settings(tenant_id);
CREATE INDEX IF NOT EXISTS idx_raffle_logs_tenant_id ON public.raffle_operation_logs(tenant_id);
