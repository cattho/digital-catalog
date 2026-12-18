export const STORE_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Rutas de la aplicación que no pueden quedar ocultas por una tienda pública.
export const RESERVED_STORE_SLUGS = new Set([
  "admin",
  "auth",
  "cookies",
  "login",
  "privacidad",
  "terminos",
]);

export function normalizeStoreSlug(value: string) {
  return value.trim().toLowerCase();
}

export function getStoreSlugError(slug: string) {
  if (!slug) return "Debes elegir una URL para tu tienda.";
  if (slug.length < 3) return "La URL debe tener al menos 3 caracteres.";
  if (slug.length > 40) return "La URL no puede superar 40 caracteres.";
  if (!STORE_SLUG_REGEX.test(slug)) {
    return "La URL solo puede tener minúsculas, números y guiones (sin espacios ni guiones al inicio o al final).";
  }
  if (RESERVED_STORE_SLUGS.has(slug)) {
    return "Esa URL está reservada por CatalogoYa. Elige otra.";
  }
  return null;
}
