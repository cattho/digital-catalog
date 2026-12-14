-- ============================================================================
-- CatalogoYa — Endurecimiento de RLS y Storage para el proyecto existente
-- ============================================================================
-- Objetivo:
--   1. Añadir políticas explícitas de lectura pública y gestión por dueño.
--   2. Añadir políticas RESTRICTIVE de escritura para que cualquier política
--      permisiva heredada (por ejemplo `Public Access`) no pueda saltarse el
--      ownership.
--   3. Exigir que las subidas a Storage usen la carpeta del usuario
--      (`<auth.uid()>/...`) y limitar el bucket a 5 MB y JPG/PNG/WebP.
--
-- Importante:
--   - No borra políticas antiguas: las restrictivas se combinan con AND.
--     Después de aplicar, revisa `verification.sql` y elimina manualmente las
--     políticas heredadas que ya no necesites.
--   - No modifica datos de tablas ni objetos existentes.
--   - No se ejecuta desde el repositorio. Aplícalo manualmente desde el SQL
--     Editor de Supabase después de revisarlo y hacer una copia de seguridad.
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.products enable row level security;

-- ----------------------------------------------------------------------------
-- Políticas permisivas (compatibilidad y funcionamiento normal)
-- ----------------------------------------------------------------------------
drop policy if exists "catalogoya_profiles_public_read" on public.profiles;
create policy "catalogoya_profiles_public_read"
  on public.profiles
  for select
  to anon, authenticated
  using (true);

drop policy if exists "catalogoya_profiles_owner_all" on public.profiles;
create policy "catalogoya_profiles_owner_all"
  on public.profiles
  for all
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "catalogoya_products_public_read" on public.products;
create policy "catalogoya_products_public_read"
  on public.products
  for select
  to anon, authenticated
  using (true);

drop policy if exists "catalogoya_products_owner_all" on public.products;
create policy "catalogoya_products_owner_all"
  on public.products
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- Políticas restrictivas de escritura en tablas públicas
-- ----------------------------------------------------------------------------
-- Se aplican a `public` para cubrir también a `anon`: con auth.uid() nulo la
-- condición es falsa y cualquier política permisiva heredada queda acotada.
drop policy if exists "catalogoya_profiles_owner_insert_restrictive" on public.profiles;
create policy "catalogoya_profiles_owner_insert_restrictive"
  on public.profiles
  as restrictive
  for insert
  to public
  with check ((select auth.uid()) = id);

drop policy if exists "catalogoya_profiles_owner_update_restrictive" on public.profiles;
create policy "catalogoya_profiles_owner_update_restrictive"
  on public.profiles
  as restrictive
  for update
  to public
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "catalogoya_profiles_owner_delete_restrictive" on public.profiles;
create policy "catalogoya_profiles_owner_delete_restrictive"
  on public.profiles
  as restrictive
  for delete
  to public
  using ((select auth.uid()) = id);

drop policy if exists "catalogoya_products_owner_insert_restrictive" on public.products;
create policy "catalogoya_products_owner_insert_restrictive"
  on public.products
  as restrictive
  for insert
  to public
  with check ((select auth.uid()) = user_id);

drop policy if exists "catalogoya_products_owner_update_restrictive" on public.products;
create policy "catalogoya_products_owner_update_restrictive"
  on public.products
  as restrictive
  for update
  to public
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "catalogoya_products_owner_delete_restrictive" on public.products;
create policy "catalogoya_products_owner_delete_restrictive"
  on public.products
  as restrictive
  for delete
  to public
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- Storage: bucket `products`
-- ----------------------------------------------------------------------------
update storage.buckets
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']::text[]
where id = 'products';

drop policy if exists "catalogoya_storage_products_public_read" on storage.objects;
create policy "catalogoya_storage_products_public_read"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'products');

drop policy if exists "catalogoya_storage_products_owner_insert" on storage.objects;
create policy "catalogoya_storage_products_owner_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'products'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "catalogoya_storage_products_owner_update" on storage.objects;
create policy "catalogoya_storage_products_owner_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'products'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'products'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "catalogoya_storage_products_owner_delete" on storage.objects;
create policy "catalogoya_storage_products_owner_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'products'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Restrictivas para que una política heredada de INSERT/UPDATE/DELETE no
-- permita tocar carpetas ajenas. La lectura pública queda fuera de estas
-- restrictivas a propósito.
drop policy if exists "catalogoya_storage_products_owner_insert_restrictive" on storage.objects;
create policy "catalogoya_storage_products_owner_insert_restrictive"
  on storage.objects
  as restrictive
  for insert
  to public
  with check (
    bucket_id = 'products'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "catalogoya_storage_products_owner_update_restrictive" on storage.objects;
create policy "catalogoya_storage_products_owner_update_restrictive"
  on storage.objects
  as restrictive
  for update
  to public
  using (
    bucket_id = 'products'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'products'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "catalogoya_storage_products_owner_delete_restrictive" on storage.objects;
create policy "catalogoya_storage_products_owner_delete_restrictive"
  on storage.objects
  as restrictive
  for delete
  to public
  using (
    bucket_id = 'products'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
