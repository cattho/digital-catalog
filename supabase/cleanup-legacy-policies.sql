-- ============================================================================
-- CatalogoYa — Limpieza de políticas heredadas (opcional, después de verificar)
-- ============================================================================
-- Requisito: haber aplicado `security-hardening.sql` y confirmado con
-- `verification.sql` que las políticas `catalogoya_*` existen.
--
-- Las políticas antiguas son redundantes: las restrictivas `catalogoya_*`
-- ya impiden escrituras sobre filas/objetos ajenos. Se eliminan para reducir
-- superficie y evitar que una política permisiva demasiado amplia (por
-- ejemplo `Public Access` en storage.objects) siga granting lecturas.
--
-- No borra datos ni objetos: solo políticas.
-- Ejecutar manualmente en el SQL Editor de Supabase después de una copia de
-- seguridad y de revisar el resultado de `verification.sql`.
-- ============================================================================

-- Storage: la lectura pública de `products` queda cubierta por
-- `catalogoya_storage_products_public_read`, y las subidas por
-- `catalogoya_storage_products_owner_insert` + su restrictiva.
drop policy if exists "Authenticated Upload" on storage.objects;
drop policy if exists "Public Access" on storage.objects;

-- Tablas públicas: lectura y gestión quedan cubiertas por las políticas
-- `catalogoya_*` (permisivas + restrictivas).
drop policy if exists "Public products" on public.products;
drop policy if exists "Users manage own products" on public.products;
drop policy if exists "Public profiles" on public.profiles;
drop policy if exists "Users manage own profile" on public.profiles;

-- Verificación posterior: no deberían quedar políticas heredadas con estos
-- nombres. Las políticas catalogoya_* deben seguir apareciendo.
select schemaname, tablename, policyname, permissive, roles, cmd
from pg_policies
where (
    (schemaname = 'public' and tablename in ('profiles', 'products'))
    or (schemaname = 'storage' and tablename = 'objects')
  )
order by schemaname, tablename, policyname;
