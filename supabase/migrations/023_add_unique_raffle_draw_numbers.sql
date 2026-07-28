-- ============================================================
-- MIGRATION 023 — Add UNIQUE constraint & RLS policies to raffle_draw_numbers
-- Execute no SQL Editor do Supabase
-- ============================================================

-- 1. Remove duplicatas existentes (se houver) mantendo o registro mais recente (maior drawn_at)
DELETE FROM public.raffle_draw_numbers a USING public.raffle_draw_numbers b
WHERE a.raffle_id = b.raffle_id 
  AND a.number = b.number
  AND (a.drawn_at < b.drawn_at OR (a.drawn_at = b.drawn_at AND a.id < b.id));

-- 2. Adiciona a constraint UNIQUE explicitamente se não existir
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'raffle_draw_numbers_raffle_id_number_key'
  ) THEN
    ALTER TABLE public.raffle_draw_numbers
      ADD CONSTRAINT raffle_draw_numbers_raffle_id_number_key UNIQUE (raffle_id, number);
  END IF;
END $$;

-- 3. Atualiza políticas RLS para permitir inserção/deleção públicas
ALTER TABLE public.raffle_draw_numbers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "draw_public_read"  ON public.raffle_draw_numbers;
DROP POLICY IF EXISTS "draw_admin_insert" ON public.raffle_draw_numbers;
DROP POLICY IF EXISTS "draw_admin_delete" ON public.raffle_draw_numbers;

CREATE POLICY "draw_public_read"  ON public.raffle_draw_numbers FOR SELECT USING (true);
CREATE POLICY "draw_admin_insert" ON public.raffle_draw_numbers FOR INSERT WITH CHECK (true);
CREATE POLICY "draw_admin_delete" ON public.raffle_draw_numbers FOR DELETE USING (true);
