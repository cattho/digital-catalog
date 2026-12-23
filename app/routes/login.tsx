import { useState, type FormEvent, type MouseEvent } from "react";
import { ArrowLeft, ArrowRight, LoaderCircle } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Brand } from "~/components/Brand";
import { CreatorCredit, LegalLinks } from "~/components/SiteIdentity";
import { NO_STORE_HEADERS } from "~/lib/cache";
import {
  clearGoogleSignupIntent,
  saveGoogleSignupIntent,
} from "~/lib/oauth-intent";
import { LEGAL_VERSION } from "~/lib/site";
import { getStoreSlugError, normalizeStoreSlug } from "~/lib/store-slug";
import { supabase } from "~/lib/supabase";
import type { Route } from "./+types/login";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Accede a tu catálogo — CatalogoYa" },
    {
      name: "description",
      content: "Ingresa a CatalogoYa o crea el catálogo digital de tu negocio.",
    },
  ];
}

export function headers() {
  return { ...NO_STORE_HEADERS };
}

type AuthMode = "sign-in" | "sign-up" | "recovery" | "reset";
type Feedback = { type: "success" | "error"; message: string };

function getAuthMode(value: string | null): AuthMode {
  if (value === "registro") return "sign-up";
  if (value === "recuperar") return "recovery";
  if (value === "nueva-clave") return "reset";
  return "sign-in";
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
    return "Tu correo aún no está confirmado. Si acabas de crear la cuenta, revisa tu bandeja de entrada.";
  }
  if (
    normalized.includes("provider is not enabled") ||
    normalized.includes("unsupported provider")
  ) {
    return "El acceso con Google aún no está disponible. Usa tu correo y contraseña.";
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
  if (normalized.includes("same password")) {
    return "La nueva contraseña debe ser diferente de la anterior.";
  }
  if (normalized.includes("auth session missing")) {
    return "El enlace de recuperación no es válido o expiró. Solicita uno nuevo.";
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

const authCopy: Record<AuthMode, { eyebrow: string; title: string; intro: string }> = {
  "sign-in": {
    eyebrow: "Tu espacio de trabajo",
    title: "Qué bueno verte.",
    intro: "Ingresa para actualizar tu catálogo y seguir recibiendo pedidos.",
  },
  "sign-up": {
    eyebrow: "Empieza a tu manera",
    title: "Crea tu tienda.",
    intro: "Unos pocos datos y tu negocio tendrá un nuevo lugar para vender.",
  },
  recovery: {
    eyebrow: "Recupera tu acceso",
    title: "Volvamos a entrar.",
    intro: "Te enviaremos un enlace seguro para restablecer tu contraseña.",
  },
  reset: {
    eyebrow: "Una contraseña nueva",
    title: "Cierra este ciclo.",
    intro: "Elige una contraseña segura para volver a administrar tu catálogo.",
  },
};

function GoogleIcon() {
  return (
    <svg
      className="auth-google__icon"
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303C33.654 32.657 29.223 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <path
        fill="#FF3D00"
        d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
      />
    </svg>
  );
}

export default function Login() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const mode = getAuthMode(params.get("modo"));
  const copy = authCopy[mode];

  const authError = params.get("error");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const busy = isLoading || isGoogleLoading;

  const resetFeedback = () => {
    setFeedback(null);
  };

  const changeMode = (nextMode: AuthMode) => {
    resetFeedback();
    const nextPath =
      nextMode === "sign-up"
        ? "/login?modo=registro"
        : nextMode === "recovery"
          ? "/login?modo=recuperar"
          : "/login";
    navigate(nextPath, { replace: true });
  };

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetFeedback();
    clearGoogleSignupIntent();
    setIsLoading(true);

    const formData = new FormData(event.currentTarget);
    const email = ((formData.get("email") as string) || "").trim();
    const password = (formData.get("password") as string) || "";
    const slug = normalizeStoreSlug((formData.get("slug") as string) || "");
    const hasAcceptedLegal = formData.get("legalAcceptance") === "accepted";

    try {
      if (mode === "recovery") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=reset`,
        });

        if (error) throw error;

        setFeedback({
          type: "success",
          message: `Si existe una cuenta para ${email}, recibirás un enlace para restablecer tu contraseña. Revisa también la carpeta de spam.`,
        });
        return;
      }

      if (mode === "reset") {
        const confirmation = (formData.get("confirmPassword") as string) || "";
        if (password !== confirmation) {
          throw new Error("Las contraseñas no coinciden.");
        }

        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;

        navigate("/admin", { replace: true });
        return;
      }

      if (mode === "sign-up") {
        if (!hasAcceptedLegal) {
          throw new Error(
            "Debes aceptar los términos y la política de privacidad para crear tu tienda.",
          );
        }

        const slugError = getStoreSlugError(slug);
        if (slugError) throw new Error(slugError);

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

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              slug,
              store_name: "Mi Tienda",
              currency: "COP",
              legal_acceptance_version: LEGAL_VERSION,
              legal_accepted_at: new Date().toISOString(),
            },
          },
        });

        if (error) throw error;

        // Con la confirmación de correo desactivada en Supabase, signUp ya
        // devuelve una sesión activa y el usuario entra directo a su panel.
        if (data.session) {
          navigate("/admin", { replace: true });
          return;
        }

        setFeedback({
          type: "success",
          message:
            "Cuenta creada. Revisa tu correo para activarla e inicia sesión.",
        });
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
        navigate("/admin");
      }
    } catch (error) {
      setFeedback({
        type: "error",
        message: friendlyAuthError(
          error instanceof Error
            ? error.message
            : "Ocurrió un error inesperado. Intenta de nuevo.",
        ),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleAuth = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    resetFeedback();
    clearGoogleSignupIntent();

    if (mode === "sign-up") {
      const form = event.currentTarget.form;
      const formData = form ? new FormData(form) : null;
      const hasAcceptedLegal = formData?.get("legalAcceptance") === "accepted";
      const slug = normalizeStoreSlug((formData?.get("slug") as string) || "");

      if (!hasAcceptedLegal) {
        setFeedback({
          type: "error",
          message:
            "Debes aceptar los términos y la política de privacidad para crear tu tienda.",
        });
        return;
      }

      const slugError = getStoreSlugError(slug);
      if (slugError) {
        setFeedback({ type: "error", message: slugError });
        return;
      }

      setIsGoogleLoading(true);

      try {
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

        saveGoogleSignupIntent({
          slug,
          storeName: "Mi Tienda",
          currency: "COP",
          legalVersion: LEGAL_VERSION,
          acceptedAt: new Date().toISOString(),
        });

        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw error;
      } catch (error) {
        clearGoogleSignupIntent();
        setIsGoogleLoading(false);
        setFeedback({
          type: "error",
          message: friendlyAuthError(
            error instanceof Error
              ? error.message
              : "No se pudo iniciar sesión con Google. Inténtalo de nuevo.",
          ),
        });
      }
      return;
    }

    setIsGoogleLoading(true);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
    } catch (error) {
      setIsGoogleLoading(false);
      setFeedback({
        type: "error",
        message: friendlyAuthError(
          error instanceof Error
            ? error.message
            : "No se pudo iniciar sesión con Google. Inténtalo de nuevo.",
        ),
      });
    }
  };

  const submitLabel = {
    "sign-in": "Ingresar a mi catálogo",
    "sign-up": "Crear mi tienda",
    recovery: "Enviar enlace de recuperación",
    reset: "Guardar nueva contraseña",
  }[mode];

  const loadingLabel = {
    "sign-in": "Ingresando…",
    "sign-up": "Creando tu tienda…",
    recovery: "Enviando enlace…",
    reset: "Guardando contraseña…",
  }[mode];

  return (
    <div className="auth-site">
      <header className="site-header auth-header">
        <div className="site-container site-header__inner">
          <Brand />
          <Link className="auth-back" to="/">
            <ArrowLeft aria-hidden="true" />
            Volver al inicio
          </Link>
        </div>
      </header>

      <main className="site-container auth-layout">
        <section className="auth-story" aria-label="CatalogoYa, tu negocio en un solo lugar">
          <p className="eyebrow eyebrow--light">Tu negocio, en un solo lugar</p>
          <p className="auth-story__title">
            Todo en orden.
            <br />
            <em>Listo para vender.</em>
          </p>
          <p className="auth-story__intro">
            Una vitrina para mostrar lo que haces y una conversación directa
            para hacerlo posible.
          </p>

          <ol className="auth-ledger">
            <li>
              <span>01</span>
              <p>Actualiza tus productos</p>
              <span>A tu ritmo</span>
            </li>
            <li>
              <span>02</span>
              <p>Comparte tu catálogo</p>
              <span>Con un enlace</span>
            </li>
            <li>
              <span>03</span>
              <p>Recibe cada pedido</p>
              <span>Sin comisiones</span>
            </li>
          </ol>

          <p className="auth-story__footnote">
            Tu catálogo. Tus clientes. <em>Sin vueltas.</em>
          </p>
        </section>

        <section className="auth-panel" aria-labelledby="auth-title">
          <div className="auth-form">
            <p className="eyebrow">{copy.eyebrow}</p>
            <h1 id="auth-title">{copy.title}</h1>
            <p className="auth-form__intro">{copy.intro}</p>

            {authError === "google" && (
              <div className="auth-feedback auth-feedback--error" role="alert">
                No se pudo completar el inicio de sesión con Google. Inténtalo de nuevo.
              </div>
            )}

            {authError === "reset-link" && (
              <div className="auth-feedback auth-feedback--error" role="alert">
                El enlace de recuperación no es válido o expiró. Solicita uno nuevo.
              </div>
            )}

            {feedback && (
              <div
                id="auth-feedback"
                className={`auth-feedback auth-feedback--${feedback.type}`}
                role={feedback.type === "success" ? "status" : "alert"}
              >
                <p>{feedback.message}</p>
              </div>
            )}

            <form className="auth-fields" onSubmit={handleAuth}>
              {(mode === "sign-in" || mode === "sign-up") && (
                <div className="auth-google-block">
                  <button
                    type="button"
                    className="auth-google"
                    onClick={handleGoogleAuth}
                    disabled={busy}
                  >
                    {isGoogleLoading ? (
                      <LoaderCircle className="auth-spinner" aria-hidden="true" />
                    ) : (
                      <GoogleIcon />
                    )}
                    {isGoogleLoading
                      ? "Conectando con Google…"
                      : "Continuar con Google"}
                  </button>
                  <div className="auth-divider" role="separator">
                    <span>o con tu correo</span>
                  </div>
                </div>
              )}

              {mode !== "reset" && (
                <div className="field">
                  <label htmlFor="email">Correo electrónico</label>
                  <input
                    className="field__input"
                    id="email"
                    name="email"
                    type="email"
                    required
                    disabled={busy}
                    autoComplete="email"
                    placeholder="nombre@correo.com"
                  />
                </div>
              )}

              {mode !== "recovery" && (
                <div className="field">
                  <label htmlFor="password">
                    {mode === "reset" ? "Nueva contraseña" : "Contraseña"}
                  </label>
                  <input
                    className="field__input"
                    id="password"
                    name="password"
                    type="password"
                    required
                    minLength={6}
                    disabled={busy}
                    autoComplete={
                      mode === "sign-in" ? "current-password" : "new-password"
                    }
                    aria-describedby={mode !== "sign-in" ? "password-hint" : undefined}
                    placeholder="Mínimo 6 caracteres"
                  />
                  {mode !== "sign-in" && (
                    <p className="field__hint" id="password-hint">
                      Usa al menos 6 caracteres.
                    </p>
                  )}
                </div>
              )}

              {mode === "reset" && (
                <div className="field">
                  <label htmlFor="confirmPassword">Repite la nueva contraseña</label>
                  <input
                    className="field__input"
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    required
                    minLength={6}
                    disabled={busy}
                    autoComplete="new-password"
                    placeholder="Escribe la contraseña otra vez"
                  />
                </div>
              )}

              {mode === "sign-up" && (
                <div className="field">
                  <label htmlFor="slug">URL de tu tienda</label>
                  <div className="field__slug">
                    <span aria-hidden="true">/</span>
                    <input
                      id="slug"
                      name="slug"
                      type="text"
                      required
                      minLength={3}
                      maxLength={40}
                      pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                      title="Solo minúsculas, números y guiones. No puede iniciar ni terminar con guion."
                      disabled={busy}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      aria-describedby="slug-hint"
                      onInput={(event) => {
                        event.currentTarget.value = event.currentTarget.value.toLowerCase();
                      }}
                      placeholder="mi-negocio"
                    />
                  </div>
                  <p className="field__hint" id="slug-hint">
                    Minúsculas, números y guiones. Por ejemplo: mi-negocio.
                  </p>
                </div>
              )}

              {mode === "sign-up" && (
                <div className="auth-consent">
                  <input
                    id="legal-acceptance"
                    name="legalAcceptance"
                    type="checkbox"
                    value="accepted"
                    required
                    disabled={busy}
                  />
                  <label htmlFor="legal-acceptance">
                    He leído y acepto los{` `}
                    <Link to="/terminos" target="_blank" rel="noopener noreferrer">
                      Términos y condiciones
                    </Link>{` `}
                    y la{` `}
                    <Link to="/privacidad" target="_blank" rel="noopener noreferrer">
                      Política de privacidad</Link>, y autorizo el tratamiento de mis datos para operar la tienda.
                  </label>
                </div>
              )}

              {mode === "sign-in" && (
                <div className="auth-forgot">
                  <button type="button" onClick={() => changeMode("recovery")}>
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
              )}

              <button className="site-button auth-submit" type="submit" disabled={busy}>
                {isLoading ? (
                  <>
                    <LoaderCircle className="auth-spinner" aria-hidden="true" />
                    {loadingLabel}
                  </>
                ) : (
                  <>
                    {submitLabel}
                    <ArrowRight aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <div className="auth-switch">
              {mode === "sign-in" && (
                <p>
                  ¿Todavía no tienes una tienda?{" "}
                  <button type="button" onClick={() => changeMode("sign-up")}>
                    Créala gratis
                  </button>
                </p>
              )}
              {mode === "sign-up" && (
                <p>
                  ¿Ya tienes una cuenta?{" "}
                  <button type="button" onClick={() => changeMode("sign-in")}>
                    Inicia sesión
                  </button>
                </p>
              )}
              {(mode === "recovery" || mode === "reset") && (
                <button type="button" onClick={() => changeMode("sign-in")}>
                  <ArrowLeft aria-hidden="true" /> Volver a iniciar sesión
                </button>
              )}
            </div>

            <p className="auth-form__note">
              {mode === "sign-up"
                ? "Sin tarjeta. Tu catálogo puede estar listo hoy."
                : "Acceso seguro. Tus datos y tu tienda son tuyos."}
            </p>
          </div>
        </section>
      </main>

      <footer className="auth-footer">
        <div className="site-container auth-footer__inner">
          <CreatorCredit />
          <LegalLinks />
          <p>© {new Date().getFullYear()} CatalogoYa</p>
        </div>
      </footer>
    </div>
  );
}
