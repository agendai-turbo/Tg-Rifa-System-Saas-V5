-- ============================================================
-- MIGRATION 011 — Tipo de Pagamento nos Pedidos
--
-- Adiciona campo payment_method em orders para registrar
-- como o cliente pagou: 'pix' | 'dinheiro' | 'a_prazo'
--
-- Regras de negócio:
--   - 'a_prazo' → payment_pending = true (não entra no financeiro)
--   - 'pix' / 'dinheiro' → payment_pending = false (entra no financeiro)
--
-- Idempotente — pode ser executada múltiplas vezes.
-- ============================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT NULL
    CHECK (payment_method IN ('pix', 'dinheiro', 'a_prazo'));

-- Índice para relatórios por método de pagamento
CREATE INDEX IF NOT EXISTS orders_payment_method_idx
  ON public.orders(payment_method);

-- ============================================================
-- FIM DA MIGRATION 011
-- ============================================================
