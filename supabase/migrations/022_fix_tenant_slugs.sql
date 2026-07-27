-- ============================================================
-- MIGRATION 022: Restauração e Padronização dos Slugs de Tenant
-- Descrição: 
--   1. Restaura o slug amigável 'nilda' para o tenant Nilda Rifas.
--   2. Atualiza a função handle_new_tenant_user para gerar slugs amigáveis.
--   3. Corrige quaisquer tenants com slug no formato tenant-XXXX.
-- ============================================================

-- 1. RESTAURAR SLUG AMIGÁVEL DA NILDA RIFAS
UPDATE public.tenants
SET slug = 'nilda', company_name = 'Nilda Rifas'
WHERE id = '2adb008a-3856-4f3c-9caf-98c24b4c3ca5' 
   OR user_id = '2adb008a-3856-4f3c-9caf-98c24b4c3ca5' 
   OR owner_email LIKE '%nilda%'
   OR slug LIKE '%2adb008a%';

-- 2. RESTAURAR SLUGS DE OUTROS TENANTS A PARTIR DO METADATA OU EMAIL DO USUÁRIO AUTH
UPDATE public.tenants t
SET slug = regexp_replace(
  trim(both '-' from regexp_replace(
    lower(COALESCE(
      u.raw_user_meta_data->>'slug',
      COALESCE(u.raw_user_meta_data->>'company_name', split_part(u.email, '@', 1))
    )),
    '[^a-z0-9-]', '-', 'g'
  )),
  '-+', '-', 'g'
)
FROM auth.users u
WHERE (u.id = t.id OR u.id = t.user_id)
  AND (t.slug LIKE 'tenant-%' OR t.slug IS NULL OR t.slug = '');

-- 3. ATUALIZAR TRIGGER HANDLE_NEW_TENANT_USER COM GERAÇÃO DE SLUG AMIGÁVEL
CREATE OR REPLACE FUNCTION public.handle_new_tenant_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_slug text;
BEGIN
  v_slug := COALESCE(
    NEW.raw_user_meta_data->>'slug',
    lower(regexp_replace(COALESCE(NEW.raw_user_meta_data->>'company_name', split_part(NEW.email, '@', 1)), '[^a-z0-9-]', '-', 'g'))
  );

  v_slug := regexp_replace(v_slug, '-+', '-', 'g');
  v_slug := trim(both '-' from v_slug);

  IF v_slug IS NULL OR v_slug = '' THEN
    v_slug := 'loja-' || substr(NEW.id::text, 1, 8);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.tenants WHERE id = NEW.id OR user_id = NEW.id) THEN
    INSERT INTO public.tenants (id, user_id, slug, company_name, owner_email, status)
    VALUES (
      NEW.id,
      NEW.id,
      v_slug,
      COALESCE(NEW.raw_user_meta_data->>'company_name', NEW.email, 'Cliente SaaS'),
      COALESCE(NEW.email, 'admin@email.com'),
      'active'
    )
    ON CONFLICT (id) DO UPDATE SET
      slug = EXCLUDED.slug,
      company_name = EXCLUDED.company_name;
  END IF;

  RETURN NEW;
END;
$$;
