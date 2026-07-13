-- ============================================================
-- MIGRATION 008 — Status da Rifa (ativa / encerrada)
--
-- Adiciona:
--   status    TEXT  'active' | 'closed'  (default 'active')
--   closed_at TIMESTAMPTZ  data/hora do encerramento manual
--
-- Idempotente — pode ser executada múltiplas vezes.
-- ============================================================

ALTER TABLE public.raffles
  ADD COLUMN IF NOT EXISTS status    TEXT        NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'closed')),
  ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ DEFAULT NULL;

-- Rifas que já possuem número sorteado ficam 'closed' automaticamente
-- (retrocompatibilidade com o critério antigo de "encerrada")
UPDATE public.raffles r
SET status = 'closed',
    closed_at = COALESCE(
      (SELECT MIN(dn.drawn_at)
       FROM public.raffle_draw_numbers dn
       WHERE dn.raffle_id = r.id),
      now()
    )
WHERE status = 'active'
  AND EXISTS (
    SELECT 1 FROM public.raffle_draw_numbers dn
    WHERE dn.raffle_id = r.id
  );

CREATE INDEX IF NOT EXISTS raffles_status_idx ON public.raffles(status);

-- ============================================================
-- FIM DA MIGRATION 008
-- ============================================================
