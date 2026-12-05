# Bitácora — CatalogoYa

> Memoria activa del proyecto, ligera para no saturar contexto.
> El historial completo (Sesiones 01–07, roadmap y decisiones antiguas) vive en `bitacora-historial.md`.
> Última actualización: 2026-12-04

## Arquitectura y stack

- React Router 7.10.1 (SSR), React 19.2.3, TypeScript 5.9, Tailwind CSS 4, pnpm 12.6.0 (fijado en `package.json`).
- Supabase: Auth email con PKCE, Postgres y Storage (bucket público `products`).
- Sesión SSR con `@supabase/ssr` por cookies (`supabase.server.ts`); el admin usa cliente browser (`supabase.ts`).
- Tablas: `profiles` (id, slug, store_name, whatsapp, currency) y `products` (id, user_id, name, price, description, images text[], image_url, created_at).
- Rutas clave: `/` landing oscura, `/login`, `/admin` (guard de servidor), `/auth/callback` (PKCE), `/:slug` tienda pública.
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
- ✅ Tienda pública rediseñada ("boutique editorial"): header sticky con monograma y carrito, hero tipográfico con producto destacado aleatorio por entrada y botón "Otra pieza", titular que se autoajusta según la palabra más larga con unidades de contenedor (`cqi`) y sin cortes raros; cuadrícula completa con todos los productos (2 columnas en móvil y 3 en escritorio), tarjetas sin cajas duras, detalle de producto como bottom sheet en móvil y panel dividido en escritorio, carrito flotante tipo píldora y drawer/hoja inferior. Las fotos con fondo blanco se integran con `mix-blend-multiply`; si una imagen falla, se muestra un placeholder con las iniciales. Paleta y radios centralizados en `app/lib/store-theme.ts` para futura personalización (colores/logo). Probado en `/gato` (4 productos reales) a 390, 1024 y 1440 px, con rotación aleatoria y flujo automatizado de agregar, cambiar cantidad y vaciar carrito sin errores de consola. El caso de tienda vacía se verificó en `/yupi`.
- 🚧 En construcción: rediseño del admin por fases. **Fases 1–3 implementadas**: navegación en tres secciones, tema claro esmeralda, Lucide; Productos con cuadrícula primero, botón "+ Agregar producto", modal y acciones Ver/Editar/Eliminar; Compartir con enlace + copiar, botón "Compartir catálogo por WhatsApp" con mensaje prearmado; Configuración con formulario en grid, vista previa del enlace y feedback inline al guardar. **"Compartir como estado" implementado**: selección de hasta 4 productos, imagen 1080×1920 generada con Canvas (foto, nombre, precio, tienda y enlace), vista previa, texto sugerido editable, botón principal **"Compartir en Estados"** con Web Share API + copia automática del texto, fallback directo **Descargar imagen / Copiar texto** cuando no hay soporte de archivos, y guía visual de 2 pasos. Verificado visualmente con 1–4 productos; sin cambios en la lógica de datos. Pendiente: prueba con fotos reales de Supabase y share en un celular.
- 🟡 Pendiente mayor: probar confirmación de email real, endurecer Storage (ownership de carpeta, límites) y pruebas cruzadas con dos usuarios.

## Próximo paso

1. **Revisar el rediseño de la tienda en `/gato`** desde un celular real y ajustar copy, tamaños o fotos si el usuario lo pide.
2. **Diseñar la personalización de tienda** (colores, logo y portada) para un futuro plan de pago; la base ya está en `app/lib/store-theme.ts` y el prop `theme` de `CatalogPage`.
3. **Probar "Compartir como estado"** en `http://localhost:5173/admin` con productos y fotos reales de Supabase, y validar el menú nativo de compartir en un celular.
4. Pendientes técnicos sin fecha: endurecer Storage (ownership de carpeta, límites), pruebas cruzadas con dos usuarios y confirmación real de email.
