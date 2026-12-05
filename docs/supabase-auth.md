# Supabase Auth para producción y desarrollo

La confirmación de correo necesita configuración en Supabase; **no se puede cambiar desde el código de la aplicación**. La app ya envía `emailRedirectTo` con el dominio donde estés usando el formulario y el callback acepta tanto el flujo PKCE (`code`) como `token_hash`.

## 1. URL Configuration

En Supabase Dashboard ve a **Authentication → URL Configuration**.

- **Site URL:** `https://digital-catalog-one.vercel.app`
- **Additional Redirect URLs:**
  - `https://digital-catalog-one.vercel.app/auth/callback`
  - `http://localhost:5173/auth/callback`
  - `http://localhost:3000/auth/callback` (solo si pruebas `pnpm start`)

Si cambia el dominio de Vercel o conectas un dominio propio, actualiza ambas listas. Para usuarios reales conviene que el **Site URL sea siempre el dominio público de producción**.

> **Por qué aparecía `localhost:3000`:** Supabase usa el Site URL cuando no reconoce el `emailRedirectTo`. El origen del registro debe estar permitido en Redirect URLs para que el correo vuelva al mismo entorno.

## 2. Plantilla “Confirm signup”

Ve a **Authentication → Email Templates → Confirm signup**.

- **Subject:** `Confirma tu correo para activar tu tienda en CatalogoYa`
- **Body:** copia el contenido completo de [`supabase/confirm-signup.html`](./supabase/confirm-signup.html) y guárdalo.

La plantilla usa:

- `{{ .RedirectTo }}` para respetar producción o localhost según el formulario de registro.
- `{{ .TokenHash }}` con `type=email`, verificado en `/auth/callback` con `supabase.auth.verifyOtp`.
- `{{ .SiteURL }}` como respaldo si `.RedirectTo` viene vacío.

Este flujo evita depender de la cookie PKCE del navegador donde se hizo el registro, así también funciona si la persona abre el correo en su celular.

## 3. Remitente y entregabilidad

El texto de la plantilla resuelve el “verify your email” genérico, pero el remitente también importa. El SMTP incluido por Supabase sirve para pruebas, tiene límites y puede terminar en spam. Antes de lanzar a usuarios reales:

1. Configura **Authentication → SMTP Settings** con un proveedor transaccional (Resend, Brevo, Amazon SES, Postmark, etc.).
2. Usa un remitente verificado como `CatalogoYa <no-reply@tu-dominio.com>`.
3. Verifica el dominio y sus registros SPF, DKIM y DMARC.
4. Desactiva el tracking de enlaces del proveedor si reescribe los enlaces de Supabase.

No es necesario tener dominio propio para que funcione el registro, pero sí mejora mucho que el correo se reconozca y llegue a la bandeja principal.

## 4. Prueba completa

1. Crea una cuenta nueva en `https://digital-catalog-one.vercel.app/login` con un correo que no esté registrado.
2. Debe llegar un correo con el asunto de CatalogoYa y el botón **Confirmar mi correo**.
3. Al hacer clic debe abrir `https://digital-catalog-one.vercel.app/auth/callback?...` y terminar en `/admin`.
4. Desde localhost, con `pnpm dev` en el puerto 5173, el enlace debe volver a `http://localhost:5173/auth/callback?...`.
5. Prueba también abrir el enlace en otro dispositivo: el flujo `token_hash` no depende de la sesión del navegador del registro.

Los correos que ya fueron enviados conservan el enlace antiguo. Después de cambiar la configuración, pide uno nuevo con **Reenviar correo de confirmación** o crea una cuenta nueva.

## Problemas frecuentes

| Síntoma | Causa probable | Qué revisar |
| --- | --- | --- |
| El correo manda a `localhost:3000` | Site URL antiguo o redirect no permitido | Site URL y Additional Redirect URLs |
| “Token has expired or is invalid” | Enlace ya usado/expirado o consumido por un escáner de correo | Pedir un nuevo correo; revisar tracking/seguridad del proveedor |
| Llega a spam | SMTP genérico o dominio sin autenticar | SMTP propio, SPF, DKIM y DMARC |
| “Email not confirmed” al entrar | El usuario no abrió el enlace | Reenviar correo y confirmar primero |
| Funciona en el mismo navegador, no en otro | Se sigue usando el flujo PKCE antiguo | Actualizar la plantilla a `token_hash` |
