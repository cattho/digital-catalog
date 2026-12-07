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
  // Solo se permite el destino local usado por el flujo de recuperación.
  const successRedirect = next === "reset" ? "/login?modo=nueva-clave" : "/admin";
  const { supabase, headers } = createSupabaseServerClient(request);

  applyNoStoreHeaders(headers);
  // El enlace de Supabase trae el token en la URL. Evita que el navegador
  // lo filtre como Referer al redirigir a /admin o /login.
  headers.set("Referrer-Policy", "no-referrer");

  if (authError) {
    console.error("Supabase rechazó el enlace de confirmación:", authError);
  }

  // Flujo PKCE: el enlace de confirmación vuelve con un código.
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      throw redirect(successRedirect, { headers });
    }

    console.error("No se pudo confirmar la sesión PKCE:", error.message);
  }

  // Flujo token_hash: funciona aunque el correo se abra en otro dispositivo.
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

  throw redirect("/login?error=email-confirmation", { headers });
}

export default function AuthCallback() {
  return (
    <main className="callback-page">
      <Brand />
      <div className="callback-page__content" role="status" aria-live="polite">
        <LoaderCircle className="auth-spinner" aria-hidden="true" />
        <h1>Un momento.</h1>
        <p>Estamos confirmando tu acceso y preparando tu catálogo.</p>
      </div>
    </main>
  );
}
