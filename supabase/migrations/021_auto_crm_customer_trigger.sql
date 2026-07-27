-- ============================================================
-- MIGRATION 021: Limpeza de Dados do CRM + Auto Trigger (100% Blindada)
-- Descrição: 
--   1. Desativa a FK em public.customers para sanitizar registros legados.
--   2. Converte tenant_ids salvos como user_id em public.customers para o id oficial de public.tenants.
--   3. Re-aplica a FK de public.customers apontando para public.tenants(id).
--   4. Trigger de auto-cadastro no CRM via pedidos com resolução inteligente.
--   5. População retroativa sem falha de chave estrangeira.
-- ============================================================

-- 1. DESATIVAR FK DE CUSTOMERS SE EXISTIR PARA REALIZAR A LIMPEZA DE DADOS
ALTER TABLE public.customers DROP CONSTRAINT IF EXISTS customers_tenant_id_fkey;

-- 2. SINCRONIZAR NOVOS USUÁRIOS DO AUTH EM PUBLIC.TENANTS
INSERT INTO public.tenants (id, user_id, slug, company_name, owner_email, status)
SELECT 
  u.id, 
  u.id, 
  'tenant-' || substr(u.id::text, 1, 12),
  COALESCE(u.raw_user_meta_data->>'company_name', u.email, 'Cliente SaaS'),
  COALESCE(u.email, 'admin@email.com'),
  'active'
FROM auth.users u
LEFT JOIN public.tenants t ON (t.id = u.id OR t.user_id = u.id)
WHERE t.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- 3. CORRIGIR REGISTROS EXISTENTES EM CUSTOMERS (CONVERTE user_id PARA t.id OFICIAL DE TENANTS)
UPDATE public.customers c
SET tenant_id = t.id
FROM public.tenants t
WHERE c.tenant_id = t.user_id AND c.tenant_id != t.id;

-- Limpa tenant_id órfãos que não existam em public.tenants
UPDATE public.customers c
SET tenant_id = NULL
WHERE c.tenant_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = c.tenant_id);

-- 4. ADICIONAR A RESTRIÇÃO DE FK EM CUSTOMERS APONTANDO PARA public.tenants(id)
ALTER TABLE public.customers
  ADD CONSTRAINT customers_tenant_id_fkey
  FOREIGN KEY (tenant_id)
  REFERENCES public.tenants(id)
  ON DELETE CASCADE;

-- 5. FUNÇÃO DO TRIGGER DE AUTO-CADASTRO NO CRM (RESOLUÇÃO INTELIGENTE)
CREATE OR REPLACE FUNCTION public.auto_upsert_customer_from_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_raw_tenant_id uuid;
  v_resolved_tenant_id uuid;
  v_normalized_wpp text;
BEGIN
  v_normalized_wpp := regexp_replace(COALESCE(NEW.customer_whatsapp, ''), '\D', '', 'g');

  IF v_normalized_wpp IS NULL OR v_normalized_wpp = '' THEN
    RETURN NEW;
  END IF;

  v_raw_tenant_id := NEW.tenant_id;
  IF v_raw_tenant_id IS NULL AND NEW.raffle_id IS NOT NULL THEN
    SELECT tenant_id INTO v_raw_tenant_id
    FROM public.raffles
    WHERE id = NEW.raffle_id;
  END IF;

  IF v_raw_tenant_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Resolve a chave primária oficial t.id em public.tenants (buscando por id ou por user_id)
  SELECT id INTO v_resolved_tenant_id
  FROM public.tenants
  WHERE id = v_raw_tenant_id OR user_id = v_raw_tenant_id
  LIMIT 1;

  IF v_resolved_tenant_id IS NULL THEN
    INSERT INTO public.tenants (id, user_id, slug, company_name, owner_email, status)
    SELECT 
      u.id, u.id, 'tenant-' || substr(u.id::text, 1, 12), 'Cliente SaaS', COALESCE(u.email, 'admin@email.com'), 'active'
    FROM auth.users u
    WHERE u.id = v_raw_tenant_id
    ON CONFLICT (id) DO NOTHING;

    SELECT id INTO v_resolved_tenant_id
    FROM public.tenants
    WHERE id = v_raw_tenant_id OR user_id = v_raw_tenant_id
    LIMIT 1;
  END IF;

  IF v_resolved_tenant_id IS NOT NULL THEN
    INSERT INTO public.customers (name, whatsapp, tenant_id, created_at, updated_at)
    VALUES (
      TRIM(COALESCE(NEW.customer_name, 'Cliente')),
      v_normalized_wpp,
      v_resolved_tenant_id,
      now(),
      now()
    )
    ON CONFLICT (tenant_id, whatsapp) DO UPDATE
      SET name = EXCLUDED.name,
          updated_at = now();
  END IF;

  RETURN NEW;
END;
$$;

-- 6. CRIAÇÃO DO TRIGGER EM public.orders
DROP TRIGGER IF EXISTS trg_auto_upsert_customer_from_order ON public.orders;

CREATE TRIGGER trg_auto_upsert_customer_from_order
  AFTER INSERT OR UPDATE OF customer_name, customer_whatsapp
  ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_upsert_customer_from_order();

-- 7. POPULAÇÃO RETROATIVA SEGURA
INSERT INTO public.customers (name, whatsapp, tenant_id, created_at, updated_at)
SELECT DISTINCT ON (t.id, regexp_replace(o.customer_whatsapp, '\D', '', 'g'))
  TRIM(COALESCE(o.customer_name, 'Cliente')),
  regexp_replace(o.customer_whatsapp, '\D', '', 'g'),
  t.id,
  o.created_at,
  o.created_at
FROM public.orders o
LEFT JOIN public.raffles r ON r.id = o.raffle_id
INNER JOIN public.tenants t ON (t.id = COALESCE(o.tenant_id, r.tenant_id) OR t.user_id = COALESCE(o.tenant_id, r.tenant_id))
WHERE regexp_replace(COALESCE(o.customer_whatsapp, ''), '\D', '', 'g') != ''
ON CONFLICT (tenant_id, whatsapp) DO UPDATE SET updated_at = EXCLUDED.updated_at;
