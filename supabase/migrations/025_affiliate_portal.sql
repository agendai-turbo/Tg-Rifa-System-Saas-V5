-- ============================================================
-- MIGRATION 025: Portal Exclusivo do Afiliado
-- Descrição:
--   1. Adiciona colunas de acesso ao portal na tabela public.affiliates
--      - portal_enabled: habilita/desabilita acesso individual
--      - portal_email:   e-mail de login do afiliado no portal
--      - portal_password_hash: SHA-256 (hex) da senha definida pelo admin
--   2. Constraint de unicidade: (tenant_id, portal_email)
-- ============================================================

-- 1. COLUNAS DE PORTAL
ALTER TABLE public.affiliates
  ADD COLUMN IF NOT EXISTS portal_enabled       boolean  NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS portal_email         text,
  ADD COLUMN IF NOT EXISTS portal_password_hash text;

-- 2. CONSTRAINT DE UNICIDADE POR TENANT
--    Somente aplica quando portal_email não é nulo
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.affiliates'::regclass
      AND conname  = 'affiliates_portal_email_tenant_unique'
  ) THEN
    -- Unique parcial: ignora linhas onde portal_email é NULL
    CREATE UNIQUE INDEX affiliates_portal_email_tenant_unique
      ON public.affiliates (tenant_id, portal_email)
      WHERE portal_email IS NOT NULL;
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Índice unique portal_email já existente ou ignorado.';
END $$;

-- 3. ÍNDICE DE PERFORMANCE PARA LOGIN
CREATE INDEX IF NOT EXISTS idx_affiliates_portal_email
  ON public.affiliates (portal_email)
  WHERE portal_email IS NOT NULL;
