-- ============================================================
-- MIGRATION: 012_saas_plans_and_financials.sql
-- Descrição: Tabela de Planos, Histórico Financeiro SaaS e atualização dos Tenants
-- ============================================================

-- 1. TABELA: plans
CREATE TABLE IF NOT EXISTS public.plans (
  id            uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text          NOT NULL,
  price         numeric(10,2) NOT NULL DEFAULT 0.00,
  duration_days integer       NOT NULL DEFAULT 30, -- ex: 15 para FreeTest, 30 para Mensal
  description   text          DEFAULT NULL,
  status        text          NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at    timestamptz   NOT NULL DEFAULT now(),
  updated_at    timestamptz   NOT NULL DEFAULT now()
);

-- RLS para plans
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "plans_select" ON public.plans
  FOR SELECT USING (true);

CREATE POLICY "plans_insert" ON public.plans
  FOR INSERT WITH CHECK (public.is_super_admin() OR auth.role() = 'authenticated');

CREATE POLICY "plans_update" ON public.plans
  FOR UPDATE USING (public.is_super_admin() OR auth.role() = 'authenticated');

CREATE POLICY "plans_delete" ON public.plans
  FOR DELETE USING (public.is_super_admin() OR auth.role() = 'authenticated');


-- 2. ADICIONAR CAMPOS DE PLANO NA TABELA tenants (se existir)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'tenants') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenants' AND column_name = 'plan_id') THEN
      ALTER TABLE public.tenants ADD COLUMN plan_id uuid REFERENCES public.plans(id) ON DELETE SET NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenants' AND column_name = 'plan_started_at') THEN
      ALTER TABLE public.tenants ADD COLUMN plan_started_at timestamptz DEFAULT now();
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenants' AND column_name = 'plan_expires_at') THEN
      ALTER TABLE public.tenants ADD COLUMN plan_expires_at timestamptz DEFAULT NULL;
    END IF;
  END IF;
END $$;


-- 3. TABELA: saas_financial_entries (Entradas Financeiras do SaaS)
CREATE TABLE IF NOT EXISTS public.saas_financial_entries (
  id           uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    uuid          DEFAULT NULL,
  tenant_name  text          NOT NULL,
  plan_id      uuid          REFERENCES public.plans(id) ON DELETE SET NULL,
  plan_name    text          NOT NULL,
  amount       numeric(10,2) NOT NULL DEFAULT 0.00,
  activated_at timestamptz   NOT NULL DEFAULT now(),
  period_start timestamptz   NOT NULL DEFAULT now(),
  period_end   timestamptz   DEFAULT NULL,
  status       text          NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'pending', 'canceled')),
  notes        text          DEFAULT NULL,
  created_at   timestamptz   NOT NULL DEFAULT now()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_saas_fin_tenant_id ON public.saas_financial_entries(tenant_id);
CREATE INDEX IF NOT EXISTS idx_saas_fin_activated_at ON public.saas_financial_entries(activated_at);
CREATE INDEX IF NOT EXISTS idx_saas_fin_status ON public.saas_financial_entries(status);

-- RLS para saas_financial_entries
ALTER TABLE public.saas_financial_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "saas_fin_select" ON public.saas_financial_entries
  FOR SELECT USING (public.is_super_admin() OR auth.role() = 'authenticated');

CREATE POLICY "saas_fin_insert" ON public.saas_financial_entries
  FOR INSERT WITH CHECK (public.is_super_admin() OR auth.role() = 'authenticated');

CREATE POLICY "saas_fin_update" ON public.saas_financial_entries
  FOR UPDATE USING (public.is_super_admin() OR auth.role() = 'authenticated');

CREATE POLICY "saas_fin_delete" ON public.saas_financial_entries
  FOR DELETE USING (public.is_super_admin() OR auth.role() = 'authenticated');


-- 4. PLANOS PADRÃO INICIAIS
INSERT INTO public.plans (name, price, duration_days, description, status)
VALUES
  ('FreeTest', 0.00, 15, '15 Dias Grátis para novos clientes', 'active'),
  ('Starter Mensal', 97.00, 30, 'Plano Inicial para até 5 rifas ativas', 'active'),
  ('Pro Mensal', 197.00, 30, 'Plano Profissional ilimitado', 'active'),
  ('Anual VIP', 1490.00, 365, 'Plano Anual com desconto de 35%', 'active')
ON CONFLICT DO NOTHING;
