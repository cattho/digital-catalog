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
  { code: "BOB", label: "Boliviano (BOB)" },
  { code: "CRC", label: "Colón costarricense (CRC)" },
  { code: "DOP", label: "Peso dominicano (DOP)" },
  { code: "GTQ", label: "Quetzal guatemalteco (GTQ)" },
  { code: "HNL", label: "Lempira hondureña (HNL)" },
  { code: "NIO", label: "Córdoba nicaragüense (NIO)" },
  { code: "PAB", label: "Balboa panameño (PAB)" },
  { code: "PYG", label: "Guaraní paraguayo (PYG)" },
  { code: "UYU", label: "Peso uruguayo (UYU)" },
  { code: "VES", label: "Bolívar venezolano (VES)" },
  { code: "CAD", label: "Dólar canadiense (CAD)" },
  { code: "GBP", label: "Libra esterlina (GBP)" },
  { code: "AUD", label: "Dólar australiano (AUD)" },
  { code: "CHF", label: "Franco suizo (CHF)" },
  { code: "CNY", label: "Yuan chino (CNY)" },
  { code: "INR", label: "Rupia india (INR)" },
  { code: "JPY", label: "Yen japonés (JPY)" },
  { code: "ZAR", label: "Rand sudafricano (ZAR)" },
] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]["code"];

export function normalizeCurrency(value: string | null | undefined): string {
  const code = (value || DEFAULT_CURRENCY).toUpperCase();
  const isSupported = SUPPORTED_CURRENCIES.some((currency) => currency.code === code);
  return isSupported ? code : DEFAULT_CURRENCY;
}
