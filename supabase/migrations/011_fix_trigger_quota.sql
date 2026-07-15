-- ============================================================
-- MIGRATION 011 — Corrige Trigger de Cotas
--
-- O trigger anterior estava bloqueando a conversão de um
-- ticket de 100% para 50% porque a query não excluía o
-- próprio registro que estava sendo atualizado.
-- ============================================================

CREATE OR REPLACE FUNCTION public.check_quota_50_limit()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  cnt integer;
BEGIN
  IF NEW.quota = 50 THEN
    -- Conta quantas cotas de 50% JÁ EXISTEM para esse número,
    -- ignorando o próprio registro atual (NEW.id).
    SELECT COUNT(*) INTO cnt
      FROM public.tickets
     WHERE raffle_id = NEW.raffle_id
       AND number    = NEW.number
       AND quota     = 50
       AND id       <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid);

    IF cnt >= 2 THEN
      RAISE EXCEPTION 'Número % já possui 2 cotas de 50%% vendidas.', NEW.number;
    END IF;

    -- Verifica se já existe uma cota de 100% inteira
    -- ignorando o próprio registro atual (pois ele pode estar sendo
    -- convertido de 100% para 50% justamente agora).
    IF EXISTS (
      SELECT 1 FROM public.tickets
       WHERE raffle_id = NEW.raffle_id
         AND number    = NEW.number
         AND quota     = 100
         AND id       <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
    ) THEN
      RAISE EXCEPTION 'Número % já possui cota de 100%%.', NEW.number;
    END IF;
  END IF;

  IF NEW.quota = 100 THEN
    -- Se for 100%, verifica se há qualquer cota de 50%
    -- (excluindo a si mesmo, caso um milagre ocorra de 50% voltar pra 100%)
    IF EXISTS (
      SELECT 1 FROM public.tickets
       WHERE raffle_id = NEW.raffle_id
         AND number    = NEW.number
         AND quota     = 50
         AND id       <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
    ) THEN
      RAISE EXCEPTION 'Número % já possui cotas de 50%% registradas.', NEW.number;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
