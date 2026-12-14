import type { Product } from "~/types/catalog";

/**
 * Devuelve las fotos de un producto en orden de portada.
 * - La columna `images` manda cuando tiene elementos válidos.
 * - Si no existe o está vacía, se usa `image_url` como compatibilidad con
 *   productos antiguos que solo guardaban una foto.
 */
export function getProductImages(
  product: Pick<Product, "images" | "imageUrl">,
): string[] {
  const images = (product.images ?? []).filter(
    (url): url is string => typeof url === "string" && url.length > 0,
  );

  if (images.length > 0) return images;

  return product.imageUrl ? [product.imageUrl] : [];
}
