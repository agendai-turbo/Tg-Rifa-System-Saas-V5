-- ============================================================
-- MIGRATION: 014_create_tenants_table.sql
-- Descrição: Ajuste oficial da tabela public.tenants e RLS
-- ============================================================

-- Remover restrição NOT NULL de user_id
ALTER TABLE public.tenants ALTER COLUMN user_id DROP NOT NULL;

-- Habilitar Row Level Security
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS
DROP POLICY IF EXISTS "tenants_select" ON public.tenants;
DROP POLICY IF EXISTS "tenants_insert" ON public.tenants;
DROP POLICY IF EXISTS "tenants_update" ON public.tenants;
DROP POLICY IF EXISTS "tenants_delete" ON public.tenants;

CREATE POLICY "tenants_select" ON public.tenants FOR SELECT USING (true);
CREATE POLICY "tenants_insert" ON public.tenants FOR INSERT WITH CHECK (true);
CREATE POLICY "tenants_update" ON public.tenants FOR UPDATE USING (true);
CREATE POLICY "tenants_delete" ON public.tenants FOR DELETE USING (true);

-- Inserir/atualizar tenants padrão com user_id como NULL
INSERT INTO public.tenants (id, user_id, slug, company_name, owner_email, status)
VALUES
  ('11111111-1111-4111-8111-111111111111', NULL, 'tg-rifa', 'TG Rifa Sistem', 'contato@tgrifa.com', 'active'),
  ('22222222-2222-4222-8222-222222222222', NULL, 'rifa-premiada-sp', 'Rifa Premiada SP', 'contato@rifapremiadasp.com', 'active'),
  ('33333333-3333-4333-8333-333333333333', NULL, 'sorte-top', 'Sorte Top Brasil', 'admin@sortetop.com', 'active')
ON CONFLICT (slug) DO UPDATE 
  SET company_name = EXCLUDED.company_name;
