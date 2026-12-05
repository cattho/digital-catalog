import type { CSSProperties } from "react";

/**
 * Paleta base de la tienda pública.
 *
 * Más adelante, el plan de pago podrá sobrescribir estos valores por tienda
 * (colores, logo, etc.) sin tocar los componentes: basta con pasar `theme`
 * a `CatalogPage`.
 */
export type StoreTheme = {
  background: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  lime: string;
  line: string;
  placeholder: string;
};

export const DEFAULT_STORE_THEME: StoreTheme = {
  background: "#f6f2eb",
  surface: "#fffdf8",
  ink: "#10231b",
  muted: "#5d6d65",
  accent: "#0b6b53",
  lime: "#d8ff6a",
  line: "rgba(16, 35, 27, 0.10)",
  placeholder: "#ece5d8",
};

export function getStoreInitials(name: string) {
  const words = name
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);

  if (words.length === 0) return "CY";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();

  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

/**
 * Calcula un tamaño de titular que quepa en el ancho real de su columna
 * usando unidades de contenedor (`cqi`). La palabra más larga manda: así
 * los nombres largos se reducen solos y no se parten por la mitad.
 *
 * `overflowWrap: "anywhere"` queda solo como último recurso para nombres
 * extremos (más de 24 caracteres en una sola palabra).
 */
export function getStoreTitleTypography(name: string): CSSProperties {
  const longestWord = Math.max(
    1,
    ...name
      .trim()
      .split(/[\s-]+/)
      .map((word) => word.length),
  );

  return {
    fontSize: `clamp(1.75rem, calc(100cqi / ${longestWord} * 1.45), 5.75rem)`,
    wordBreak: "normal",
    overflowWrap: longestWord > 22 ? "anywhere" : "normal",
  };
}
