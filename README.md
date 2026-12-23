# CatalogoYa

Catálogo digital para pequeños negocios: cada tienda tiene su propia URL pública, administra sus productos y recibe pedidos por WhatsApp.

## Características

- Catálogo público por tienda en `/:slug`.
- Carrito de compras y checkout por WhatsApp.
- Galería de hasta 5 fotos por producto, con portada, miniaturas y navegación táctil/teclado.
- Panel de administración de productos y perfil de tienda.
- Moneda configurable por tienda (COP por defecto; sin conversión automática de divisas).
- Páginas de privacidad, términos y cookies, con aceptación versionada en el registro.
- Base preparada para internacionalización ES/EN en una fase posterior.

## Stack

- **React Router 7** (SSR) + **React 19**
- **TypeScript**
- **Tailwind CSS 4**
- **Supabase** (Auth, Postgres y Storage)
- **Cloudflare Workers + Static Assets** (despliegue)
- **pnpm 12** como gestor de paquetes

## Requisitos

- Node.js 22.12 o superior (lo exige Wrangler 4)
- pnpm 12 (`npm install -g pnpm@12`)

## Instalación

```bash
pnpm install
```

> pnpm 12 bloquea los scripts de instalación por seguridad. El proyecto ya autoriza `esbuild` y `workerd` en `pnpm-workspace.yaml` mediante `allowBuilds`.

## Variables de entorno

Crea un archivo `.env` en la raíz con los valores de tu proyecto:

```bash
# .env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu_anon_key
```

Las variables `VITE_*` se incrustan en el bundle durante el build, por lo que también deben estar disponibles al compilar para producción. En Cloudflare Workers Builds configúralas como **variables de build** (Settings → Build → Variables and secrets); el Worker no las lee en runtime.

### Configuración de Supabase Auth

El acceso funciona con **correo y contraseña sin verificación obligatoria** y con **Google OAuth**. El callback `/auth/callback` acepta `code` (PKCE) o `token_hash` y se usa para Google y para la recuperación de contraseña.

1. **Authentication → Providers → Email:** desactiva **Confirm email** para que el registro entre directo a `/admin`.
2. **Authentication → Providers → Google:** activa el proveedor con Client ID y Client Secret de Google Cloud Console. La URI de redirección en Google es `https://<tu-proyecto>.supabase.co/auth/v1/callback`.
3. **Authentication → URL Configuration:**
   - **Site URL:** `https://tu-dominio.com` (o tu dominio público de producción).
   - **Additional Redirect URLs:**
     - `https://tu-dominio.com/auth/callback`
     - `https://tu-dominio.com/auth/callback?next=reset` (recuperación de contraseña)
     - `https://digital-catalog.<tu-subdominio>.workers.dev/auth/callback` (si usas la URL `workers.dev`)
     - `https://digital-catalog.<tu-subdominio>.workers.dev/auth/callback?next=reset`
     - `http://localhost:5173/auth/callback`
     - `http://localhost:5173/auth/callback?next=reset` (desarrollo con `pnpm dev`)

`redirectTo` se construye con `window.location.origin`, así que cada entorno usa su propio dominio siempre que esté permitido en la lista. Si falta, Supabase cae al Site URL. La guía paso a paso de Google, confirmación desactivada, recuperación de contraseña y SMTP está en [`docs/supabase-auth.md`](./docs/supabase-auth.md).

No se necesita una `service_role` key en la aplicación.

## Scripts

| Comando | Descripción |
| --- | --- |
| `pnpm dev` | Servidor de desarrollo con HMR (`http://localhost:5173`) |
| `pnpm build` | Build de producción para Cloudflare Workers |
| `pnpm preview` | Build + preview local en el runtime de Workers (`http://localhost:4173`) |
| `pnpm deploy` | Build + `wrangler deploy` |
| `pnpm cf-typegen` | Genera `worker-configuration.d.ts` y los tipos de rutas |
| `pnpm typecheck` | Genera tipos y ejecuta TypeScript |

## Estructura

```text
app/
├── components/        # UI del catálogo, admin, layout legal e identidad del sitio
├── lib/               # Supabase, carrito, dinero, WhatsApp, identidad y slugs
├── routes/            # landing, login, callback Auth, admin, legales y tienda (:slug)
├── types/             # Tipos compartidos
├── app.css            # Tailwind y tokens de tema
├── entry.server.tsx   # Cabeceras de seguridad, CSP con nonce y render SSR
├── root.tsx           # Layout raíz
└── routes.ts          # Definición de rutas
public/
├── _headers           # Cabeceras y caché de los archivos estáticos
├── fonts/             # Inter e Instrument Serif autoalojadas
└── images/            # Imágenes del landing autoalojadas
workers/
└── app.ts             # Entry point del Worker
supabase/
├── schema.sql         # Esquema de referencia para un proyecto nuevo
├── security-hardening.sql # RLS/Storage para el proyecto existente
├── cleanup-legacy-policies.sql # Limpieza opcional de políticas heredadas
├── verification.sql   # Consultas de verificación (solo lectura)
└── README.md          # Cómo aplicar y probar la seguridad
wrangler.jsonc         # Configuración de Cloudflare Workers
```

## Modelo de datos y seguridad en Supabase

El esquema que espera la app está versionado en [`supabase/schema.sql`](./supabase/schema.sql), y el endurecimiento de RLS/Storage para el proyecto existente en [`supabase/security-hardening.sql`](./supabase/security-hardening.sql). Son archivos de referencia: **no se aplican automáticamente al desplegar** y deben revisarse antes de ejecutarlos. La guía de aplicación y el checklist de pruebas están en [`supabase/README.md`](./supabase/README.md).

- `profiles`: `id` (uuid, FK a `auth.users`), `slug`, `store_name`, `whatsapp`, `currency`, `created_at`.
  - `whatsapp` se guarda en E.164 (`+573001234567`); los números antiguos de 10 dígitos se interpretan como Colombia para mantener compatibilidad.
- `products`: `id`, `user_id`, `name`, `price`, `description`, `images` (`text[]`), `image_url`, `created_at`.
  - `images` guarda todas las fotos en orden de portada; `image_url` se mantiene sincronizado con la primera para compatibilidad.
- Bucket público `products` en Supabase Storage, con lectura pública y escritura autenticada solo dentro de la carpeta `<uid>/`. El bucket está limitado a 5 MB y MIME JPG/PNG/WebP.

> **Seguridad:** `/admin` valida al usuario en el servidor mediante `@supabase/ssr` y conserva el guard del cliente. La separación real de datos depende de las políticas RLS de Supabase. El endurecimiento de Storage/RLS ya está aplicado y verificado en producción, y la limpieza de las 6 políticas heredadas también se ejecutó: quedan exactamente las 17 políticas `catalogoya_*`. Falta completar los cruces con una segunda cuenta desechable y probar el SMTP de producción, según el checklist de `supabase/README.md`.

## Identidad y documentos legales

- **Producto:** CatalogoYa. **Crédito público:** “Un proyecto de cattho”.
- **Responsable:** Sebastian Giraldo (“cattho”), persona natural en Colombia.
- **Contacto público:** `cuentawowsebas@gmail.com`.
- **Rutas:** `/privacidad`, `/terminos` y `/cookies`. Los slugs `privacidad`, `terminos` y `cookies` están reservados para que ninguna tienda pueda ocultarlas.
- **Registro:** exige una casilla sin marcar de aceptación. Al crear la cuenta se guardan `legal_acceptance_version` y `legal_accepted_at` en los metadatos de Supabase Auth (sin cambios de esquema).
- **Usuarios existentes:** al entrar a `/admin` ven una ventana de aceptación una sola vez; la aceptación actualiza solo esos metadatos de Auth.
- Los textos son una base práctica y describen el funcionamiento real (Auth, RLS, Storage, carrito en `localStorage` y WhatsApp). **No constituyen una certificación legal**: conviene que un profesional en derecho colombiano los revise antes de tratarlos como definitivos.

## Deploy en Cloudflare Workers

El proyecto usa **Cloudflare Workers + Static Assets** mediante `@cloudflare/vite-plugin`. `pnpm build` genera el Worker en `build/server` y los estáticos en `build/client`; `wrangler.jsonc` define el Worker y el plugin conecta ambos en el build.

### Primera vez

```bash
pnpm exec wrangler login
pnpm deploy
```

`pnpm deploy` ejecuta el build y publica el Worker. Wrangler imprime la URL `https://digital-catalog.<tu-subdominio>.workers.dev`.

### Workers Builds (CI)

Conecta el repositorio en **Workers & Pages → Create → Workers → Connect to Git** y usa:

- **Build command:** `pnpm build`
- **Deploy command:** `pnpm exec wrangler deploy`
- **Variables de build:** `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`
- **Entorno:** `NODE_VERSION=22.12.0` (o superior) si la imagen de build usa una versión anterior

También puedes desplegar desde tu máquina con `pnpm deploy`; en ese caso las variables deben estar en `.env` al ejecutar el build.

### Cabeceras, caché y dominio

- Las respuestas SSR y `.data` reciben las cabeceras desde `app/entry.server.tsx`: CSP con nonce, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS y `Cache-Control: no-store`.
- Los archivos estáticos usan `public/_headers`: seguridad para todo el sitio y caché larga para `/assets`, `/fonts` e `/images`.
- Cloudflare termina TLS; la petición llega al Worker como HTTPS, así que HSTS y las cookies `Secure` se emiten en producción.
- Para usar un dominio propio, añádelo en **Workers → Settings → Domains & Routes** y actualiza las URLs de Supabase.
- `VITE_*` se incrusta en el bundle durante el build. No son secretos de runtime: el Worker no las lee con `env`. La `anon key` de Supabase es pública por diseño; la seguridad real depende de RLS.
