-- ============================================================
-- TG RIFA SISTEM — Tabela global_settings
-- Execute no SQL Editor do Supabase:
-- https://aruxyplossfoxktzbawr.supabase.co
--
-- Esta tabela armazena as configurações GLOBAIS do SaaS
-- (sem tenant_id), acessíveis publicamente sem autenticação.
-- Exemplos: telefone de contato da Home Page, nome da marca.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.global_settings (
  key        text        PRIMARY KEY,
  value      text        NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Row Level Security
ALTER TABLE public.global_settings ENABLE ROW LEVEL SECURITY;

-- Leitura pública (Home Page lê sem autenticação)
CREATE POLICY "global_settings_select" ON public.global_settings
  FOR SELECT USING (true);

-- Escrita apenas para usuários autenticados (SuperAdmin)
CREATE POLICY "global_settings_insert" ON public.global_settings
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "global_settings_update" ON public.global_settings
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "global_settings_delete" ON public.global_settings
  FOR DELETE USING (auth.role() = 'authenticated');

-- Valores iniciais
INSERT INTO public.global_settings (key, value) VALUES
  ('whatsapp_number',   '5511999999999'),
  ('saas_company_name', 'TG Rifas System')
ON CONFLICT (key) DO NOTHING;
