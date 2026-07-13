-- ============================================================
-- MIGRATION 007 — Controle Financeiro
--
-- Adiciona campo prize_value (valor monetário do prêmio) em
-- raffles para calcular lucro/perda por ação.
--
-- É idempotente — pode ser executada múltiplas vezes.
-- ============================================================

-- Valor monetário do prêmio (custo do prêmio para deduzir da arrecadação)
ALTER TABLE public.raffles
  ADD COLUMN IF NOT EXISTS prize_value NUMERIC(10,2) DEFAULT NULL;

-- Índice para consultas financeiras por período (orders.created_at)
CREATE INDEX IF NOT EXISTS orders_created_at_idx ON public.orders(created_at);

-- ============================================================
-- FIM DA MIGRATION 007
-- ============================================================
