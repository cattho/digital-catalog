import { createContext, useContext } from "react";

export const CspNonceContext = createContext<string | undefined>(undefined);

/**
 * Devuelve el nonce CSP de la petición. En el servidor llega por contexto;
 * en el cliente se lee del <meta> que renderiza el layout para que los
 * scripts inline de React Router (hidratación y scroll) también lo reciban.
 */
export function useCspNonce(): string | undefined {
  const nonce = useContext(CspNonceContext);
  if (nonce) return nonce;

  if (typeof document === "undefined") return undefined;

  return document.querySelector<HTMLMetaElement>('meta[name="csp-nonce"]')
    ?.content;
}
