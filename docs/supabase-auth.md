# Supabase Auth para producción y desarrollo

CatalogoYa usa **correo y contraseña sin verificación obligatoria** y **acceso con Google** (OAuth). La recuperación de contraseña sigue enviando un enlace por correo. Parte de la configuración vive en Supabase y Google Cloud; **no se puede cambiar desde el código de la aplicación**.

## 1. Desactivar la confirmación de correo

En el Supabase Dashboard ve a **Authentication → Providers** (en algunas versiones aparece como **Sign In / Providers**) → **Email** y desactiva **Confirm email**. Guarda los cambios.

Con esa opción apagada:

- `supabase.auth.signUp` devuelve una sesión activa y la app entra directo a `/admin`.
- No se envían correos de confirmación ni hay botón de reenvío.
- Las cuentas existentes siguen funcionando igual.
- La recuperación de contraseña sigue usando el correo del usuario.

> Si dejas “Confirm email” activado, el registro mostrará un aviso para revisar el correo y el inicio de sesión responderá “Tu correo aún no está confirmado”. Esa es la señal de que falta desactivar la opción en Supabase.

## 2. Configurar el acceso con Google

El botón **Continuar con Google** aparece en `/login` y `/login?modo=registro`. La app redirige a Google y vuelve a `/auth/callback`, donde se intercambia el código PKCE por la sesión.

### 2.1 Google Cloud Console

1. Entra a [Google Cloud Console](https://console.cloud.google.com/) y crea o selecciona un proyecto.
2. Configura la pantalla de consentimiento (**APIs & Services → OAuth consent screen**): tipo *External*, nombre de la app `CatalogoYa`, correo de soporte y los scopes básicos `email`, `profile` y `openid`.
3. Ve a **APIs & Services → Credentials → Create credentials → OAuth client ID**.
4. Application type: **Web application**.
5. **Authorized JavaScript origins:**
   - `https://tu-dominio.com`
   - `http://localhost:5173` (desarrollo con `pnpm dev`)
6. **Authorized redirect URIs:**
   - `https://<tu-proyecto>.supabase.co/auth/v1/callback` (obsérvalo en Supabase; es el callback de Supabase, no el de la app)
7. Crea el cliente y copia **Client ID** y **Client Secret**.

### 2.2 Supabase Dashboard

1. Ve a **Authentication → Providers → Google** y actívalo.
2. Pega el **Client ID** y el **Client Secret** del paso anterior y guarda.
3. Revisa que **Authentication → URL Configuration** incluya las URLs de la app (sección 3).

> El **Client Secret** vive solo en Supabase. La app nunca lo usa ni necesita una `service_role` key.

### 2.3 Qué pasa al entrar con Google

- **Iniciar sesión con Google:** si la cuenta ya existe, entra a `/admin`. Si es nueva, Supabase crea el usuario; si el trigger de perfiles está activo, se crea un perfil inicial (`tienda-<8 caracteres>` / “Mi Tienda”) y el modal legal aparece si aún no hay aceptación registrada.
- **Crear tienda con Google:** en `/login?modo=registro` se validan la URL y la casilla legal antes de salir a Google. La app guarda esa intención en `localStorage` durante 1 hora; al volver, `/admin` aplica el slug, el nombre de tienda y la aceptación legal al perfil recién creado. Si el perfil no existe (trigger ausente), el formulario “Casi listo” aparece prefilled con esos datos.
- Si el usuario cancela en Google o hay un error, vuelve a `/login?error=google` con un mensaje claro.

## 3. URL Configuration

En **Authentication → URL Configuration**:

- **Site URL:** `https://tu-dominio.com` (tu dominio público de producción).
- **Additional Redirect URLs:**
  - `https://tu-dominio.com/auth/callback` (Google y recuperación)
  - `https://tu-dominio.com/auth/callback?next=reset` (recuperación de contraseña)
  - `https://digital-catalog.<tu-subdominio>.workers.dev/auth/callback` (si usas la URL `workers.dev`)
  - `https://digital-catalog.<tu-subdominio>.workers.dev/auth/callback?next=reset`
  - `http://localhost:5173/auth/callback`
  - `http://localhost:5173/auth/callback?next=reset` (desarrollo con `pnpm dev`)

La app construye `redirectTo` con `window.location.origin`, así que cada entorno usa su propio dominio siempre que esté permitido. Si falta, Supabase cae al Site URL y el acceso puede terminar en un dominio antiguo.

## 4. Remitente, SMTP y recuperación de contraseña

Con la verificación desactivada, el único correo de Auth que envía la app es el de **recuperación de contraseña** (`resetPasswordForEmail`). Para usuarios reales conviene configurar un proveedor transaccional:

1. **Authentication → SMTP Settings** con Resend, Brevo, Amazon SES, Postmark, etc.
2. Remitente verificado como `CatalogoYa <no-reply@tu-dominio.com>`.
3. Verifica el dominio y sus registros SPF, DKIM y DMARC.
4. Desactiva el tracking de enlaces si el proveedor reescribe los enlaces de Supabase.

La plantilla **Reset Password** puede conservar `{{ .ConfirmationURL }}`. El parámetro `next=reset` no es un destino abierto: `/auth/callback` solo reconoce ese valor y, en cualquier otro caso, redirige a `/admin`.

El archivo [`supabase/confirm-signup.html`](./supabase/confirm-signup.html) queda como referencia histórica de la etapa con confirmación de correo; ya no es necesario con la configuración actual.

## 5. Recuperación de contraseña

1. En `/login`, selecciona **¿Olvidaste tu contraseña?** y solicita el enlace.
2. El correo debe volver a `/auth/callback?next=reset` en el mismo entorno donde hiciste la solicitud.
3. El callback valida el código PKCE o `token_hash` y abre `/login?modo=nueva-clave`.
4. Define una contraseña diferente, de al menos 6 caracteres. Al guardarla correctamente, la aplicación abre `/admin`.
5. Si el enlace expiró o ya se usó, el callback devuelve a `/login?modo=recuperar&error=reset-link` con un aviso para pedir uno nuevo.

## 6. Prueba completa

1. Crea una cuenta nueva con correo y contraseña en `/login?modo=registro`: debe entrar directo a `/admin` sin pedir confirmación por correo.
2. Cierra sesión y vuelve a entrar con correo y contraseña.
3. En `/login`, pulsa **Continuar con Google**, autoriza con una cuenta de prueba y confirma que entra a `/admin`.
4. En `/login?modo=registro`, completa URL y casilla legal, pulsa **Continuar con Google** y verifica que el perfil queda con el slug elegido.
5. Prueba la recuperación de contraseña de la sección 5, tanto en escritorio como abriendo el enlace en otro dispositivo.
6. Repite el acceso con Google desde `http://localhost:5173` con `pnpm dev`.

## Problemas frecuentes

| Síntoma | Causa probable | Qué revisar |
| --- | --- | --- |
| El registro no entra directo a `/admin` | “Confirm email” sigue activado | Authentication → Providers → Email → Confirm email OFF |
| “El acceso con Google aún no está disponible” | Proveedor Google apagado en Supabase | Authentication → Providers → Google y credenciales |
| Google muestra `redirect_uri_mismatch` | URI de redirección incorrecta en Google Cloud | Debe ser `https://<proyecto>.supabase.co/auth/v1/callback` |
| Google vuelve a `/login?error=google` | Redirect URL no permitida, cancelación o error de Supabase | Additional Redirect URLs y logs de Auth en Supabase |
| El correo de recuperación manda a un dominio antiguo | Site URL antiguo o redirect no permitido | Site URL y Additional Redirect URLs |
| “Token has expired or is invalid” | Enlace de recuperación usado o expirado | Pedir un nuevo enlace |
| Llega a spam | SMTP genérico o dominio sin autenticar | SMTP propio, SPF, DKIM y DMARC |
| Usuario nuevo de Google sin slug propio | Perfil automático creado por el trigger | Se corrige en Configuración o usando “Crear tienda” con Google |
