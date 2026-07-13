-- ============================================================
-- MIGRATION 007 — Nomeia a constraint unique de customers.whatsapp
--
-- O onConflict do Supabase PostgREST funciona melhor com
-- constraints nomeadas. Esta migration garante que a constraint
-- existe com nome explícito para o upsert automático do CRM.
-- ============================================================

-- Remove a constraint anônima (se existir) e recria com nome
DO $$
BEGIN
  -- Adiciona constraint nomeada apenas se ainda não existir
  IF NOT EXISTS (
    SELECT 1
    FROM   pg_constraint
    WHERE  conrelid = 'public.customers'::regclass
    AND    conname  = 'customers_whatsapp_unique'
  ) THEN
    ALTER TABLE public.customers
      ADD CONSTRAINT customers_whatsapp_unique UNIQUE (whatsapp);
  END IF;
END
$$;
