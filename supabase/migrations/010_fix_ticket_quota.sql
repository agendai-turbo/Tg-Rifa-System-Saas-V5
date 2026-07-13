-- ============================================================
-- MIGRATION 010 — Garante coluna quota em tickets
--
-- A migration 008_ticket_quota.sql pode não ter sido executada
-- no banco. Esta migration é totalmente idempotente e garante
-- que toda a estrutura de cotas exista corretamente.
-- ============================================================

-- ── 1. Coluna quota ──────────────────────────────────────────
ALTER TABLE public.tickets
  ADD COLUMN IF NOT EXISTS quota integer NOT NULL DEFAULT 100
    CHECK (quota IN (50, 100));

-- ── 2. Remove constraint única antiga (raffle_id, number) ────
--    Ela impede dois registros quota=50 para o mesmo número
ALTER TABLE public.tickets
  DROP CONSTRAINT IF EXISTS tickets_raffle_id_number_key;

-- ── 3. Unique index parcial: apenas um quota=100 por número ──
CREATE UNIQUE INDEX IF NOT EXISTS tickets_unique_100
  ON public.tickets (raffle_id, number)
  WHERE quota = 100;

-- ── 4. Índice de apoio para queries de disponibilidade ───────
CREATE INDEX IF NOT EXISTS tickets_raffle_number_quota_idx
  ON public.tickets (raffle_id, number, quota);

-- ── 5. Trigger: impede terceiro quota=50 e conflito 50/100 ───
CREATE OR REPLACE FUNCTION public.check_quota_50_limit()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  cnt integer;
BEGIN
  IF NEW.quota = 50 THEN
    SELECT COUNT(*) INTO cnt
      FROM public.tickets
     WHERE raffle_id = NEW.raffle_id
       AND number    = NEW.number
       AND quota     = 50
       AND id       <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid);

    IF cnt >= 2 THEN
      RAISE EXCEPTION 'Número % já possui 2 cotas de 50%% vendidas.', NEW.number;
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.tickets
       WHERE raffle_id = NEW.raffle_id
         AND number    = NEW.number
         AND quota     = 100
    ) THEN
      RAISE EXCEPTION 'Número % já possui cota de 100%%.', NEW.number;
    END IF;
  END IF;

  IF NEW.quota = 100 THEN
    IF EXISTS (
      SELECT 1 FROM public.tickets
       WHERE raffle_id = NEW.raffle_id
         AND number    = NEW.number
         AND quota     = 50
    ) THEN
      RAISE EXCEPTION 'Número % já possui cotas de 50%% registradas.', NEW.number;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_check_quota_50_limit ON public.tickets;
CREATE TRIGGER trg_check_quota_50_limit
  BEFORE INSERT OR UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.check_quota_50_limit();

-- ============================================================
-- FIM DA MIGRATION 010
-- ============================================================
