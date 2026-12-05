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
- **pnpm 12** como gestor de paquetes

## Requisitos

- Node.js 20 o superior
- pnpm 12 (`npm install -g pnpm@12`)

## Instalación

```bash
pnpm install
```

> pnpm 12 bloquea los scripts de instalación por seguridad. El proyecto ya autoriza `esbuild` en `pnpm-workspace.yaml` mediante `allowBuilds`.

## Variables de entorno

Copia `.env.example` a `.env` y completa los valores:

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu_anon_key
```

Las variables `VITE_*` se incrustan en el bundle durante el build, por lo que también deben estar disponibles al compilar para producción.

### Configuración de Supabase Auth

El registro usa confirmación por email y el callback acepta `code` (PKCE) o `token_hash`. En **Authentication → URL Configuration**:

- **Site URL:** `https://digital-catalog-one.vercel.app` (o tu dominio público de producción).
- **Additional Redirect URLs:**
  - `https://digital-catalog-one.vercel.app/auth/callback`
  - `http://localhost:5173/auth/callback` (desarrollo con `pnpm dev`)
  - `http://localhost:3000/auth/callback` (opcional, `pnpm start`)

`emailRedirectTo` se construye con `window.location.origin`, así que cada entorno usa su propio dominio siempre que esté permitido en la lista. Si falta, Supabase cae al Site URL; por eso los enlaces podían terminar en `localhost:3000`.

Personaliza la plantilla **Confirm signup** para que el correo diga CatalogoYa y use el flujo `token_hash`. La guía paso a paso, el HTML listo para pegar y las recomendaciones de SMTP están en [`docs/supabase-auth.md`](./docs/supabase-auth.md).

No se necesita una `service_role` key en la aplicación.

## Scripts

| Comando | Descripción |
| --- | --- |
| `pnpm dev` | Servidor de desarrollo con HMR (`http://localhost:5173`) |
| `pnpm build` | Build de producción |
| `pnpm start` | Sirve el build de producción (`http://localhost:3000`) |
| `pnpm typecheck` | Genera tipos de rutas y ejecuta TypeScript |

## Estructura

```text
app/
├── components/        # UI del catálogo público y admin
├── lib/               # Supabase, carrito, formato de dinero, WhatsApp
├── routes/            # landing, login, callback Auth, admin y tienda pública (:slug)
├── types/             # Tipos compartidos
├── app.css            # Tailwind y tokens de tema
├── root.tsx           # Layout raíz
└── routes.ts          # Definición de rutas
```

## Modelo de datos esperado en Supabase

El código actual consulta estas tablas (falta versionar el esquema y las políticas RLS en el repositorio):

- `profiles`: `id` (uuid, FK a `auth.users`), `slug`, `store_name`, `whatsapp`, `currency`.
  - `whatsapp` se guarda en E.164 (`+573001234567`); los números antiguos de 10 dígitos se interpretan como Colombia para mantener compatibilidad.
- `products`: `id`, `user_id`, `name`, `price`, `description`, `images` (`text[]`), `image_url`, `created_at`.

Además se usa el bucket público `products` de Supabase Storage.

> **Seguridad:** `/admin` valida al usuario en el servidor mediante `@supabase/ssr` y conserva el guard del cliente. La separación real de datos depende de las políticas RLS de Supabase. Las políticas actuales ya fueron inspeccionadas; el endurecimiento de Storage y las pruebas cruzadas con dos usuarios siguen documentados en `bitacora.md`.

## Deploy con Docker

```bash
docker build \
  --build-arg VITE_SUPABASE_URL=https://tu-proyecto.supabase.co \
  --build-arg VITE_SUPABASE_ANON_KEY=tu_anon_key \
  -t catalogo .

docker run -p 3000:3000 catalogo
```

## Estado del proyecto

El detalle de avances, hallazgos y próximos pasos se mantiene en [`bitacora.md`](./bitacora.md).
