-- ============================================================
-- MIGRATION 024: Sistema de Links de Indicação (Afiliados)
-- Descrição:
--   1. Criação da tabela public.affiliates com isolamento por tenant_id
--   2. Constraint de unicidade amigável UNIQUE(tenant_id, slug)
--   3. Habilitação de RLS e políticas de acesso
--   4. Adição de colunas de rastreamento de afiliado em public.orders
-- ============================================================

-- 1. CRIAÇÃO DA TABELA DE AFILIADOS
CREATE TABLE IF NOT EXISTS public.affiliates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  whatsapp text NOT NULL,
  slug text NOT NULL,
  commission_type text NOT NULL DEFAULT 'per_ticket', -- 'per_ticket' | 'percentage'
  commission_value numeric(10, 2) NOT NULL DEFAULT 0.00,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. CONSTRAINT DE UNICIDADE COMPOSTA POR TENANT
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.affiliates'::regclass AND conname = 'affiliates_tenant_slug_unique'
  ) THEN
    ALTER TABLE public.affiliates ADD CONSTRAINT affiliates_tenant_slug_unique UNIQUE (tenant_id, slug);
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Constraint unique (tenant_id, slug) já existente ou ignorada.';
END $$;

-- ÍNDICES DE PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_affiliates_tenant_id ON public.affiliates(tenant_id);
CREATE INDEX IF NOT EXISTS idx_affiliates_slug ON public.affiliates(slug);

-- 3. HABILITAÇÃO E POLÍTICAS DE RLS (ROW LEVEL SECURITY)
ALTER TABLE public.affiliates ENABLE ROW LEVEL SECURITY;

-- Política de Leitura Pública (necessária para validar o slug do afiliado na compra pública)
DROP POLICY IF EXISTS "Public read affiliates" ON public.affiliates;
CREATE POLICY "Public read affiliates"
  ON public.affiliates
  FOR SELECT
  USING (true);

-- Política de Gerenciamento do Admin/Tenant (Insert, Update, Delete)
DROP POLICY IF EXISTS "Tenants can manage their own affiliates" ON public.affiliates;
CREATE POLICY "Tenants can manage their own affiliates"
  ON public.affiliates
  FOR ALL
  USING (
    tenant_id = auth.uid() OR
    tenant_id IN (SELECT id FROM public.tenants WHERE user_id = auth.uid())
  )
  WITH CHECK (
    tenant_id = auth.uid() OR
    tenant_id IN (SELECT id FROM public.tenants WHERE user_id = auth.uid())
  );

-- 4. ADIÇÃO DE COLUNAS DE AFILIADO NA TABELA DE PEDIDOS (PUBLIC.ORDERS)
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS affiliate_id uuid REFERENCES public.affiliates(id) ON DELETE SET NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS affiliate_slug text;

CREATE INDEX IF NOT EXISTS idx_orders_affiliate_id ON public.orders(affiliate_id);
CREATE INDEX IF NOT EXISTS idx_orders_affiliate_slug ON public.orders(affiliate_slug);
