-- ============================================================
-- MIGRATION 019: RLS para Clientes + Auto-Sincronização de Tenants
-- Descrição: 
--   1. Permissões de RLS para a tabela public.customers
--   2. Remoção de restrições FK/Unique conflitantes em public.tenants
--   3. Garantia de RLS permissivo em public.tenants
--   4. Correção do ID do tenant 'nilda' (2adb008a-3856-4f3c-9caf-98c24b4c3ca5)
--   5. Trigger seguro em auth.users para sincronizar ID de novos tenants
-- ============================================================

-- 1. CORREÇÃO DE RLS DA TABELA public.customers
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "customers_public_insert" ON public.customers;
DROP POLICY IF EXISTS "customers_public_read"   ON public.customers;
DROP POLICY IF EXISTS "customers_public_update" ON public.customers;
DROP POLICY IF EXISTS "customers_admin_delete"  ON public.customers;
DROP POLICY IF EXISTS "customers_public_delete" ON public.customers;

CREATE POLICY "customers_public_insert" ON public.customers FOR INSERT WITH CHECK (true);
CREATE POLICY "customers_public_read"   ON public.customers FOR SELECT USING (true);
CREATE POLICY "customers_public_update" ON public.customers FOR UPDATE USING (true);
CREATE POLICY "customers_public_delete" ON public.customers FOR DELETE USING (true);

-- Garante que a coluna tenant_id existe em public.customers
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_customers_tenant_id ON public.customers(tenant_id);


-- 2. REMOÇÃO DE RESTRIÇÕES OBSOLETAS/CONFLITANTES EM public.tenants
ALTER TABLE public.tenants DROP CONSTRAINT IF EXISTS tenants_user_id_fkey;
ALTER TABLE public.tenants DROP CONSTRAINT IF EXISTS tenants_user_id_key;
ALTER TABLE public.tenants ALTER COLUMN user_id DROP NOT NULL;

-- Garantia de RLS permissivo em public.tenants
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tenants_select" ON public.tenants;
DROP POLICY IF EXISTS "tenants_insert" ON public.tenants;
DROP POLICY IF EXISTS "tenants_update" ON public.tenants;
DROP POLICY IF EXISTS "tenants_delete" ON public.tenants;

CREATE POLICY "tenants_select" ON public.tenants FOR SELECT USING (true);
CREATE POLICY "tenants_insert" ON public.tenants FOR INSERT WITH CHECK (true);
CREATE POLICY "tenants_update" ON public.tenants FOR UPDATE USING (true);
CREATE POLICY "tenants_delete" ON public.tenants FOR DELETE USING (true);


-- 3. INSERIR / RESOLVER TENANT 'nilda' E QUAISQUER OUTROS USERS AUTENTICADOS
INSERT INTO public.tenants (id, user_id, slug, company_name, owner_email, status)
VALUES (
  '2adb008a-3856-4f3c-9caf-98c24b4c3ca5',
  '2adb008a-3856-4f3c-9caf-98c24b4c3ca5',
  'nilda',
  'Nilda Rifas',
  'nilda@email.com',
  'active'
)
ON CONFLICT (id) DO UPDATE SET 
  user_id = EXCLUDED.user_id,
  slug = EXCLUDED.slug;

-- Sincronizar usuários do Auth que ainda não possuem registro de tenant (evita qualquer conflito)
INSERT INTO public.tenants (id, user_id, slug, company_name, owner_email, status)
SELECT 
  u.id, 
  u.id, 
  'tenant-' || substr(u.id::text, 1, 12),
  COALESCE(u.raw_user_meta_data->>'company_name', u.email, 'Cliente SaaS'),
  COALESCE(u.email, 'admin@email.com'),
  'active'
FROM auth.users u
LEFT JOIN public.tenants t ON (t.id = u.id OR t.user_id = u.id)
WHERE t.id IS NULL
ON CONFLICT DO NOTHING;


-- 4. TRIGGER SEGURO PARA AUTO-SINCRONIZAR NOVOS TENANTS CRIADOS NO AUTH
CREATE OR REPLACE FUNCTION public.handle_new_tenant_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.tenants WHERE id = NEW.id OR user_id = NEW.id) THEN
    INSERT INTO public.tenants (id, user_id, slug, company_name, owner_email, status)
    VALUES (
      NEW.id,
      NEW.id,
      'tenant-' || substr(NEW.id::text, 1, 12),
      COALESCE(NEW.raw_user_meta_data->>'company_name', NEW.email, 'Cliente SaaS'),
      COALESCE(NEW.email, 'admin@email.com'),
      'active'
    )
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_on_auth_user_created ON auth.users;

CREATE TRIGGER trg_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_tenant_user();
