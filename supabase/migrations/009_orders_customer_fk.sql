-- ============================================================
-- MIGRATION 009 — Vincula orders ↔ customers via FK
--
-- Problema: a tabela orders armazena customer_whatsapp como
-- texto livre, sem FK para customers. O PostgREST não consegue
-- fazer join automático sem foreign key declarada.
--
-- Solução:
--   1. Adiciona coluna customer_id (uuid, nullable) em orders
--   2. Popula retroativamente via customer_whatsapp
--   3. Cria trigger para preencher automaticamente nos novos pedidos
--   4. Adiciona FK orders.customer_id → customers.id
--
-- Idempotente — pode ser executada múltiplas vezes.
-- ============================================================

-- ── 1. Adiciona customer_id em orders ───────────────────────
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS customer_id UUID DEFAULT NULL
    REFERENCES public.customers(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS orders_customer_id_idx ON public.orders(customer_id);

-- ── 2. Popula retroativamente ─────────────────────────────
-- Para cada pedido, busca o customer pelo whatsapp normalizado
UPDATE public.orders o
SET customer_id = c.id
FROM public.customers c
WHERE regexp_replace(o.customer_whatsapp, '\D', '', 'g') = c.whatsapp
  AND o.customer_id IS NULL;

-- ── 3. Trigger: preenche customer_id automaticamente ──────
CREATE OR REPLACE FUNCTION public.orders_set_customer_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Tenta encontrar o customer pelo whatsapp normalizado
  SELECT id INTO NEW.customer_id
  FROM public.customers
  WHERE whatsapp = regexp_replace(NEW.customer_whatsapp, '\D', '', 'g')
  LIMIT 1;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_set_customer_id ON public.orders;

CREATE TRIGGER trg_orders_set_customer_id
  BEFORE INSERT OR UPDATE OF customer_whatsapp
  ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.orders_set_customer_id();

-- ── 4. RLS: permite que o trigger atualize customer_id ────
-- (o trigger usa SECURITY DEFINER, então não precisa de policy extra)

-- ============================================================
-- FIM DA MIGRATION 009
-- ============================================================
