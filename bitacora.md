# Bitácora — CatalogoYa

> Memoria activa del proyecto, ligera para no saturar contexto.
> El historial completo (Sesiones 01–08, roadmap y decisiones antiguas) vive en `bitacora-historial.md`.
> Última actualización: 2026-12-06

## Arquitectura y stack

- React Router 7.10.1 (SSR), React 19.2.3, TypeScript 5.9, Tailwind CSS 4, pnpm 12.6.0 (fijado en `package.json`).
- Despliegue en **Cloudflare Workers + Static Assets** con `@cloudflare/vite-plugin`: `build/server` es el Worker y `build/client` los estáticos; `wrangler.jsonc` define el proyecto y `public/_headers` las cabeceras/caché de los estáticos.
- Supabase: Auth email con PKCE y `token_hash`, Postgres y Storage (bucket público `products`).
- Sesión SSR con `@supabase/ssr` por cookies (`supabase.server.ts`); el admin usa cliente browser (`supabase.ts`).
- Tablas: `profiles` (id, slug, store_name, whatsapp, currency) y `products` (id, user_id, name, price, description, images text[], image_url, created_at).
- `profiles.whatsapp` se guarda en E.164 (`+573001234567`); los números antiguos de 10 dígitos se leen como Colombia. `libphonenumber-js` resuelve países, formato y validación.
- Rutas clave: `/` landing oscura, `/login`, `/admin` (guard de servidor), `/auth/callback` (PKCE + `verifyOtp`), `/:slug` tienda pública.
- Estilos: landing y login oscuros con acento esmeralda (`--accent-primary: #22c55e`); admin claro y limpio con esmeralda; `color-scheme: light`; iconos con `lucide-react`. La imagen para estados se genera con Canvas nativo en `app/lib/state-image.ts`. La tienda pública usa una estética "boutique editorial" cálida (crema, verde tinta y lima) con variables CSS centralizadas en `app/lib/store-theme.ts`, preparadas para personalización por tienda en un plan de pago.
- Verificación obligatoria al cerrar cada sesión: `pnpm typecheck` y `pnpm build` sin errores.

## Reglas de seguridad

1. **Nunca hacer `commit` ni `push` sin instrucción explícita del usuario.**
2. **No modificar ni borrar datos reales de Supabase** (cuentas o tiendas en producción): sin migraciones, sin SQL destructivo y sin pruebas sobre la tienda real del usuario.
3. No pedir ni usar contraseñas personales ni `service_role` keys; nunca almacenar credenciales.
4. No borrar trabajo del usuario sin investigarlo antes.
5. Registrar decisiones importantes y actualizar esta bitácora al final de cada sesión.

## Estado actual

- ✅ Funciona: landing oscura (Navbar/Hero), login/registro unificados, guard SSR en `/admin`, callback PKCE, multi-moneda base (COP por defecto), carrito por tienda, edición de imágenes, typecheck y build limpios.
- ✅ Tienda pública rediseñada ("boutique editorial"): header sticky con monograma y carrito, hero tipográfico con producto destacado aleatorio por entrada y botón "Otra pieza", titular que se autoajusta según la palabra más larga con unidades de contenedor (`cqi`) y sin cortes raros; cuadrícula completa con todos los productos (2 columnas en móvil y 3 en escritorio), tarjetas sin cajas duras, detalle de producto como bottom sheet en móvil y panel dividido en escritorio, carrito flotante tipo píldora y drawer/hoja inferior. Las fotos con fondo blanco se integran con `mix-blend-multiply`; si una imagen falla, se muestra un placeholder con las iniciales. Paleta y radios centralizados en `app/lib/store-theme.ts` para futura personalización (colores/logo). Probado en `/gato` (4 productos reales) a 390, 1024 y 1440 px, con rotación aleatoria y flujo automatizado de agregar, cambiar cantidad y vaciar carrito sin errores de consola. El caso de tienda vacía se verificó en `/yupi`. Sin scroll horizontal en móvil (360–412 px): el glow del hero usaba `-right-6` sobre un padding de 16 px y desbordaba 8 px; se ajustó a `-right-4 sm:-right-6`, columnas del hero en `minmax(0, …)` y `overflow-x: clip` global en `html, body`.
- ✅ Admin rediseñado: navegación en tres secciones, tema claro esmeralda, Lucide; Productos con cuadrícula, modal y acciones; Compartir con enlace + copiar, WhatsApp y generador de imagen para Estados (1080×1920) con Web Share API y fallback de descarga/copia; Configuración con formulario y feedback inline.
- ✅ **Internacionalización de contacto:** `PhoneInput` con selector de país (Colombia primero y por defecto, luego Latinoamérica/US/España y todos los países), ejemplo local, validación en vivo y pegado de números internacionales. Se guarda E.164; `buildWhatsAppUrl` conserva el indicativo de cada país y solo asume +57 para los 10 dígitos legados. Monedas ampliadas a Latinoamérica y divisas globales principales.
- ✅ **Email de confirmación:** `/auth/callback` ahora verifica `token_hash` con `verifyOtp` (además del `code` PKCE), por lo que el enlace puede abrirse en otro dispositivo. Registro con mensaje claro, aviso de spam y botón para reenviar el correo. Plantilla de marca lista en `docs/supabase/confirm-signup.html` y guía en `docs/supabase-auth.md`.
- ✅ **Migración a Cloudflare Workers + Static Assets:** entry SSR con Web Streams (`entry.server.tsx`), `workers/app.ts`, `wrangler.jsonc`, CSP con nonce y cabeceras de seguridad, `_headers` para estáticos, fuentes e imágenes autoalojadas y IDs de imágenes con UUID. Verificado con `pnpm typecheck`, `pnpm build`, `wrangler deploy --dry-run` y preview local en el runtime de Workers.
- 🟡 **Pendiente en Supabase (no se puede cambiar desde el repo):** Site URL de producción (dominio de Cloudflare), Redirect URLs y plantilla “Confirm signup”. Sin ese paso, los correos antiguos seguirán llegando con el texto genérico y/o apuntando a un dominio antiguo.
- 🟡 Pendientes técnicos: endurecer Storage (ownership de carpeta, límites), pruebas cruzadas con dos usuarios y prueba real del correo con SMTP de producción.

## Próximo paso

1. **Aplicar la configuración de Supabase** siguiendo `docs/supabase-auth.md` y probar un registro nuevo en `https://tu-dominio.com/login`: el correo debe decir CatalogoYa y terminar en `/admin` del mismo dominio.
2. **Probar teléfonos internacionales** en `/admin` → Configuración: Colombia por defecto, Perú (+51) y otro país; verificar que el checkout abra `wa.me/<indicativo><numero>` correcto.
3. Revisar el rediseño de la tienda en `/gato` desde un celular real y probar “Compartir como estado” con fotos reales.
4. Pendientes técnicos sin fecha: endurecer Storage, pruebas cruzadas con dos usuarios y SMTP transaccional para producción.
