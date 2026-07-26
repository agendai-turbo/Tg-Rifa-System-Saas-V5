-- Migration 016: Criar tabela page_views para rastreamento de acessos (views)
CREATE TABLE IF NOT EXISTS public.page_views (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_type   text NOT NULL CHECK (page_type IN ('home', 'tenant_store', 'raffle')),
  tenant_id   uuid REFERENCES public.tenants(id) ON DELETE CASCADE,
  raffle_id   uuid REFERENCES public.raffles(id) ON DELETE CASCADE,
  slug        text,
  referrer    text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Habilitar RLS sem bloqueios de inserção para permitir rastreamento de acessos anônimos
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anyone_can_insert_page_views" ON public.page_views;
CREATE POLICY "anyone_can_insert_page_views" ON public.page_views FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "anyone_can_select_page_views" ON public.page_views;
CREATE POLICY "anyone_can_select_page_views" ON public.page_views FOR SELECT USING (true);

-- Índices de alta performance para agregações rápidas
CREATE INDEX IF NOT EXISTS idx_page_views_page_type  ON public.page_views(page_type);
CREATE INDEX IF NOT EXISTS idx_page_views_tenant_id  ON public.page_views(tenant_id);
CREATE INDEX IF NOT EXISTS idx_page_views_raffle_id  ON public.page_views(raffle_id);
CREATE INDEX IF NOT EXISTS idx_page_views_created_at ON public.page_views(created_at);
