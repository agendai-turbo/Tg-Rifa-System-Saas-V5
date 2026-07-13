-- ============================================================
-- MIGRATION 005 — Corrige coluna image_url ausente em raffles
--
-- Problema: schema.sql base não inclui image_url.
-- Se o banco foi recriado sem rodar a migration 003, a coluna
-- nunca existe e o Supabase retorna erro 400 no select/insert.
--
-- Esta migration é idempotente — pode ser executada múltiplas
-- vezes sem efeito colateral (usa IF NOT EXISTS).
-- ============================================================

-- ── 1. Coluna image_url na tabela raffles ───────────────────
ALTER TABLE public.raffles
  ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT NULL;

-- ── 2. Coluna notes na tabela customers (migration 003) ─────
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS notes TEXT DEFAULT NULL;

-- ── 3. Bucket raffle-images ─────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'raffle-images',
  'raffle-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Policies do bucket (recria apenas se não existirem)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename  = 'objects'
      AND policyname = 'raffle_images_public_read'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "raffle_images_public_read"
        ON storage.objects FOR SELECT
        USING (bucket_id = 'raffle-images')
    $policy$;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename  = 'objects'
      AND policyname = 'raffle_images_admin_upload'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "raffle_images_admin_upload"
        ON storage.objects FOR INSERT
        WITH CHECK (
          bucket_id = 'raffle-images'
          AND auth.role() = 'authenticated'
        )
    $policy$;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename  = 'objects'
      AND policyname = 'raffle_images_admin_update'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "raffle_images_admin_update"
        ON storage.objects FOR UPDATE
        USING (
          bucket_id = 'raffle-images'
          AND auth.role() = 'authenticated'
        )
    $policy$;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename  = 'objects'
      AND policyname = 'raffle_images_admin_delete'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "raffle_images_admin_delete"
        ON storage.objects FOR DELETE
        USING (
          bucket_id = 'raffle-images'
          AND auth.role() = 'authenticated'
        )
    $policy$;
  END IF;
END
$$;

-- ============================================================
-- FIM DA MIGRATION 005
-- ============================================================
