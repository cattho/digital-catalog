export const DEFAULT_CURRENCY = "COP";

export const SUPPORTED_CURRENCIES = [
  { code: "COP", label: "Peso colombiano (COP)" },
  { code: "USD", label: "Dólar estadounidense (USD)" },
  { code: "EUR", label: "Euro (EUR)" },
  { code: "MXN", label: "Peso mexicano (MXN)" },
  { code: "ARS", label: "Peso argentino (ARS)" },
  { code: "CLP", label: "Peso chileno (CLP)" },
  { code: "PEN", label: "Sol peruano (PEN)" },
  { code: "BRL", label: "Real brasileño (BRL)" },
  { code: "CAD", label: "Dólar canadiense (CAD)" },
  { code: "GBP", label: "Libra esterlina (GBP)" },
] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]["code"];

export function normalizeCurrency(value: string | null | undefined): string {
  const code = (value || DEFAULT_CURRENCY).toUpperCase();
  const isSupported = SUPPORTED_CURRENCIES.some((currency) => currency.code === code);
  return isSupported ? code : DEFAULT_CURRENCY;
}
