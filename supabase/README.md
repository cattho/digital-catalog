# Supabase — esquema, seguridad y Storage

Esta carpeta versiona el esquema que la app espera y el endurecimiento de RLS/Storage. **Nada de esto se aplica automáticamente al desplegar**; son archivos de referencia para revisar y ejecutar manualmente en el SQL Editor de Supabase.

| Archivo | Uso |
| --- | --- |
| `schema.sql` | Esquema completo para un proyecto Supabase nuevo: tablas, trigger de perfil, RLS y bucket `products`. |
| `security-hardening.sql` | Endurecimiento para el proyecto existente: políticas restrictivas de ownership y límites del bucket. No borra políticas antiguas. |
| `cleanup-legacy-policies.sql` | Limpieza opcional de las políticas antiguas (`Public Access`, `Authenticated Upload`, etc.), una vez verificadas las `catalogoya_*`. |
| `verification.sql` | Consultas de solo lectura para revisar políticas y configuración real. |

## Estado actual

- El esquema y las políticas ya están versionados en este repositorio.
- `security-hardening.sql` **ya se aplicó** al proyecto de producción (2026-12-14). Las políticas `catalogoya_*` aparecen en `pg_policies` y las pruebas de comportamiento confirmaron:
  - lectura pública de productos/perfiles;
  - escritura solo dentro de la carpeta `<auth.uid()>/...` del bucket `products`;
  - rechazo de MIME distintos de JPG/PNG/WebP y de archivos mayores a 5 MB.
- Las políticas heredadas ya se limpiaron con `cleanup-legacy-policies.sql` (2026-12-18). En `pg_policies` quedan exactamente las 17 políticas `catalogoya_*` y desaparecieron las 6 antiguas (`Public Access`, `Authenticated Upload`, etc.).
- Las pruebas cruzadas entre dos cuentas desechables están parcialmente hechas: las pruebas de una sola cuenta y de `anon` pasaron; falta la segunda cuenta para completar los cruces. El checklist está más abajo.

## Cómo aplicar el endurecimiento (proyecto existente)

1. Haz una copia de seguridad o revisa el estado actual con `verification.sql`.
2. Revisa `security-hardening.sql` y ajústalo si tu proyecto tiene políticas o nombres diferentes.
3. Ejecútalo completo en **Supabase → SQL Editor**.
4. Vuelve a ejecutar `verification.sql` y confirma:
   - Aparecen las políticas `catalogoya_*`.
   - Las de escritura marcadas como `RESTRICTIVE` exigen `auth.uid()`.
   - El bucket `products` tiene `file_size_limit = 5242880` y `allowed_mime_types = {image/jpeg,image/png,image/webp}`.
5. Opcional pero recomendado: ejecuta `cleanup-legacy-policies.sql` para borrar las políticas antiguas. Antes de hacerlo, confirma que las `catalogoya_*` cubren lectura pública, gestión por dueño y Storage. Las restrictivas ya bloquean escrituras ajenas, pero `Public Access` podría seguir concediendo lecturas amplias en `storage.objects` si su `USING` es `true`.
   - En el proyecto actual este paso **ya se ejecutó**: solo permanecen las `catalogoya_*`.

> `security-hardening.sql` actualiza la configuración del bucket y crea políticas. No modifica filas de `profiles`/`products` ni objetos existentes. Aun así, ejecútalo con revisión y backup.

## Cómo crear un proyecto nuevo

1. Crea el proyecto en Supabase y ejecuta `schema.sql` en el SQL Editor.
2. Configura Auth siguiendo [`docs/supabase-auth.md`](../docs/supabase-auth.md): desactivar “Confirm email”, proveedor Google, Site URL y Redirect URLs.
3. Copia `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` al `.env` local y a las variables de build de Cloudflare.
4. Revisa con `verification.sql` que el bucket y las políticas quedaron creados.

## Modelo de seguridad

- `profiles` y `products` tienen lectura pública para que la tienda `/:slug` funcione sin sesión.
- Solo el dueño (`auth.uid() = id` o `auth.uid() = user_id`) puede insertar, actualizar o borrar sus filas.
- Las políticas `catalogoya_*_restrictive` se aplican a `public` (incluye `anon`) y bloquean cualquier escritura sin `auth.uid()`, aunque exista una política permisiva heredada.
- El bucket `products` es público para lectura. Las subidas autenticadas solo se permiten en la carpeta `<auth.uid()>/...`, que es la ruta que usa el admin (`app/routes/admin.tsx`).
- El bucket acepta JPG, PNG y WebP de hasta 5 MB. El cliente valida lo mismo, pero la barrera real es Storage/RLS.
- La app nunca usa `service_role`; la `anon key` es pública por diseño y toda la protección depende de RLS.

## Checklist de pruebas cruzadas

Usa **dos cuentas desechables** (`A` y `B`), nunca la tienda real ni cuentas personales.

- [x] `A` puede subir una imagen a su propia carpeta `<uid_de_A>/...`.
- [x] `A` no puede subir en la raíz del bucket ni en una carpeta ajena.
- [x] Sin sesión (`anon`) no se puede insertar, actualizar ni borrar en `products` ni subir a Storage.
- [x] Un archivo de más de 5 MB o con MIME no permitido (`image/gif`) es rechazado por Storage.
- [x] `A` puede crear, leer, actualizar y borrar su propio producto.
- [x] Al editar un producto con varias fotos, la tienda muestra la galería completa; el orden de `images` empieza por la portada.
- [ ] `A` puede abrir la tienda pública de `B` y ver sus productos (lectura pública esperada).
- [ ] `A` no puede actualizar ni borrar un producto de `B` (la operación debe devolver 0 filas o error de RLS).
- [ ] `A` no puede insertar un producto con el `user_id` de `B`.
- [ ] `A` no puede subir un archivo a la carpeta `<uid_de_B>/...` en el bucket `products`.
- [ ] `A` no puede actualizar ni borrar objetos de Storage de `B`.

## Nota sobre las fotos de producto

El admin guarda las fotos en `products.images` (`text[]`) y sincroniza la portada en `products.image_url`. La tienda usa `images` cuando existe y cae a `image_url` para productos antiguos. Si una URL responde `NoSuchKey`, el objeto ya no está en Storage: hay que volver a subir esa foto; no es un problema de RLS.
