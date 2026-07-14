-- ============================================================
-- MIGRATION 011 — Venda Fiada (payment_pending)
--
-- Adiciona suporte a "Confirmar Venda Fiada" no Modo Operador.
-- O número fica confirmado (reservado), mas o cliente fica
-- marcado como devedor até efetuar o pagamento.
--
-- Idempotente — pode ser executada múltiplas vezes.
-- ============================================================

-- ── 1. Coluna payment_pending em orders ──────────────────────
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_pending boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS orders_payment_pending_idx
  ON public.orders(payment_pending)
  WHERE payment_pending = true;

-- ── 2. Garante que pedidos antigos não-pagos não sejam
--       marcados como fiado acidentalmente ───────────────────
-- (Nenhuma ação necessária: DEFAULT false já cobre isso)

-- ============================================================
-- FIM DA MIGRATION 011
-- ============================================================
