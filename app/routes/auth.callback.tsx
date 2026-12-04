import { redirect } from "react-router";
import { createSupabaseServerClient } from "~/lib/supabase.server";
import type { Route } from "./+types/auth.callback";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const { supabase, headers } = createSupabaseServerClient(request);

  headers.set("Cache-Control", "private, no-store");

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      throw redirect("/admin", { headers });
    }

    console.error("No se pudo confirmar la sesión:", error.message);
  }

  throw redirect("/login?error=email-confirmation", { headers });
}

export default function AuthCallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-dark)] px-6 text-center text-white">
      <p role="status" className="text-sm text-white/70">
        Confirmando tu cuenta…
      </p>
    </main>
  );
}
