-- ============================================================
-- MIGRATION 003 — Foto da Rifa + Notas do Cliente (CRM)
-- Execute no SQL Editor do Supabase após 002_crm_draw.sql
-- ============================================================

-- ── Coluna image_url na tabela raffles ──────────────────────
-- Armazena a URL pública da imagem no Supabase Storage
alter table public.raffles
  add column if not exists image_url text default null;

-- ── Coluna notes na tabela customers ────────────────────────
-- Campo livre para o operador anotar observações sobre o cliente
alter table public.customers
  add column if not exists notes text default null;

-- ============================================================
-- STORAGE BUCKET: raffle-images
-- (Execute também via Dashboard ou SQL abaixo)
-- ============================================================
-- Cria o bucket público 'raffle-images' se não existir
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'raffle-images',
  'raffle-images',
  true,
  5242880,            -- 5 MB por arquivo
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

-- ── Policies do bucket ──────────────────────────────────────
-- Leitura pública (qualquer pessoa pode ver as imagens das rifas)
create policy "raffle_images_public_read"
  on storage.objects for select
  using (bucket_id = 'raffle-images');

-- Upload apenas por admin autenticado
create policy "raffle_images_admin_upload"
  on storage.objects for insert
  with check (
    bucket_id = 'raffle-images'
    and auth.role() = 'authenticated'
  );

-- Update apenas por admin autenticado
create policy "raffle_images_admin_update"
  on storage.objects for update
  using (
    bucket_id = 'raffle-images'
    and auth.role() = 'authenticated'
  );

-- Delete apenas por admin autenticado
create policy "raffle_images_admin_delete"
  on storage.objects for delete
  using (
    bucket_id = 'raffle-images'
    and auth.role() = 'authenticated'
  );

-- ============================================================
-- FIM DA MIGRATION 003
-- ============================================================
