-- ============================================================
-- CRIAR USUÁRIO ADMIN via função nativa do Supabase
-- Execute no SQL Editor do seu projeto Supabase
-- ============================================================

select auth.sign_up(
  '{"email": "turbo.agendai@gmail.com", "password": "senha2026"}'::jsonb
);
