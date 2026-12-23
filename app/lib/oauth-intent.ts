import { LEGAL_VERSION } from "~/lib/site";

const STORAGE_KEY = "catalogoya:google-signup-intent";
const MAX_AGE_MS = 60 * 60 * 1000;

export type GoogleSignupIntent = {
  slug: string;
  storeName: string;
  currency: string;
  legalVersion: string;
  acceptedAt: string;
};

/**
 * Intención de registro guardada antes de redirigir a Google. Permite aplicar
 * el slug elegido y el consentimiento legal cuando el usuario vuelve a /admin.
 * Caduca en una hora para no arrastrar datos de intentos abandonados.
 */
export function saveGoogleSignupIntent(intent: GoogleSignupIntent) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(intent));
  } catch {
    // Si el navegador bloquea localStorage, el admin pedirá los datos igual.
  }
}

export function readGoogleSignupIntent(): GoogleSignupIntent | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<GoogleSignupIntent>;
    if (
      typeof parsed.slug !== "string" ||
      typeof parsed.acceptedAt !== "string" ||
      Number.isNaN(Date.parse(parsed.acceptedAt))
    ) {
      return null;
    }

    if (Date.now() - Date.parse(parsed.acceptedAt) > MAX_AGE_MS) {
      clearGoogleSignupIntent();
      return null;
    }

    return {
      slug: parsed.slug,
      storeName:
        typeof parsed.storeName === "string" && parsed.storeName.trim()
          ? parsed.storeName.trim()
          : "Mi Tienda",
      currency:
        typeof parsed.currency === "string" && parsed.currency.trim()
          ? parsed.currency
          : "COP",
      legalVersion:
        typeof parsed.legalVersion === "string"
          ? parsed.legalVersion
          : LEGAL_VERSION,
      acceptedAt: parsed.acceptedAt,
    };
  } catch {
    return null;
  }
}

export function clearGoogleSignupIntent() {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sin acceso a localStorage no hay nada que limpiar.
  }
}
