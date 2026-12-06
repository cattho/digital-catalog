import type {
  AppLoadContext,
  EntryContext,
  HandleDataRequestFunction,
} from "react-router";
import { ServerRouter } from "react-router";
import { isbot } from "isbot";
import { renderToReadableStream } from "react-dom/server";

import { applyNoStoreHeaders } from "~/lib/cache";
import { CspNonceContext } from "~/lib/csp";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

function getSupabaseOrigins() {
  if (!supabaseUrl) return { http: "", ws: "" };

  try {
    const url = new URL(supabaseUrl);
    return {
      http: url.origin,
      ws: `${url.protocol === "https:" ? "wss:" : "ws:"}//${url.host}`,
    };
  } catch {
    return { http: "", ws: "" };
  }
}

function applySecurityHeaders(
  headers: Headers,
  request: Request,
  nonce?: string,
) {
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "SAMEORIGIN");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  applyNoStoreHeaders(headers);

  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  const isHttps =
    new URL(request.url).protocol === "https:" || forwardedProto === "https";

  if (isHttps) {
    headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains; preload",
    );
  }

  // El CSP con nonce se aplica solo en producción: el servidor de desarrollo
  // de Vite inyecta scripts inline propios que no llevan este nonce.
  if (nonce && import.meta.env.PROD) {
    const supabase = getSupabaseOrigins();
    const directives = [
      "default-src 'self'",
      `script-src 'self' 'nonce-${nonce}'`,
      "script-src-attr 'none'",
      // Sin hojas de estilo inline: solo se permiten atributos style que
      // React genera para animaciones (spinner) y container queries.
      "style-src 'self'",
      "style-src-attr 'unsafe-inline'",
      `img-src 'self' data: blob:${supabase.http ? ` ${supabase.http}` : ""}`,
      "font-src 'self' data:",
      `connect-src 'self'${supabase.http ? ` ${supabase.http} ${supabase.ws}` : ""}`,
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
      "manifest-src 'self'",
      "worker-src 'self' blob:",
    ];

    // Solo tiene sentido (y evita romper pruebas locales por HTTP) cuando la
    // petición llegó por HTTPS.
    if (isHttps) directives.push("upgrade-insecure-requests");

    headers.set("Content-Security-Policy", directives.join("; "));
  }
}

export default async function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  _loadContext: AppLoadContext,
) {
  const nonce = crypto.randomUUID();
  applySecurityHeaders(responseHeaders, request, nonce);

  // https://httpwg.org/specs/rfc9110.html#HEAD
  if (request.method.toUpperCase() === "HEAD") {
    return new Response(null, {
      status: responseStatusCode,
      headers: responseHeaders,
    });
  }

  let shellRendered = false;
  const userAgent = request.headers.get("user-agent");

  const body = await renderToReadableStream(
    <CspNonceContext.Provider value={nonce}>
      <ServerRouter
        context={routerContext}
        url={request.url}
        nonce={nonce}
      />
    </CspNonceContext.Provider>,
    {
      // React inyecta scripts inline para el streaming/hidratación; deben
      // llevar el mismo nonce que el resto de scripts de la página.
      nonce,
      onError(error: unknown) {
        responseStatusCode = 500;
        // Los errores del shell inicial se registran en handleDocumentRequest;
        // aquí solo interesan los que ocurren después de empezar el streaming.
        if (shellRendered) {
          console.error(error);
        }
      },
    },
  );
  shellRendered = true;

  // Los bots y el modo SPA necesitan el contenido completo antes de responder.
  if ((userAgent && isbot(userAgent)) || routerContext.isSpaMode) {
    await body.allReady;
  }

  responseHeaders.set("Content-Type", "text/html; charset=utf-8");

  return new Response(body, {
    headers: responseHeaders,
    status: responseStatusCode,
  });
}

export const handleDataRequest: HandleDataRequestFunction = async (
  response,
  { request },
) => {
  const headers = new Headers(response.headers);
  applySecurityHeaders(headers, request);

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};
