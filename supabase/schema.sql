-- ============================================================================
-- CatalogoYa — Esquema de referencia para un proyecto Supabase nuevo
-- ============================================================================
-- Reconstruido a partir del uso real de la app y de la introspección de
-- producción hecha el 2026-12-14. No se aplica automáticamente.
--
-- Úsalo solo en un proyecto nuevo o después de revisarlo contra tu proyecto
-- actual. Para el proyecto existente usa `security-hardening.sql`.
--
-- La app espera:
--   - Auth con email/contraseña sin confirmación obligatoria y Google OAuth.
--   - Bucket público `products` en Supabase Storage.
--   - Trigger que crea el perfil al registrarse (incluido al final).
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  slug text not null unique,
  store_name text not null,
  whatsapp text,
  currency text default 'COP',
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  price numeric not null check (price >= 0),
  description text,
  image_url text,
  images text[] not null default '{}'::text[],
  created_at timestamptz not null default now()
);

create index if not exists products_user_created_idx
  on public.products (user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- Perfil automático al registrarse
-- ----------------------------------------------------------------------------
-- El registro envía slug, store_name y currency en raw_user_meta_data.
-- Si el trigger falta, /admin ofrece un formulario de recuperación, pero el
-- registro nuevo queda incompleto hasta crearlo.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, slug, store_name, whatsapp, currency)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'slug', ''),
      'tienda-' || left(new.id::text, 8)
    ),
    coalesce(
      nullif(new.raw_user_meta_data ->> 'store_name', ''),
      'Mi Tienda'
    ),
    null,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'currency', ''),
      'COP'
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- RLS de las tablas públicas
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.products enable row level security;

-- Catálogo público: cualquiera puede leer perfiles y productos.
drop policy if exists "profiles_public_read" on public.profiles;
create policy "profiles_public_read"
  on public.profiles
  for select
  to anon, authenticated
  using (true);

drop policy if exists "products_public_read" on public.products;
create policy "products_public_read"
  on public.products
  for select
  to anon, authenticated
  using (true);

-- Cada usuario solo administra su propio perfil.
drop policy if exists "profiles_owner_all" on public.profiles;
create policy "profiles_owner_all"
  on public.profiles
  for all
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Cada usuario solo administra sus propios productos.
drop policy if exists "products_owner_all" on public.products;
create policy "products_owner_all"
  on public.products
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- Storage: bucket público `products`
-- ----------------------------------------------------------------------------
insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'products',
  'products',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "products_storage_public_read" on storage.objects;
create policy "products_storage_public_read"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'products');

drop policy if exists "products_storage_owner_insert" on storage.objects;
create policy "products_storage_owner_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'products'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "products_storage_owner_update" on storage.objects;
create policy "products_storage_owner_update"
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

drop policy if exists "products_storage_owner_delete" on storage.objects;
create policy "products_storage_owner_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'products'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
