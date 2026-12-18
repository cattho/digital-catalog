import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, LoaderCircle } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Brand } from "~/components/Brand";
import { CreatorCredit, LegalLinks } from "~/components/SiteIdentity";
import { NO_STORE_HEADERS } from "~/lib/cache";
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

export default function Login() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const mode = getAuthMode(params.get("modo"));
  const copy = authCopy[mode];

  const success = params.get("success");
  const authError = params.get("error");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<Feedback | null>(null);

  const resetFeedback = () => {
    setFeedback(null);
    setPendingEmail(null);
    setResendFeedback(null);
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

        const { error } = await supabase.auth.signUp({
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

        setPendingEmail(email);
        setFeedback({
          type: "success",
          message: `Cuenta creada. Enviamos un correo de confirmación a ${email}. Si no lo ves en unos minutos, revisa la carpeta de spam.`,
        });
        navigate("/login", { replace: true });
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

            {success && (
              <div className="auth-feedback auth-feedback--success" role="status">
                Registro exitoso. Ya puedes iniciar sesión.
              </div>
            )}

            {authError === "email-confirmation" && (
              <div className="auth-feedback auth-feedback--error" role="alert">
                El enlace no es válido o expiró. Solicita uno nuevo e inténtalo de nuevo.
              </div>
            )}

            {feedback && (
              <div
                id="auth-feedback"
                className={`auth-feedback auth-feedback--${feedback.type}`}
                role={feedback.type === "success" ? "status" : "alert"}
              >
                <p>{feedback.message}</p>
                {pendingEmail && (
                  <div className="auth-feedback__resend">
                    <button
                      type="button"
                      onClick={handleResendConfirmation}
                      disabled={isResending}
                    >
                      {isResending
                        ? "Enviando…"
                        : "Reenviar correo de confirmación"}
                    </button>
                    {resendFeedback && (
                      <p
                        role={resendFeedback.type === "success" ? "status" : "alert"}
                        className={`auth-feedback__inline auth-feedback__inline--${resendFeedback.type}`}
                      >
                        {resendFeedback.message}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            <form className="auth-fields" onSubmit={handleAuth}>
              {mode !== "reset" && (
                <div className="field">
                  <label htmlFor="email">Correo electrónico</label>
                  <input
                    className="field__input"
                    id="email"
                    name="email"
                    type="email"
                    required
                    disabled={isLoading}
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
                    disabled={isLoading}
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
                    disabled={isLoading}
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
                      disabled={isLoading}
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
                    disabled={isLoading}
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

              <button className="site-button auth-submit" type="submit" disabled={isLoading}>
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
