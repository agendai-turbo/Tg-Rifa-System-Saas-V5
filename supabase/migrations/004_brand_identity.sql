-- ============================================================
-- MIGRATION 004 — Identidade Visual (Logo + Nome da Empresa)
-- Execute no SQL Editor do Supabase após 003_raffle_image_...sql
-- ============================================================

-- ── Novos valores padrão na tabela settings ─────────────────
INSERT INTO public.settings (key, value)
VALUES
  ('company_name', 'Rifa Online'),
  ('logo_url',     '')
ON CONFLICT (key) DO NOTHING;

-- ============================================================
-- STORAGE BUCKET: brand-assets
-- Armazena a logo da empresa em PNG
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'brand-assets',
  'brand-assets',
  true,
  2097152,           -- 2 MB por arquivo (logo não precisa de mais)
  array['image/png'] -- apenas PNG conforme requisito
)
ON CONFLICT (id) DO NOTHING;

-- ── Policies do bucket brand-assets ─────────────────────────

-- Leitura pública (logo visível em todas as páginas)
CREATE POLICY "brand_assets_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'brand-assets');

-- Upload apenas por admin autenticado
CREATE POLICY "brand_assets_admin_upload"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'brand-assets'
    AND auth.role() = 'authenticated'
  );

-- Update apenas por admin autenticado
CREATE POLICY "brand_assets_admin_update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'brand-assets'
    AND auth.role() = 'authenticated'
  );

-- Delete apenas por admin autenticado
CREATE POLICY "brand_assets_admin_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'brand-assets'
    AND auth.role() = 'authenticated'
  );

-- ============================================================
-- FIM DA MIGRATION 004
-- ============================================================
