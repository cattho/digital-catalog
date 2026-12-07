# CatalogoYa

Catálogo digital para pequeños negocios: cada tienda tiene su propia URL pública, administra sus productos y recibe pedidos por WhatsApp.

## Características

- Catálogo público por tienda en `/:slug`.
- Carrito de compras y checkout por WhatsApp.
- Panel de administración de productos y perfil de tienda.
- Moneda configurable por tienda (COP por defecto; sin conversión automática de divisas).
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

El registro usa confirmación por email y el callback acepta `code` (PKCE) o `token_hash`. En **Authentication → URL Configuration**:

- **Site URL:** `https://tu-dominio.com` (o tu dominio público de producción).
- **Additional Redirect URLs:**
  - `https://tu-dominio.com/auth/callback`
  - `https://tu-dominio.com/auth/callback?next=reset` (recuperación de contraseña)
  - `https://digital-catalog.<tu-subdominio>.workers.dev/auth/callback` (si usas la URL `workers.dev`)
  - `https://digital-catalog.<tu-subdominio>.workers.dev/auth/callback?next=reset`
  - `http://localhost:5173/auth/callback`
  - `http://localhost:5173/auth/callback?next=reset` (desarrollo con `pnpm dev`)

`emailRedirectTo` se construye con `window.location.origin`, así que cada entorno usa su propio dominio siempre que esté permitido en la lista. Si falta, Supabase cae al Site URL; por eso los enlaces podían terminar en un dominio antiguo.

Personaliza la plantilla **Confirm signup** para que el correo diga CatalogoYa y use el flujo `token_hash`. La guía paso a paso, el HTML listo para pegar y las recomendaciones de SMTP están en [`docs/supabase-auth.md`](./docs/supabase-auth.md).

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
├── components/        # UI del catálogo público y admin
├── lib/               # Supabase, carrito, formato de dinero, WhatsApp
├── routes/            # landing, login, callback Auth, admin y tienda pública (:slug)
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
wrangler.jsonc         # Configuración de Cloudflare Workers
```

## Modelo de datos esperado en Supabase

El código actual consulta estas tablas (falta versionar el esquema y las políticas RLS en el repositorio):

- `profiles`: `id` (uuid, FK a `auth.users`), `slug`, `store_name`, `whatsapp`, `currency`.
  - `whatsapp` se guarda en E.164 (`+573001234567`); los números antiguos de 10 dígitos se interpretan como Colombia para mantener compatibilidad.
- `products`: `id`, `user_id`, `name`, `price`, `description`, `images` (`text[]`), `image_url`, `created_at`.

Además se usa el bucket público `products` de Supabase Storage.

> **Seguridad:** `/admin` valida al usuario en el servidor mediante `@supabase/ssr` y conserva el guard del cliente. La separación real de datos depende de las políticas RLS de Supabase. Las políticas actuales ya fueron inspeccionadas; el endurecimiento de Storage y las pruebas cruzadas con dos usuarios siguen documentados en `bitacora.md`.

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

## Estado del proyecto

El detalle de avances, hallazgos y próximos pasos se mantiene en [`bitacora.md`](./bitacora.md).
