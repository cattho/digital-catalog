import {
  createServerClient,
  parseCookieHeader,
  serializeCookieHeader,
} from "@supabase/ssr";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment variables");
}

export function createSupabaseServerClient(request: Request) {
  const headers = new Headers();
  const forwardedProtocol = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  const isSecure =
    forwardedProtocol === "https" ||
    new URL(request.url).protocol === "https:";

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookieOptions: {
      // La sesión de Supabase debe ser legible por el cliente de navegador,
      // por eso no se marca HttpOnly. Secure, SameSite y Path sí se fijan.
      path: "/",
      sameSite: "lax",
      secure: isSecure,
    },
    cookies: {
      getAll() {
        return parseCookieHeader(request.headers.get("Cookie") ?? "");
      },
      setAll(cookiesToSet, authHeaders) {
        cookiesToSet.forEach(({ name, value, options }) => {
          headers.append(
            "Set-Cookie",
            serializeCookieHeader(name, value, options),
          );
        });

        Object.entries(authHeaders).forEach(([key, value]) => {
          headers.set(key, value);
        });
      },
    },
  });

  return { supabase, headers };
}
