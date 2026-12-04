const DEFAULT_LOCALE = "es-CO";

/**
 * Formatea un valor usando la moneda ISO 4217 indicada.
 * Intl resuelve automáticamente los decimales de cada moneda
 * (COP/CLP/JPY: 0; USD/EUR/MXN: 2).
 *
 * El locale está fijado a es-CO por ahora; se parametrizará
 * cuando se implemente i18n (ES/EN).
 */
export function formatMoney(value: number, currency = "COP") {
  const safeValue = Number.isFinite(value) ? value : 0;
  const safeCurrency = (currency || "COP").toUpperCase();

  try {
    return new Intl.NumberFormat(DEFAULT_LOCALE, {
      style: "currency",
      currency: safeCurrency,
    }).format(safeValue);
  } catch {
    // Si la moneda no es un código ISO válido, mostramos un fallback legible.
    return `$ ${new Intl.NumberFormat(DEFAULT_LOCALE).format(safeValue)}`;
  }
}
