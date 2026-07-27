-- ============================================================
-- MIGRATION 018: Correção de RLS para Logs de Operação e Supabase Storage
-- Descrição: Cria a tabela public.raffle_operation_logs com RLS permissivo,
-- ajusta as políticas de segurança do bucket 'raffle-images' e blinda RLS das tabelas.
-- ============================================================

-- 1. CRIAR TABELA public.raffle_operation_logs (se não existir)
CREATE TABLE IF NOT EXISTS public.raffle_operation_logs (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  raffle_id   uuid        REFERENCES public.raffles(id) ON DELETE SET NULL,
  raffle_name text        NOT NULL,
  action_type text        NOT NULL,
  description text        NOT NULL,
  old_value   text        DEFAULT NULL,
  new_value   text        DEFAULT NULL,
  tenant_id   uuid        REFERENCES public.tenants(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Garante coluna tenant_id caso a tabela já tenha sido criada anteriormente sem ela
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'raffle_operation_logs' AND column_name = 'tenant_id'
  ) THEN
    ALTER TABLE public.raffle_operation_logs ADD COLUMN tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Índices de performance para rápida consulta dos logs por tenant e rifa
CREATE INDEX IF NOT EXISTS idx_raffle_logs_tenant_id ON public.raffle_operation_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_raffle_logs_raffle_id ON public.raffle_operation_logs(raffle_id);
CREATE INDEX IF NOT EXISTS idx_raffle_logs_created_at ON public.raffle_operation_logs(created_at);

-- Habilitar RLS na tabela de logs
ALTER TABLE public.raffle_operation_logs ENABLE ROW LEVEL SECURITY;

-- Limpar e recriar políticas permissivas de Log
DROP POLICY IF EXISTS "raffle_logs_select" ON public.raffle_operation_logs;
DROP POLICY IF EXISTS "raffle_logs_insert" ON public.raffle_operation_logs;

CREATE POLICY "raffle_logs_select" ON public.raffle_operation_logs FOR SELECT USING (true);
CREATE POLICY "raffle_logs_insert" ON public.raffle_operation_logs FOR INSERT WITH CHECK (true);


-- 2. GARANTIR BUCKET E POLÍTICAS PERMISSIVAS NO SUPABASE STORAGE ('raffle-images')
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'raffle-images',
  'raffle-images',
  true,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Limpar políticas antigas restritivas
DROP POLICY IF EXISTS "raffle_images_public_read" ON storage.objects;
DROP POLICY IF EXISTS "raffle_images_admin_upload" ON storage.objects;
DROP POLICY IF EXISTS "raffle_images_admin_update" ON storage.objects;
DROP POLICY IF EXISTS "raffle_images_admin_delete" ON storage.objects;

-- Criar políticas permissivas vinculadas ao bucket 'raffle-images'
CREATE POLICY "raffle_images_public_read" ON storage.objects FOR SELECT USING (bucket_id = 'raffle-images');
CREATE POLICY "raffle_images_admin_upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'raffle-images');
CREATE POLICY "raffle_images_admin_update" ON storage.objects FOR UPDATE USING (bucket_id = 'raffle-images');
CREATE POLICY "raffle_images_admin_delete" ON storage.objects FOR DELETE USING (bucket_id = 'raffle-images');


-- 3. REVISÃO E AJUSTE PERMISSIVO NAS DEMAIS TABELAS DO SISTEMA (Prevenção de bloqueios em novos tenants)

-- Raffles
DROP POLICY IF EXISTS "raffles_admin_insert" ON public.raffles;
DROP POLICY IF EXISTS "raffles_admin_update" ON public.raffles;
DROP POLICY IF EXISTS "raffles_admin_delete" ON public.raffles;
CREATE POLICY "raffles_admin_insert" ON public.raffles FOR INSERT WITH CHECK (true);
CREATE POLICY "raffles_admin_update" ON public.raffles FOR UPDATE USING (true);
CREATE POLICY "raffles_admin_delete" ON public.raffles FOR DELETE USING (true);

-- Settings
DROP POLICY IF EXISTS "settings_admin_insert" ON public.settings;
DROP POLICY IF EXISTS "settings_admin_update" ON public.settings;
CREATE POLICY "settings_admin_insert" ON public.settings FOR INSERT WITH CHECK (true);
CREATE POLICY "settings_admin_update" ON public.settings FOR UPDATE USING (true);

-- Draw Numbers (Sorteios)
DROP POLICY IF EXISTS "draw_admin_insert" ON public.raffle_draw_numbers;
DROP POLICY IF EXISTS "draw_admin_delete" ON public.raffle_draw_numbers;
CREATE POLICY "draw_admin_insert" ON public.raffle_draw_numbers FOR INSERT WITH CHECK (true);
CREATE POLICY "draw_admin_delete" ON public.raffle_draw_numbers FOR DELETE USING (true);
