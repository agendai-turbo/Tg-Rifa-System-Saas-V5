-- ============================================================
-- Migration 008: Suporte a cotas de bilhetes (50% / 100%)
--
-- Um número pode ter dois "donos" quando vendido em cotas de 50%.
-- Solução: a coluna `quota` na tabela tickets indica qual fração
-- esse registro representa (50 ou 100). Dois registros com o
-- mesmo `number` e quota = 50 = bilhete completo preenchido.
--
-- Na tabela orders, armazenamos o total_amount já calculado
-- com as cotas aplicadas (sem alteração estrutural necessária).
-- ============================================================

-- 1. Adiciona a coluna quota nos tickets (padrão 100 para
--    todos os registros já existentes, sem quebrar nada)
ALTER TABLE public.tickets
  ADD COLUMN IF NOT EXISTS quota integer NOT NULL DEFAULT 100
    CHECK (quota IN (50, 100));

-- 2. A unicidade (raffle_id, number) precisa agora permitir
--    até 2 linhas com quota = 50 para o mesmo número.
--    Removemos a constraint única atual e criamos uma parcial.

-- Remove constraint única existente (se existir com esse nome)
ALTER TABLE public.tickets
  DROP CONSTRAINT IF EXISTS tickets_raffle_id_number_key;

-- Constraint: não pode existir um registro quota=100 duplicado
CREATE UNIQUE INDEX IF NOT EXISTS tickets_unique_100
  ON public.tickets (raffle_id, number)
  WHERE quota = 100;

-- Constraint: não pode existir mais de 2 registros quota=50
-- (aplicada via trigger abaixo)

-- 3. Trigger que impede um terceiro registro quota=50
--    para o mesmo (raffle_id, number)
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
       AND id       <> NEW.id;

    IF cnt >= 2 THEN
      RAISE EXCEPTION 'Número % já possui 2 cotas de 50%% vendidas.', NEW.number;
    END IF;

    -- Também impede inserir quota=50 se já existe quota=100 para o mesmo número
    IF EXISTS (
      SELECT 1 FROM public.tickets
       WHERE raffle_id = NEW.raffle_id
         AND number    = NEW.number
         AND quota     = 100
    ) THEN
      RAISE EXCEPTION 'Número % já possui cota de 100%%.', NEW.number;
    END IF;
  END IF;

  -- Impede inserir quota=100 se já existem registros quota=50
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

-- 4. Índice de apoio para as queries de disponibilidade por número
CREATE INDEX IF NOT EXISTS tickets_raffle_number_quota_idx
  ON public.tickets (raffle_id, number, quota);
