-- ============================================================================
-- CatalogoYa — Consultas de verificación (solo lectura)
-- ============================================================================
-- Ejecuta estas consultas en el SQL Editor de Supabase para revisar el estado
-- real de RLS y Storage antes y después de aplicar `security-hardening.sql`.
-- No modifican datos.
-- ============================================================================

-- 1. Políticas de las tablas públicas
select
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('profiles', 'products')
order by tablename, policyname;

-- 2. Políticas de Storage
select
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
order by policyname;

-- 3. Configuración del bucket `products`
select
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
from storage.buckets
where id = 'products';

-- 4. Políticas permisivas de escritura que conviene revisar/eliminar
--    (las restrictivas de `security-hardening.sql` ya las acotan).
select
  schemaname,
  tablename,
  policyname,
  roles,
  cmd
from pg_policies
where (
    (schemaname = 'public' and tablename in ('profiles', 'products'))
    or (schemaname = 'storage' and tablename = 'objects')
  )
  and permissive = 'PERMISSIVE'
  and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
order by schemaname, tablename, policyname;
