-- ============================================================
-- MIGRATION 006 — Slug amigável para rifas
--
-- Adiciona coluna `slug` em raffles para URLs no formato:
--   /rifa/DD-MM-AAAA-nome-da-acao
--
-- É idempotente — pode ser executada múltiplas vezes.
-- ============================================================

-- ── 1. Adiciona a coluna slug ────────────────────────────────
ALTER TABLE public.raffles
  ADD COLUMN IF NOT EXISTS slug TEXT DEFAULT NULL;

-- ── 2. Popula slugs para rifas existentes (usa id como fallback) ──
-- Rifas já criadas ficam com o próprio id como slug para não
-- quebrar links existentes.
UPDATE public.raffles
SET slug = id::text
WHERE slug IS NULL;

-- ── 3. Garante unicidade e índice para busca rápida ──────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'raffles_slug_unique'
      AND conrelid = 'public.raffles'::regclass
  ) THEN
    ALTER TABLE public.raffles
      ADD CONSTRAINT raffles_slug_unique UNIQUE (slug);
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS raffles_slug_idx ON public.raffles(slug);

-- ============================================================
-- FIM DA MIGRATION 006
-- ============================================================
