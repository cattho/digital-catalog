# Bitácora histórica — CatalogoYa

> **Archivo de historial.** Contenido original de `bitacora.md` movido aquí el 2026-12-04 para mantener la bitácora principal ligera.
> Cubre las Sesiones 01–07 (2026-12-04) y la planificación previa al rediseño del admin.
> La memoria activa del proyecto vive en `bitacora.md`.

---

# Bitácora — CatalogoYa (estado al archivar)

> **Memoria permanente del proyecto.** Todo cambio, decisión, hallazgo y pendiente debe quedar registrado aquí.
>
> Última actualización: **2026-12-04**

## Cómo mantener esta bitácora

1. Agregar cada sesión al final de **Registro cronológico** (orden cronológico).
2. No borrar entradas anteriores: si algo cambia, se corrige con una nota nueva.
3. Registrar siempre: fecha, objetivo, cambios, archivos tocados, comandos ejecutados, verificación y pendientes.
4. Mantener actualizado **Estado actual** y **Roadmap** al cerrar cada sesión.
5. Si se toma una decisión importante (arquitectura, negocio, diseño), anotarla en **Decisiones**.

## Reglas permanentes

1. **Nunca hacer `commit` ni `push` sin una instrucción explícita del usuario.** Los cambios pueden quedar en el working tree, pero no se versionan hasta que se pida.
2. No borrar trabajo del usuario sin investigarlo antes.
3. Mantener la app funcional en cada sesión: `pnpm typecheck` y `pnpm build` deben pasar antes de cerrar.
4. Documentar toda decisión relevante en esta bitácora.

---

## Estado actual

**Fecha:** 2026-12-04

| Área | Estado |
| --- | --- |
| Stack | React Router 7.10.1 (SSR), React 19.2.3, TypeScript 5.9, Tailwind CSS 4, Supabase |
| Gestor de paquetes | **pnpm 12.6.0** (fijado en `package.json`) |
| Typecheck | ✅ `pnpm typecheck` sin errores (verificación final Sesión 07) |
| Build | ✅ `pnpm build` sin errores ni warnings (verificación final Sesión 07) |
| Smoke test producción | ✅ `/` y `/yupi` responden HTTP 200 |
| Base de datos | ✅ Supabase responde (perfil público `yupi`) |
| RLS y Storage | 🟡 Sin escritura pública en tablas; Storage requiere ownership de carpeta y límites |
| Multi-moneda | ✅ Base implementada: una moneda por tienda, COP por defecto |
| Edición de imágenes | ✅ Corregida en la Sesión 03 |
| Carrito por tienda | ✅ Corregido en la Sesión 03 |
| Landing Navbar/Hero | ✅ Rediseño oscuro, centrado y responsivo completado en la Sesión 04 |
| Login y registro | ✅ Diseño unificado con la landing en la Sesión 05 |
| Admin SSR | ✅ Guard de servidor y sesión por cookies en la Sesión 07 |
| Confirmación de email | 🟡 Callback PKCE implementado; falta prueba real tras ajustar URLs en Supabase |
| i18n (ES/EN) | ❌ Pendiente para una fase posterior |
| Esquema/RLS versionado | ⚠️ SQL actual recibido como referencia; no se crearon migraciones |
| Tests | ❌ No hay tests ni CI |
| Lint/format | ❌ No hay ESLint ni Prettier |
| Commits/push | ⛔ Solo con autorización explícita del usuario |

### Riesgos principales abiertos

1. **RLS y esquema no versionados:** el SQL actual ya fue compartido por el usuario, pero sigue existiendo solo fuera del repositorio; no se crearán migraciones sin solicitud expresa.
2. **Admin protegido solo en cliente:** ✅ resuelto en la Sesión 07; el loader de servidor valida `getUser()` y redirige sin sesión. RLS sigue siendo la barrera de datos.
3. **Edición de imágenes con bugs:** ✅ corregida en la Sesión 03; eliminación persistente, límite total y validaciones incluidas.
4. **Carrito global entre tiendas:** ✅ corregido en la Sesión 03 con `catalog_cart_v2:<storeId>`.
5. **`formatMoney` ignoraba la moneda:** ✅ resuelto en la Sesión 02; ahora respeta el código ISO de cada tienda.

---

## Registro cronológico

### 2026-12-04 — Sesión 01: auditoría inicial, migración a pnpm y baseline

**Objetivo:** entender el proyecto, crear la bitácora, completar la migración a pnpm y definir por dónde empezar.

#### Contexto encontrado

- Proyecto React Router 7 con SSR, Tailwind 4 y Supabase (Auth + Postgres + Storage).
- Rutas: `/` (landing), `/login`, `/admin` (panel privado) y `/:slug` (tienda pública).
- El catálogo público carga productos desde Supabase en el servidor (`products.server.ts`).
- El panel admin opera 100 % desde el cliente con `supabase-js` y la anon key.
- Ya existía `pnpm-lock.yaml` y `node_modules` instalado con pnpm, pero el `Dockerfile` y el `README` seguían usando npm.

#### Acciones realizadas

1. **Auditoría completa del código** (`app/`, configuración, Dockerfile, README, lockfile, git).
2. **Migración/consolidación a pnpm:**
   - Se agregó `"packageManager": "pnpm@12.6.0"` y `"engines": { "node": ">=20" }` en `package.json`.
   - pnpm 12 bloqueaba el postinstall de `esbuild` (`ERR_PNPM_IGNORED_BUILDS`). Se autorizó con `pnpm approve-builds esbuild`, lo que generó `pnpm-workspace.yaml` con `allowBuilds: { esbuild: true }`.
   - Se actualizó `Dockerfile` a pnpm (`pnpm install --frozen-lockfile`, `pnpm build`, `pnpm start`) y Node 22.
   - Se documentaron los `build-arg` de Supabase, necesarios porque Vite incrusta las variables `VITE_*` en el build.
   - Se actualizó `.dockerignore` (`.env`, `.git`, `bitacora.md`, etc.).
   - Se reescribió el `README.md` con instrucciones reales del proyecto.
   - Se agregó `.env.example` con las variables necesarias.
3. **Correcciones baseline detectadas por typecheck/build:**
   - `app/routes/admin.tsx`: se eliminó un bloque JSX muerto que estaba fuera del `return` (restos de refactor).
   - `app/routes/admin.tsx`: `onClick={(e) => addProduct(e)}` → `onClick={() => addProduct()}` (TS2554).
   - `app/routes/admin.tsx`: se eliminaron imports y función muertos (`useMemo`, `StoreProfile`, `updateProduct`).
   - `app/routes/login.tsx`: se eliminó el import por defecto de React y se usó `FormEvent` (warning de Vite).
4. **Verificación real:**
   - `pnpm typecheck` ✅
   - `pnpm build` ✅ (cliente ~10.7 s, SSR ~0.3 s)
   - Smoke test con build de producción en `PORT=3100`:
     - `/` → HTTP 200, título `CatalogoYa - Vende por WhatsApp`.
     - `/yupi` → HTTP 200, título `Mi Tienda`, renderiza sección de productos.
   - Consulta REST a Supabase: lectura pública de `profiles` funciona.

#### Archivos tocados en esta sesión

| Archivo | Cambio |
| --- | --- |
| `package.json` | `packageManager`, `engines` |
| `pnpm-workspace.yaml` | Nuevo; `allowBuilds` para esbuild |
| `Dockerfile` | Migrado de npm a pnpm; Node 22; build args de Supabase |
| `.dockerignore` | Exclusión de `.env`, `.git`, bitácora |
| `.env.example` | Nuevo; plantilla de variables de entorno |
| `README.md` | Documentación real del proyecto |
| `bitacora.md` | Nuevo; memoria permanente |
| `app/routes/admin.tsx` | Limpieza de código muerto y error de tipos |
| `app/routes/login.tsx` | Limpieza de import/warning |

#### Comandos útiles verificados

```bash
pnpm install
pnpm dev
pnpm typecheck
pnpm build
pnpm start
```

---

### 2026-12-04 — Sesión 02: reglas del proyecto, multi-moneda y dirección de producto

**Objetivo:** registrar reglas de trabajo, definir el alcance de mercado y dejar preparada la base multi-moneda.

#### Reglas y dirección acordadas

- **No hacer `commit` ni `push` sin instrucción explícita.** Queda como regla permanente.
- **Mercado inicial:** Colombia (COP por defecto).
- **Multi-moneda:** cada tienda puede elegir su moneda. Se implementó la base sin conversión automática de divisas (FX).
- **i18n:** se planea una versión en español y otra en inglés, pero se hará **más adelante**. No se implementó en esta sesión.
- **Distribución:** el código se piensa ofrecer en Gumroad, así que la documentación y la configuración deben ser fáciles de replicar.

#### Acciones realizadas

1. **`app/lib/money.ts`:** `formatMoney` ahora usa `Intl.NumberFormat` con la moneda ISO recibida. Resuelve decimales automáticamente (COP/CLP/JPY: 0; USD/EUR/MXN: 2) y tiene fallback si el código es inválido.
2. **`app/lib/currencies.ts`:** nuevo catálogo de monedas soportadas y helper `normalizeCurrency` con `COP` como valor por defecto.
3. **`app/routes/admin.tsx`:**
   - Selector de moneda en el formulario de creación de perfil y en el modal de configuración de tienda.
   - La moneda se guarda en `profiles.currency`.
   - El precio de la lista de productos del admin ahora usa `formatMoney`.
4. **`app/routes/login.tsx`:** el metadata de registro incluye `currency: "COP"` para que el trigger de perfil pueda usarlo.
5. **Documentación:** se actualizaron `README.md` y esta bitácora.

#### Archivos tocados

| Archivo | Cambio |
| --- | --- |
| `app/lib/money.ts` | Formato real por moneda ISO |
| `app/lib/currencies.ts` | Nuevo; monedas soportadas y normalización |
| `app/routes/admin.tsx` | Selector de moneda y precio formateado |
| `app/routes/login.tsx` | Metadata de registro con moneda |
| `README.md` | Nota de multi-moneda |
| `bitacora.md` | Reglas, decisiones y sesión 02 |

#### Verificación

- `pnpm typecheck` ✅
- `pnpm build` ✅ (cliente ~6.5 s, SSR ~0.3 s)
- No se ejecutó migración de base de datos: la columna `profiles.currency` ya existía en el código.

#### Decisiones

| Fecha | Decisión | Motivo |
| --- | --- | --- |
| 2026-12-04 | Una moneda por tienda, sin conversión FX automática | Simple, predecible y suficiente para el mercado inicial |
| 2026-12-04 | COP como moneda por defecto | Mercado inicial Colombia |
| 2026-12-04 | i18n ES/EN en fase posterior | No mezclar internacionalización con la base funcional |

#### Pendientes

- Definir si más adelante se requiere conversión automática entre monedas o solo selección de moneda por tienda.
- Definir estrategia de i18n (archivos de mensajes, locale por tienda o por usuario).
- Incluir en la documentación de Gumroad: requisitos, `.env.example`, esquema SQL y pasos de despliegue.

---

### 2026-12-04 — Sesión 03: correcciones funcionales previas al rediseño de landing

**Objetivo:** corregir los bugs priorizados sin alterar el esquema de Supabase y dejar lista la base para rediseñar el Navbar y Hero de la landing.

#### Contexto / decisiones

- El usuario compartió el SQL actual de `profiles`, `products`, el trigger de perfiles y Storage como referencia.
- El proyecto permanece en Supabase. **No se ejecutaron ni crearon migraciones**: no fueron solicitadas.
- Se mantuvo la regla de no hacer `commit` ni `push`.
- El rediseño visual de la landing quedó solicitado, pero **no llegó a comenzarse** en esta tanda de trabajo.

#### Acciones realizadas

1. **Edición de imágenes en `app/routes/admin.tsx`:**
   - Se reemplazó el estado separado de previews/archivos por elementos `{ type: "existing" | "new" }`.
   - Eliminar imágenes existentes ahora sí se refleja en el payload guardado.
   - El límite de 5 imágenes cuenta existentes y nuevas; se validan tipo y tamaño máximo de 5 MB.
   - La primera imagen se identifica como portada; se sincronizan `images` e `image_url`.
   - Los errores de subida ya no se ignoran silenciosamente y se liberan las URLs temporales.
2. **Carrito independiente por tienda:**
   - `app/lib/cart.client.ts` usa `catalog_cart_v2:<storeId>`.
   - `CatalogPage` recibe `storeId`; `store.tsx` lo proporciona y reinicia la vista al cambiar de tienda.
   - El mensaje de WhatsApp usa los items válidos del carrito.
3. **Tienda pública:** se agregó estado vacío cuando no existen productos.
4. **Registro y perfil:**
   - Validación de slug (3–40 caracteres, minúsculas, números y guiones válidos).
   - Consulta previa de disponibilidad del slug y mensajes de autenticación más claros.
   - Normalización de slug, filtros de productos por `user_id` y mejor manejo de errores en admin.
5. **UI y accesibilidad:**
   - Se corrigió el modo oscuro accidental y se fijó `color-scheme: light`.
   - `lang="es"`, ErrorBoundary/404 en español y estado vacío de tienda.
   - Mejoras parciales en diálogos, labels, navegación por teclado, bloqueo de scroll y controles táctiles.

#### Archivos tocados

| Archivo | Cambio |
| --- | --- |
| `app/routes/admin.tsx` | Imágenes, validaciones, ownership y manejo de errores |
| `app/lib/cart.client.ts` | Persistencia de carrito por tienda |
| `app/components/CatalogPage.tsx` | Integración del carrito por tienda y empty state |
| `app/routes/store.tsx` | Paso de `storeId` al catálogo |
| `app/routes/login.tsx` | Validación de registro/slug y errores |
| `app/app.css` | Esquema de color claro consistente |
| `app/root.tsx` | Idioma y pantallas de error en español |
| `app/components/ProductModal.tsx` | Accesibilidad, scroll y controles táctiles |
| `app/components/CartDrawer.tsx` | Rol de diálogo y bloqueo de scroll |
| `app/components/ProductCard.tsx` | Navegación por teclado y foco visible |
| `app/components/Toast.tsx` | Región de estado accesible |
| `bitacora.md` | Registro retrospectivo de esta sesión |

#### Verificación

- `pnpm typecheck` ✅ después de la tanda principal de cambios.
- `pnpm build` ✅ después de la tanda principal de cambios.
- Servidor de desarrollo: `/`, `/login`, `/admin` y `/yupi` respondieron HTTP 200.
- `/no-existe` respondió HTTP 404 mediante `curl`.
- **Pendiente de repetir:** la última edición menor deshabilitó `Limpiar` imágenes durante el guardado después del último build; debe verificarse en la próxima pasada.

#### Pendientes

- Rediseñar exclusivamente Navbar y Hero; el resto de la landing debe conservarse.
- Proteger `/admin` en servidor con sesión Supabase por cookies.
- Reemplazar por completo `alert`/`confirm`, terminar focus trap y completar accesibilidad.
- Optimización/compresión de imágenes, SEO, tests, lint/format y CI.
- No se hicieron commits, pushes ni cambios en la base de datos.

---

### 2026-12-04 — Sesión 04: rediseño visual del Navbar y Hero

**Objetivo:** transformar únicamente el Navbar y Hero de la landing a una estética SaaS oscura, centrada y con profundidad, sin alterar navegación, lógica ni otras secciones.

#### Alcance y decisiones

- Se reutilizó `app/routes/landing.tsx`; no se creó una landing nueva ni se dividió en componentes.
- El proyecto ya usa Tailwind CSS 4: se mantuvo ese sistema y no se instalaron librerías.
- Se conservaron `meta()`, los textos base, el badge, el H1, el subtítulo y los CTA.
- Navegación intacta: tres `Link` a `/login`, `#features` y `#how-it-works`.
- Estadísticas, Features, Steps y footer quedaron fuera del alcance y sin cambios.
- El mockup es presentacional, no consume Supabase ni modifica el carrito.

#### Acciones realizadas

1. **Variables visuales en `app/app.css`:** `--bg-dark`, `--bg-gradient-start`, `--bg-gradient-end`, `--accent-primary`, `--text-primary` y `--text-secondary`, con la paleta solicitada.
2. **Navbar transparente:** fondo translúcido, blur, textos claros y CTA verde; se cambió de fijo a superpuesto para integrarlo al Hero y evitar texto blanco ilegible sobre secciones claras al hacer scroll.
3. **Hero centrado:** degradado esmeralda, glow sutil, H1 de alto contraste, CTA verde y micro-línea `Sin tarjeta · Listo en segundos`.
4. **Curva responsiva:** SVG inline que separa el degradado superior del fondo `#090D16`.
5. **Mockup de tienda oscuro:** toolbar, encabezado de tienda, cuatro productos con fotografías, nombres/precios COP y controles visuales de agregar, más resumen de carrito.
6. **Glassmorphism:** tarjetas flotantes `Nuevo pedido: 2x Combo — $45.000` y `0% Comisiones`, posicionadas para no tapar textos ni precios.
7. **Responsive:** grilla de 2 columnas en móvil y 4 en escritorio; tarjetas flotantes se ocultan en pantallas pequeñas.

#### Archivos tocados

| Archivo | Cambio |
| --- | --- |
| `app/routes/landing.tsx` | Solo Navbar y Hero; navegación y demás secciones conservadas |
| `app/app.css` | Variables globales de la paleta del Hero/Navbar |
| `bitacora.md` | Estado actual y registro de la Sesión 04 |

#### Verificación

- `pnpm typecheck` inicial ✅ y final ✅; no se reprodujo el error mencionado por el usuario.
- `pnpm build` ✅ tras el rediseño y nuevamente tras el ajuste final de las tarjetas flotantes.
- `GET /` en desarrollo → HTTP 200.
- Se comprobaron los tres enlaces `/login` y los anclajes `#features` y `#how-it-works` en el HTML renderizado.
- Revisión visual con Chrome headless en escritorio (1440 × 1500) ✅.
- Emulación móvil real a 390 px ✅: `innerWidth=390`, `scrollWidth=390`, `bodyWidth=390`; sin overflow horizontal.
- Las imágenes del mockup son URLs remotas de Unsplash y cargaron en las capturas; no se agregaron assets al repositorio.
- La verificación final también cubre el ajuste menor de admin que había quedado posterior al build de la Sesión 03.

#### Pendientes

- Revisión y aprobación visual del usuario.
- Si se requiere independencia de recursos externos, descargar/optimizar localmente las fotografías del mockup en una fase posterior.
- Continuar con los pendientes de seguridad, accesibilidad, SEO y calidad ya priorizados, sin mezclarlos con este cambio visual.
- No se hicieron commits, pushes, migraciones ni cambios en Supabase.

---

### 2026-12-04 — Sesión 05: unificación visual de login y registro

**Objetivo:** alinear las pantallas de inicio de sesión y creación de cuenta con la identidad oscura de la landing, sin alterar la autenticación.

#### Alcance y decisiones

- Se aprobó una composición dividida en escritorio: panel de marca a la izquierda y formulario a la derecha.
- En móvil se muestra únicamente el formulario centrado, con logo y navegación superior.
- Se reutilizaron las variables de color creadas en la Sesión 04; no se agregaron dependencias ni componentes.
- `handleAuth`, Supabase, validaciones, estados, nombres de campos y redirección a `/admin` permanecen intactos.

#### Acciones realizadas

1. **Fondo inmersivo:** base `var(--bg-dark)`, degradado esmeralda y glows suaves.
2. **Cabecera:** logo con enlace a `/` y botón `Volver al inicio`, también a `/`.
3. **Panel promocional en escritorio:** mensaje de pedidos por WhatsApp, tres beneficios y tarjeta glassmorphism de nuevo pedido.
4. **Tarjeta de autenticación:** superficie oscura, borde translúcido y sombra profunda; títulos y textos base conservados.
5. **Formulario oscuro:** inputs con foco verde, labels legibles, alertas oscuras de éxito/error y botón con la misma paleta del CTA de landing.
6. **Registro:** campo de URL y ayuda adaptados; micro-línea `Sin tarjeta · Listo en segundos`.
7. **Responsive y accesibilidad:** footer dentro del flujo, foco visible, roles de alerta/estado y spinner con contraste sobre el botón verde.

#### Archivos tocados

| Archivo | Cambio |
| --- | --- |
| `app/routes/login.tsx` | Layout y estilos de login/registro; importación de `Link` para navegación al inicio |
| `bitacora.md` | Estado actual y registro de la Sesión 05 |

#### Verificación

- `pnpm typecheck` ✅.
- `pnpm build` ✅.
- Navegación automatizada con Chrome/CDP a `/login` ✅.
- Toggle `¿No tienes cuenta? Regístrate gratis` → muestra `Crea tu tienda gratis`, campo `#slug` y `autoComplete="new-password"` ✅.
- Toggle de regreso → muestra `Bienvenido de nuevo` y retira `#slug` ✅.
- Revisión visual de login y registro en escritorio (1440 × 1100) ✅.
- Revisión visual de login y registro en móvil (390 × 1200) ✅.
- Móvil: `innerWidth=390`, `scrollWidth=390`, `bodyWidth=390`; sin overflow horizontal ✅.
- No se enviaron credenciales ni se crearon cuentas reales durante las pruebas; la lógica de autenticación no fue modificada.

#### Pendientes

- Revisión y aprobación visual del usuario.
- Recuperación de contraseña y confirmación de email siguen pendientes para una fase funcional posterior.
- No se hicieron commits, pushes, migraciones ni cambios en Supabase.

---

### 2026-12-04 — Sesión 06: inicio de auditoría de errores y seguridad

**Objetivo:** verificar primero la separación de datos entre tiendas, autenticación y Storage; después corregir errores funcionales por prioridad.

#### Reglas de trabajo

- No ejecutar migraciones ni cambios en Supabase sin revisión y solicitud explícita del usuario.
- No solicitar ni usar contraseñas personales ni una `service_role` key.
- El SQL de inspección propuesto es únicamente de lectura.

#### Hallazgos iniciales del código

1. `/admin` sigue protegido únicamente con un `useEffect` de cliente; no existe guard de servidor.
2. Las mutaciones de productos dependen de RLS. Las consultas de update/delete filtran por `id`, pero no agregan `user_id` como defensa adicional.
3. El cliente Supabase actual es compartido y basado en variables `VITE_*`; para autenticación SSR debe crearse un cliente por request y nunca compartir sesiones entre usuarios.
4. Las lecturas públicas usan `select("*")`; conviene limitar columnas y mejorar los errores para no confundir fallos de base de datos con una tienda vacía.
5. En el SQL histórico aportado por el usuario figura una política `Public Access` de productos `FOR ALL USING (true) WITH CHECK (true)`. Si sigue activa, las políticas permisivas se combinan con OR y podría anular la separación de escritura entre usuarios. **Estado real aún no confirmado.**
6. La política histórica `Authenticated Upload` de Storage solo comprueba el bucket, no que la primera carpeta del objeto sea `auth.uid()`. Si sigue vigente, permite rutas arbitrarias dentro del bucket a cualquier usuario autenticado. **Estado real aún no confirmado.**

#### Información necesaria del usuario

1. Resultado de una consulta de solo lectura a `pg_policies` para `public.profiles`, `public.products` y `storage.objects`.
2. Configuración del bucket `products`: visibilidad, límite de tamaño y MIME permitidos.
3. Configuración de Auth: confirmación de email, Site URL y Redirect URLs (sin claves ni secretos).
4. Más adelante: dos cuentas desechables para pruebas cruzadas de aislamiento, nunca cuentas personales ni la tienda real.
5. Cuando se prepare producción: plataforma de despliegue y dominio final.

#### Trabajo que puede avanzar sin acceso adicional

- Guard de `/admin` en servidor con `@supabase/ssr` y cliente por request.
- Filtros de ownership adicionales y selects mínimos.
- Manejo de errores de carga y mutaciones.
- Revisión de validaciones, carrito, WhatsApp y estados de error.

#### Verificación

- Solo se inspeccionó código y configuración local; no se modificó la aplicación ni Supabase en esta entrada.
- No se hicieron commits ni pushes.

#### Actualización: resultados reales de RLS y bucket recibidos

- `public.products`: `Public products` solo permite SELECT público; `Users manage own products` exige `auth.uid() = user_id`. **No existe la antigua política de escritura pública.**
- `public.profiles`: SELECT público y gestión por `auth.uid() = id`; no se detectó escritura pública.
- Las políticas owner están asignadas a rol `public`, pero un anónimo tiene `auth.uid() = null`, por lo que no satisface la comparación. Como endurecimiento se propone limitarlas a `authenticated` y declarar `WITH CHECK` explícito.
- PostgreSQL confirma que en políticas `ALL`, si `WITH CHECK` es null, se usa la expresión `USING` también para validar INSERT/UPDATE; el valor null mostrado no significa escritura abierta.
- `storage.objects`: SELECT público solo para `products` y INSERT autenticado condicionado únicamente por bucket. Falta exigir `(storage.foldername(name))[1] = auth.uid()::text`.
- No hay políticas UPDATE/DELETE de Storage; la app actual usa `upsert: false` y no elimina objetos, por lo que quedan archivos huérfanos al quitar imágenes de productos.
- Bucket `products`: público, `file_size_limit = null`, `allowed_mime_types = null`. No hay límites específicos del bucket; solo aplican los límites globales del plan.
- Próximas acciones propuestas: ownership de carpeta en Storage, límite de 5 MB y MIME JPEG/PNG/WebP, políticas owner más explícitas y pruebas cruzadas con dos usuarios.
- Referencias verificadas: documentación oficial de PostgreSQL `CREATE POLICY` y Supabase Storage Access Control.
- Aún falta la configuración de Auth (Confirm email, Site URL y Redirect URLs) y las pruebas cruzadas reales.

---

### 2026-12-04 — Sesión 07: autenticación SSR, callback y estabilidad del servidor

**Objetivo:** corregir la configuración de confirmación de email, proteger `/admin` en servidor y sincronizar la sesión del navegador con SSR.

#### Configuración recibida y problema identificado

- Confirm email: activado.
- Site URL encontrada: `http://localhost:3000`, incompatible con el dev server real en `http://localhost:5173`.
- Redirect URLs: vacío.
- Se indicó al usuario configurar Site URL `http://localhost:5173` y Additional Redirect URL `http://localhost:5173/auth/callback`. **Falta confirmar que el cambio se haya aplicado en Supabase.**
- No se modificó ninguna configuración de Supabase desde el código ni se usó `service_role`.

#### Acciones realizadas

1. **Dependencias:** se instaló `@supabase/ssr@^0.12.7` y se actualizó `@supabase/supabase-js` a `^2.120.0` para cumplir su peer dependency. `pnpm peers check` quedó sin problemas.
2. **`app/lib/supabase.ts`:** cliente de navegador con `createBrowserClient`; sesión persistida en cookies y opción `Secure` bajo HTTPS.
3. **`app/lib/supabase.server.ts`:** nuevo cliente autenticado por request con `getAll`/`setAll`, propagación de cookies y headers anti-caché.
4. **`app/lib/products.server.ts`:** cliente público independiente, sin sesión ni refresh automático; selects reducidos a las columnas necesarias.
5. **`app/routes/admin.tsx`:** loader de servidor que valida `supabase.auth.getUser()`, aplica `Cache-Control: private, no-store` y redirige a `/login` sin usuario válido.
6. **`app/routes/auth.callback.tsx`:** nueva ruta PKCE que intercambia `code` por sesión y redirige exclusivamente a `/admin`; errores vuelven a `/login?error=email-confirmation`. Destino fijo para evitar open redirects.
7. **`app/routes/login.tsx`:** `emailRedirectTo` apunta a `/auth/callback`; se muestra un error controlado si el enlace falla o expira.
8. **`app/routes.ts`:** registro de la ruta `auth/callback`.
9. **Estabilidad en Windows:** el dev server se detuvo con `EBUSY` al vigilar `build/client/favicon.ico` durante un build. Se configuró Vite para ignorar `**/build/**` y se comprobó que builds posteriores ya no derriban el dev server.
10. **Documentación:** README actualizado con URLs de Auth, callback, modelo `images text[]` y estado real del guard.

#### Archivos tocados

| Archivo | Cambio |
| --- | --- |
| `package.json`, `pnpm-lock.yaml` | Dependencias SSR y Supabase actualizadas |
| `app/lib/supabase.ts` | Cliente browser con cookies |
| `app/lib/supabase.server.ts` | Nuevo; cliente por request |
| `app/lib/products.server.ts` | Cliente público aislado y selects mínimos |
| `app/routes/admin.tsx` | Guard de servidor |
| `app/routes/auth.callback.tsx` | Nuevo; callback PKCE |
| `app/routes/login.tsx` | Redirect de confirmación y error controlado |
| `app/routes.ts` | Registro del callback |
| `vite.config.ts` | Exclusión de `build/` del watcher |
| `README.md` | Configuración Auth y documentación de seguridad |
| `bitacora.md` | Registro de la sesión y cierre |

#### Verificación

- `pnpm peers check` ✅ sin incompatibilidades.
- `pnpm typecheck` ✅.
- `pnpm build` final ✅ sin warnings; el callback dejó de generar un chunk vacío.
- Desarrollo sin sesión: `/admin` → 302 `/login`; `/auth/callback` → 302 `/login?error=email-confirmation`; `/` y `/yupi` → 200.
- Build ejecutado con el dev server activo ✅; `/admin` siguió devolviendo 302 y `/yupi` 200, sin repetir `EBUSY`.
- Smoke test del build de producción en puerto 3100: `/admin` y callback → 302; `/` y `/yupi` → 200.
- El servidor temporal de producción se detuvo después de la prueba; su exit code 1 corresponde al `taskkill` intencional, no a un fallo de la app.

#### Pendientes y notas de migración

- Las sesiones antiguas guardadas solo en `localStorage` no se migran automáticamente a cookies: será necesario iniciar sesión de nuevo.
- Probar con una cuenta desechable: registro, confirmación real del email, callback, acceso autenticado a `/admin`, refresh y logout.
- Confirmar que Site URL y Redirect URL fueron actualizadas en Supabase antes de probar el email.
- Ejecutar pruebas cruzadas con dos usuarios y aplicar el endurecimiento pendiente de Storage.
- No se hicieron migraciones ni cambios en la base de datos.

#### Cierre solicitado por el usuario

- El usuario autorizó explícitamente **un commit con push** para cerrar esta etapa.
- El dev server fue detenido y se verificó que los puertos 5173 y 3100 quedaron sin procesos escuchando.
- Se revisará el diff, se excluirán secretos y se creará un único commit con toda la mejora acumulada del proyecto.

---

### 2026-12-05 — Sesión 08: correo de confirmación, dominio de Vercel y WhatsApp internacional

**Objetivo:** resolver los tres problemas reportados al crear una cuenta nueva: correo genérico “verify your email”, confirmación que vuelve a `localhost:3000` en lugar de Vercel y WhatsApp limitado al indicativo +57.

#### Diagnóstico

- El texto del correo proviene de la plantilla **Confirm signup** de Supabase, no del código de la app.
- `localhost:3000` aparece cuando Supabase cae al Site URL porque el `emailRedirectTo` no está permitido; el proyecto está desplegado en `https://digital-catalog-one.vercel.app`.
- El admin eliminaba `+57` y guardaba solo 10 dígitos; `buildWhatsAppUrl` volvía a anteponer 57 a cualquier número de esa longitud.
- El flujo PKCE también depende de la cookie del navegador del registro; para que el enlace funcione en otro dispositivo se agregó `token_hash` + `verifyOtp`.

#### Acciones realizadas

1. **Teléfonos internacionales:** se instaló `libphonenumber-js`. Nuevo `app/lib/phone.ts` con catálogo de países en español, banderas, indicativos, ejemplos, parseo y validación. Nuevo `app/components/PhoneInput.tsx` con Colombia por defecto y primero, grupo de países frecuentes, selector completo, formato nacional, error en vivo, vista previa internacional y pegado de números con `+`.
2. **Almacenamiento compatible:** el admin ahora guarda `profiles.whatsapp` en E.164 (`+573001234567`). Los números antiguos de 10 dígitos se interpretan como Colombia al leerlos o guardarlos; no requiere migración.
3. **Checkout por WhatsApp:** `buildWhatsAppUrl` usa el indicativo incluido en E.164 y solo conserva el fallback +57 para valores legados de 10 dígitos sin `+`.
4. **Monedas:** se amplió la lista con BOB, CRC, DOP, GTQ, HNL, NIO, PAB, PYG, UYU, VES y otras divisas globales.
5. **Callback de autenticación:** `/auth/callback` acepta `code` (PKCE) y `token_hash` + `type=email` (`verifyOtp`), siempre redirigiendo a `/admin` y registrando errores de Supabase.
6. **Registro:** mensaje de éxito con el correo destino y aviso de spam; botón **Reenviar correo de confirmación** usando `supabase.auth.resend({ type: "signup" })`; manejo amable de límites de envío.
7. **Documentación Supabase:** nueva guía `docs/supabase-auth.md` y plantilla HTML de marca `docs/supabase/confirm-signup.html`. README actualizado con Site URL de Vercel, Redirect URLs y formato E.164.

#### Archivos tocados

| Archivo | Cambio |
| --- | --- |
| `package.json`, `pnpm-lock.yaml` | Nueva dependencia `libphonenumber-js` |
| `app/lib/phone.ts` | Nuevo; países, parseo, formato y E.164 |
| `app/components/PhoneInput.tsx` | Nuevo; selector de país + número nacional |
| `app/routes/admin.tsx` | PhoneInput en configuración y creación de perfil; validación internacional |
| `app/lib/whatsapp.ts` | URL con indicativo E.164 y fallback legado |
| `app/lib/currencies.ts` | Más monedas |
| `app/routes/auth.callback.tsx` | Soporte `token_hash`/`verifyOtp` |
| `app/routes/login.tsx` | Mensaje, reenvío y errores de rate limit |
| `docs/supabase-auth.md`, `docs/supabase/confirm-signup.html` | Guía y plantilla de correo |
| `README.md`, `bitacora.md` | Documentación actualizada |

#### Verificación

- `pnpm typecheck` ✅.
- `pnpm build` ✅ sin errores.
- Smoke test del build en puerto 3100: `/` y `/login` → 200; `/admin` → 302 `/login`; `/auth/callback` → 302 `/login?error=email-confirmation`.
- Callback con `token_hash=prueba&type=email`: Supabase respondió “Email link is invalid or has expired” y la app redirigió correctamente al error controlado.
- No se hicieron migraciones, cambios en datos reales, commits ni pushes.

#### Pendientes para el usuario

1. Aplicar en Supabase **Authentication → URL Configuration**: Site URL `https://digital-catalog-one.vercel.app` y Redirect URLs de producción + localhost.
2. Pegar la plantilla `docs/supabase/confirm-signup.html` en **Confirm signup** con el asunto de CatalogoYa.
3. Crear una cuenta nueva y probar el enlace en Vercel y, si se desea, en otro dispositivo.
4. Probar un número de Perú (+51) y otro país en Configuración; verificar el enlace de WhatsApp.
5. Para producción real, configurar SMTP transaccional con remitente de marca y dominio autenticado.

---

## Revisión técnica priorizada

### P0 — Bloqueantes de seguridad y datos

1. **Versionar esquema, RLS y Storage.**
   - No hay `supabase/migrations/` ni políticas en el repo.
   - Tablas usadas: `profiles` y `products`; bucket público `products`.
   - Sin esto no se puede reproducir el entorno ni auditar la seguridad.
   - Acción: crear migraciones SQL con tablas, constraints, índices, triggers y políticas RLS; incluir políticas del bucket.

2. **Protección real de `/admin`.**
   - Hoy el guard es un `useEffect` en el cliente; el HTML del admin se sirve antes de validar sesión.
   - La única barrera efectiva es RLS.
   - Acción recomendada: adoptar `@supabase/ssr`, sesión por cookies y un `loader` de servidor que redirija a `/login` si no hay usuario. Además, filtrar productos explícitamente por `user_id` (defensa en profundidad).

3. **Bug de edición de imágenes.**
   - `previews` mezcla blobs nuevos y URLs existentes; al borrar una imagen existente solo se quita del preview, no de `draft.images`.
   - El borrado por índice puede eliminar el archivo nuevo equivocado.
   - El límite de 5 solo cuenta archivos nuevos, no las imágenes existentes.
   - Acción: modelar imágenes como `{ type: "existing" | "new", value }`, permitir borrar existentes y reordenar; validar el total antes de guardar.

4. **Carrito global entre tiendas.**
   - `catalog_cart_v1` es la misma clave para todas las tiendas.
   - Visitar otra tienda sobrescribe o descarta el carrito anterior.
   - Acción: usar `catalog_cart_v2:<storeId>` (o slug) y migrar/limpiar la clave vieja.

5. **Dockerfile roto (corregido).**
   - Antes usaba `npm ci` con un `package-lock.json` inexistente.
   - Ahora usa pnpm y lockfile. Pendiente: probar el build de la imagen Docker en un entorno con Docker.

### P1 — Calidad y experiencia importante

6. **`formatMoney` ignoraba la moneda.** ✅ Resuelto en la Sesión 02: ahora usa `Intl.NumberFormat` con la moneda ISO de cada tienda.
7. **Admin sin loaders/actions.** Toda la carga y mutación es client-side; hay lógica de mapeo duplicada entre `admin.tsx` y `products.server.ts`; no hay SSR ni estados de error consistentes.
8. **Manejo de errores con `alert`/`confirm`.** Sustituir por toasts y diálogos accesibles; hoy varios errores se silencian (`if (!user) return`) y dejan la UI bloqueada.
9. **Registro frágil.** El slug no se valida (formato/unicidad) antes de `signUp`; si falla la creación del perfil, el usuario no recibe un error claro. Faltan recuperación de contraseña y ruta de confirmación de email.
10. **Imágenes sin validación ni optimización.** No se valida tipo real ni tamaño; no se comprimen; el bucket es público. Considerar límites, compresión en cliente y transformaciones de Supabase.
11. **Accesibilidad.** Modales y drawer sin `role="dialog"`, `aria-modal` ni focus trap; botones con emoji sin `aria-label`; controles del carrusel ocultos en táctil.
12. **Modo oscuro accidental.** `app.css` aplica `dark:bg-gray-950` y `color-scheme: dark` según preferencia del sistema, pero la UI está diseñada en claro. En dispositivos con modo oscuro se ve fondo oscuro con tarjetas blancas.
13. **SEO.** Metadatos genéricos, sin Open Graph/Twitter, sin sitemap/robots ni datos estructurados de producto.
14. **Estado vacío de tienda.** Una tienda sin productos muestra una grilla vacía sin mensaje.

### P2 — Funciones para llevar el producto a 10/10

- Categorías, búsqueda y ordenamiento.
- Stock, variantes (talla/color) y disponibilidad.
- Branding de tienda: logo, banner, colores, redes sociales.
- Botón de compartir y código QR por tienda.
- Persistencia de pedidos e historial (hoy solo se envían por WhatsApp).
- Analíticas: visitas, productos más vistos, pedidos.
- Internacionalización ES/EN (la base multi-moneda ya está lista).
- Reordenar imágenes y elegir portada.
- Onboarding guiado y checklist.
- Planes/límites reales (el límite de 15 productos hoy es solo cliente).
- Dominio personalizado.
- PWA / modo offline básico.

### P3 — Pulido

- Reemplazar emojis por iconos de `lucide-react` (ya instalado).
- Unificar tokens y componentes de diseño.
- Revisar copy y eliminar métricas inventadas de la landing (ej. "+2,500 negocios") si no son reales.
- Presupuesto de performance y lazy loading de imágenes.
- Manejo de 404 y errores en español (`root.tsx` está en inglés y `lang="en"`).

---

## Roadmap propuesto

### Fase 0 — Baseline ✅ (esta sesión)

- Auditoría, pnpm, typecheck/build, smoke test, documentación.

### Fase 1 — Cimientos y seguridad (prioridad inmediata)

- Migraciones SQL de `profiles`, `products` y Storage.
- Políticas RLS + pruebas de acceso con dos usuarios.
- Guard de `/admin` en servidor con `@supabase/ssr`.
- Filtro explícito por `user_id` en consultas del admin.
- Fix de edición/borrado de imágenes.
- Carrito por tienda.
- Validación de variables de entorno al arrancar.

**Criterio de salida:** dos usuarios no pueden leer/escribir datos ajenos; el admin redirige en servidor; editar imágenes persiste correctamente; el carrito no se mezcla entre tiendas.

### Fase 2 — Admin confiable

- Migrar admin a `loader` + `action` de React Router.
- Validación con Zod (producto, perfil, slug, WhatsApp, precios).
- Toasts y diálogos accesibles en lugar de `alert`/`confirm`.
- Validación/compresión de imágenes y límites reales.
- Selector de moneda y configuración de tienda.
- Recuperación de contraseña y confirmación de email.

### Fase 3 — Tienda pública 10/10

- Empty states y 404 en español.
- SEO/Open Graph por tienda y producto.
- Compartir + QR.
- Categorías, búsqueda y ordenamiento.
- Optimización de imágenes (Supabase transforms o `srcset`).
- Accesibilidad de modales/drawer.
- Corrección del modo oscuro.

### Fase 4 — Crecimiento

- Branding, stock/variantes, pedidos persistidos, analíticas.
- Planes/límites, onboarding, dominio personalizado.
- i18n ES/EN y, si se requiere, conversión automática de monedas.

### Fase 5 — Calidad continua

- ESLint + Prettier.
- Vitest (unidad) + Playwright (E2E).
- CI en GitHub Actions (typecheck, build, tests).
- Monitoreo de errores y performance.

---

## Decisiones

| Fecha | Decisión | Motivo |
| --- | --- | --- |
| 2026-12-04 | Usar pnpm 12.6.0 y fijarlo con `packageManager` | Coherencia con el lockfile existente y builds reproducibles |
| 2026-12-04 | Autorizar solo `esbuild` en `allowBuilds` | pnpm 12 bloquea scripts por defecto; solo se necesita ese postinstall |
| 2026-12-04 | Node 22 en Docker | Compatible con el stack y con pnpm 12 |
| 2026-12-04 | No tocar aún la lógica de negocio ni el diseño | Primero asegurar datos, auth y reproducibilidad |
| 2026-12-04 | **No hacer commit ni push sin autorización explícita** | Regla permanente del usuario |
| 2026-12-04 | Una moneda por tienda, COP por defecto, sin conversión FX | Simple y suficiente para el mercado inicial |
| 2026-12-04 | i18n ES/EN en fase posterior | No mezclar internacionalización con la base funcional |

---

## Pendientes y preguntas para el usuario

1. **Acceso a Supabase:** ¿puedes exportar el esquema SQL actual (tablas, triggers y políticas RLS) o darnos acceso al proyecto para generarlo? Es el insumo de la Fase 1.
2. **Mercado:** Colombia/COP confirmado como base. La selección de moneda por tienda ya está implementada; ¿se necesitará conversión automática FX más adelante?
3. **Regla de negocio:** ¿el límite de 15 productos es definitivo? ¿Habrá planes de pago?
4. **Pedidos:** ¿solo WhatsApp o quieres guardar historial de pedidos en la base de datos?
5. **Deploy:** ¿dónde se desplegará (Docker, Railway, Fly.io, Vercel, VPS)?
6. **Marca:** ¿hay logo, colores o identidad visual definida para reemplazar placeholders?
7. **Diseño:** ¿mantener la estética actual (verde/blanco) o rediseñar?
8. **i18n:** ¿el idioma será por tienda, por usuario o global? ¿ES/EN solamente?
9. **Gumroad:** definir licencia, precio, empaquetado y documentación de venta del código.

---

## Plantilla para nuevas entradas

```markdown
### YYYY-MM-DD — Sesión NN: título breve

**Objetivo:**

**Contexto / hallazgos:**

**Acciones realizadas:**
1.

**Archivos tocados:**
| Archivo | Cambio |
| --- | --- |
|  |  |

**Verificación:**
- `pnpm typecheck`:
- `pnpm build`:
- Pruebas manuales:

**Decisiones:**

**Pendientes:**
```

---

_Fin del historial archivado. Las nuevas sesiones se registran en `bitacora.md`; este archivo no se edita salvo para archivar bloques nuevos._
