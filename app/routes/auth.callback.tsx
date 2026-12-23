import { LoaderCircle } from "lucide-react";
import { redirect } from "react-router";
import type { EmailOtpType } from "@supabase/supabase-js";
import { Brand } from "~/components/Brand";
import { applyNoStoreHeaders } from "~/lib/cache";
import { createSupabaseServerClient } from "~/lib/supabase.server";
import type { Route } from "./+types/auth.callback";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const authError = url.searchParams.get("error_description");
  const next = url.searchParams.get("next");
  const isResetFlow = next === "reset";
  // Solo se permite el destino local usado por el flujo de recuperación.
  const successRedirect = isResetFlow ? "/login?modo=nueva-clave" : "/admin";
  const failureRedirect = isResetFlow
    ? "/login?modo=recuperar&error=reset-link"
    : "/login?error=google";
  const { supabase, headers } = createSupabaseServerClient(request);

  applyNoStoreHeaders(headers);
  // Supabase devuelve código/token en la URL. Evita que el navegador lo filtre
  // como Referer al redirigir a /admin o /login.
  headers.set("Referrer-Policy", "no-referrer");

  if (authError) {
    console.error("Supabase rechazó el flujo de autenticación:", authError);
  }

  // Flujo PKCE: Google OAuth y recuperación de contraseña vuelven con un code.
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      throw redirect(successRedirect, { headers });
    }

    console.error("No se pudo completar la sesión PKCE:", error.message);
  }

  // token_hash: respaldo para enlaces de recuperación abiertos en otro dispositivo.
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });

    if (!error) {
      throw redirect(successRedirect, { headers });
    }

    console.error("No se pudo verificar el token del correo:", error.message);
  }

  throw redirect(failureRedirect, { headers });
}

export default function AuthCallback() {
  return (
    <main className="callback-page">
      <Brand />
      <div className="callback-page__content" role="status" aria-live="polite">
        <LoaderCircle className="auth-spinner" aria-hidden="true" />
        <h1>Un momento.</h1>
        <p>Estamos validando tu acceso y preparando tu catálogo.</p>
      </div>
    </main>
  );
}
