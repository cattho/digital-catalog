import { useState, type FormEvent } from "react";
import { Link, useSearchParams, useNavigate } from "react-router";
import { NO_STORE_HEADERS } from "~/lib/cache";
import { supabase } from "~/lib/supabase";
import type { Route } from "./+types/login";

// 1. Meta datos para el título de la pestaña
export function meta({}: Route.MetaArgs) {
  return [{ title: "Iniciar Sesión - Catalogo Digital" }];
}

export function headers() {
  return { ...NO_STORE_HEADERS };
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function normalizeSlug(value: string) {
  return value.trim().toLowerCase();
}

function getSlugError(slug: string) {
  if (!slug) return "Debes elegir una URL para tu tienda.";
  if (slug.length < 3) return "La URL debe tener al menos 3 caracteres.";
  if (slug.length > 40) return "La URL no puede superar 40 caracteres.";
  if (!SLUG_REGEX.test(slug)) {
    return "La URL solo puede tener minúsculas, números y guiones (sin espacios ni guiones al inicio o al final).";
  }
  return null;
}

function friendlyAuthError(message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes("already registered")) {
    return "Ya existe una cuenta con este correo. Inicia sesión.";
  }
  if (normalized.includes("invalid login credentials")) {
    return "Correo o contraseña incorrectos.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Confirma tu correo antes de iniciar sesión.";
  }
  if (
    normalized.includes("profiles_slug_key") ||
    normalized.includes("duplicate key")
  ) {
    return "Esa URL ya está en uso. Elige otra.";
  }
  if (normalized.includes("password should be at least")) {
    return "La contraseña debe tener al menos 6 caracteres.";
  }
  if (
    normalized.includes("for security purposes") ||
    normalized.includes("rate limit") ||
    normalized.includes("too many requests")
  ) {
    return "Espera un momento antes de solicitar otro correo.";
  }

  return message;
}

// 2. Componente principal (CLIENT SIDE ONLY)
export default function Login() {
  const [params] = useSearchParams();
  const navigate = useNavigate(); // Usamos esto para redirigir más rápido

  const success = params.get("success");
  const authError = params.get("error");

  // Estados
  const [isSignUp, setIsSignUp] = useState(false);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false); // Nuevo estado para bloqueo de botón
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleAuth = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");
    setPendingEmail(null);
    setResendFeedback(null);
    setIsLoading(true); // Activamos carga

    const formData = new FormData(e.currentTarget);
    const email = (formData.get("email") as string).trim();
    const password = formData.get("password") as string;
    const slug = normalizeSlug((formData.get("slug") as string) || "");

    try {
      if (isSignUp) {
        // --- LÓGICA DE REGISTRO ---
        const slugError = getSlugError(slug);
        if (slugError) throw new Error(slugError);

        // La política RLS de profiles permite lectura pública, así que
        // podemos avisar antes de crear la cuenta si el slug ya existe.
        const { data: existingProfile, error: slugCheckError } = await supabase
          .from("profiles")
          .select("id")
          .eq("slug", slug)
          .maybeSingle();

        if (slugCheckError) {
          throw new Error(
            "No pudimos verificar la disponibilidad de la URL. Intenta de nuevo.",
          );
        }
        if (existingProfile) {
          throw new Error("Esa URL ya está en uso. Elige otra.");
        }

        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              slug,
              store_name: "Mi Tienda",
              currency: "COP",
            },
          },
        });

        if (error) throw error;

        setPendingEmail(email);
        setMessage(
          `Cuenta creada. Enviamos un correo de confirmación a ${email}. Si no lo ves en unos minutos, revisa la carpeta de spam.`,
        );
        setIsSignUp(false);
      } else {
        // --- LÓGICA DE LOGIN ---
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        // Login exitoso: Redirigir al admin
        navigate("/admin");
      }
    } catch (error) {
      setMessage(
        friendlyAuthError(
          error instanceof Error
            ? error.message
            : "Ocurrió un error inesperado",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!pendingEmail || isResending) return;

    setIsResending(true);
    setResendFeedback(null);

    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: pendingEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) throw error;

      setResendFeedback({
        type: "success",
        message:
          "Correo reenviado. Revisa tu bandeja de entrada y la carpeta de spam.",
      });
    } catch (error) {
      setResendFeedback({
        type: "error",
        message: friendlyAuthError(
          error instanceof Error
            ? error.message
            : "No se pudo reenviar el correo.",
        ),
      });
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[var(--bg-dark)] font-sans text-[var(--text-primary)]">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(135deg,var(--bg-gradient-end)_0%,var(--bg-dark)_58%)]"
      />
      <div
        aria-hidden="true"
        className="absolute -left-40 -top-40 h-[550px] w-[550px] rounded-full bg-emerald-600/20 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="absolute -right-40 top-20 h-[500px] w-[500px] rounded-full bg-green-500/10 blur-[140px]"
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8 sm:py-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-xl text-lg font-bold tracking-tight text-white outline-none focus-visible:ring-2 focus-visible:ring-green-400 focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--bg-dark)] sm:text-xl"
            aria-label="CatalogoYa, ir al inicio"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-lg font-black text-emerald-950 shadow-lg shadow-emerald-950/20">
              C
            </span>
            CatalogoYa
          </Link>

          <Link
            to="/"
            className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white/65 backdrop-blur-md transition hover:bg-white/10 hover:text-white sm:px-4 sm:text-sm"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Volver<span className="hidden sm:inline"> al inicio</span>
          </Link>
        </header>

        <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_460px] lg:gap-20 lg:py-12">
          <section className="hidden max-w-xl lg:block">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-emerald-200">
              <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]"></span>
              Tu negocio, siempre contigo
            </div>

            <h1 className="mt-7 text-5xl font-extrabold leading-[1.08] tracking-[-0.04em] text-white xl:text-6xl">
              Tu próximo pedido puede llegar por{" "}
              <span className="bg-gradient-to-r from-green-300 to-[var(--accent-primary)] bg-clip-text text-transparent">
                WhatsApp
              </span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-[var(--text-secondary)]">
              Administra tu catálogo, comparte tu enlace y recibe pedidos
              directamente en tu WhatsApp.
            </p>

            <ul className="mt-8 space-y-4">
              {[
                "Tu catálogo digital listo en segundos",
                "Pedidos directos, sin intermediarios",
                "0% de comisiones por venta",
              ].map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-center gap-3 text-sm font-medium text-white/75"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-green-300/20 bg-green-400/10 text-green-300">
                    <svg
                      className="h-3.5 w-3.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2.5"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </span>
                  {benefit}
                </li>
              ))}
            </ul>

            <div className="mt-10 flex max-w-sm items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-4 shadow-2xl shadow-black/20 backdrop-blur-xl">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-primary)] text-emerald-950 shadow-lg shadow-green-950/20">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-green-300">
                  Nuevo pedido recibido
                </p>
                <p className="mt-1 text-sm font-bold text-white">
                  2x Combo — $45.000
                </p>
                <p className="mt-1 text-xs text-white/40">
                  Listo para responder por WhatsApp
                </p>
              </div>
            </div>
          </section>

          <section className="mx-auto w-full max-w-md lg:mx-0 lg:justify-self-end">
            <div className="rounded-[2rem] border border-white/10 bg-[#0d141f] p-6 shadow-[0_30px_100px_-30px_rgba(0,0,0,0.85)] ring-1 ring-white/5 sm:p-8">
              {/* Encabezado */}
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-green-300">
                  {isSignUp ? "Empieza hoy" : "Tu panel te espera"}
                </p>
                <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-white">
                  {isSignUp ? "Crea tu tienda gratis" : "Bienvenido de nuevo"}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-white/50">
                  {isSignUp
                    ? "Empieza a vender por WhatsApp en segundos"
                    : "Ingresa tus credenciales para administrar tu catálogo"}
                </p>
              </div>

              {/* Mensajes de éxito o error */}
              {success && (
                <div
                  role="status"
                  className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm font-medium text-emerald-200"
                >
                  Registro exitoso. Por favor inicia sesión.
                </div>
              )}

              {authError === "email-confirmation" && (
                <div
                  role="alert"
                  className="mt-6 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm font-medium text-red-200"
                >
                  El enlace de confirmación no es válido o expiró. Vuelve a
                  intentarlo.
                </div>
              )}

              {message && (
                <div
                  role={pendingEmail ? "status" : "alert"}
                  className={`mt-6 rounded-xl border p-4 text-sm font-medium ${
                    pendingEmail
                      ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-200"
                      : "border-red-400/20 bg-red-400/10 text-red-200"
                  }`}
                >
                  <p>{message}</p>

                  {pendingEmail && (
                    <div className="mt-3 border-t border-emerald-300/20 pt-3">
                      <button
                        type="button"
                        onClick={handleResendConfirmation}
                        disabled={isResending}
                        className="text-xs font-bold text-emerald-100 underline underline-offset-2 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isResending
                          ? "Enviando..."
                          : "Reenviar correo de confirmación"}
                      </button>

                      {resendFeedback && (
                        <p
                          role={
                            resendFeedback.type === "success"
                              ? "status"
                              : "alert"
                          }
                          className={`mt-2 text-xs ${
                            resendFeedback.type === "success"
                              ? "text-emerald-200/80"
                              : "text-red-200"
                          }`}
                        >
                          {resendFeedback.message}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Formulario */}
              <form className="mt-8 space-y-5" onSubmit={handleAuth}>
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="email"
                      className="mb-1.5 block text-sm font-medium text-white/75"
                    >
                      Correo electrónico
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      disabled={isLoading}
                      className="block w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-green-400/60 focus:bg-black/30 focus:ring-4 focus:ring-green-400/10 disabled:opacity-50"
                      placeholder="ejemplo@correo.com"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="password"
                      className="mb-1.5 block text-sm font-medium text-white/75"
                    >
                      Contraseña
                    </label>
                    <input
                      id="password"
                      name="password"
                      type="password"
                      required
                      minLength={6}
                      disabled={isLoading}
                      autoComplete={isSignUp ? "new-password" : "current-password"}
                      className="block w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-green-400/60 focus:bg-black/30 focus:ring-4 focus:ring-green-400/10 disabled:opacity-50"
                      placeholder="••••••••"
                    />
                  </div>

                  {isSignUp && (
                    <div>
                      <label
                        htmlFor="slug"
                        className="mb-1.5 block text-sm font-medium text-white/75"
                      >
                        URL de tu tienda
                      </label>
                      <div className="flex items-center rounded-xl border border-white/10 bg-black/20 px-3 transition focus-within:border-green-400/60 focus-within:bg-black/30 focus-within:ring-4 focus-within:ring-green-400/10">
                        <span className="shrink-0 select-none text-sm font-semibold text-green-300">
                          /
                        </span>
                        <input
                          id="slug"
                          name="slug"
                          type="text"
                          required
                          minLength={3}
                          maxLength={40}
                          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                          title="Solo minúsculas, números y guiones. No puede iniciar ni terminar con guion."
                          disabled={isLoading}
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          onInput={(e) => {
                            e.currentTarget.value =
                              e.currentTarget.value.toLowerCase();
                          }}
                          className="block w-full border-0 bg-transparent py-3 pl-1.5 text-sm text-white outline-none placeholder:text-white/25 focus:ring-0 disabled:opacity-50"
                          placeholder="mi-negocio"
                        />
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-white/35">
                        Solo minúsculas, números y guiones. Ej: mi-negocio.
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="group relative flex w-full justify-center rounded-full bg-[var(--accent-primary)] px-4 py-3.5 text-sm font-bold text-emerald-950 shadow-[0_14px_40px_-12px_rgba(34,197,94,0.6)] outline-none transition hover:-translate-y-0.5 hover:bg-green-400 focus-visible:ring-2 focus-visible:ring-green-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d141f] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2">
                        <svg
                          className="h-5 w-5 animate-spin text-emerald-950"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        Procesando...
                      </span>
                    ) : isSignUp ? (
                      "Crear Cuenta"
                    ) : (
                      "Iniciar Sesión"
                    )}
                  </button>
                  <p className="mt-3 text-center text-[11px] font-medium text-white/35">
                    {isSignUp
                      ? "Sin tarjeta · Listo en segundos"
                      : "Acceso seguro a tu catálogo"}
                  </p>
                </div>
              </form>

              <div className="mt-6 border-t border-white/10 pt-5 text-center">
                <button
                  type="button"
                  className="rounded-lg text-sm font-medium text-white/45 outline-none transition hover:text-green-300 focus-visible:ring-2 focus-visible:ring-green-400"
                  onClick={() => {
                    setIsSignUp(!isSignUp);
                    setMessage("");
                    setPendingEmail(null);
                    setResendFeedback(null);
                  }}
                >
                  {isSignUp
                    ? "¿Ya tienes cuenta? Inicia sesión aquí"
                    : "¿No tienes cuenta? Regístrate gratis"}
                </button>
              </div>
            </div>
          </section>
        </main>

        <footer className="px-5 py-6 text-center text-xs text-white/25">
          © {new Date().getFullYear()} CatalogoYa. Plataforma segura.
        </footer>
      </div>
    </div>
  );
}
