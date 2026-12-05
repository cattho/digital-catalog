import {
  formatIncompletePhoneNumber,
  getCountries,
  getCountryCallingCode,
  getExampleNumber,
  parsePhoneNumberFromString,
  type CountryCode,
  type PhoneNumber,
} from "libphonenumber-js";
import phoneExamples from "libphonenumber-js/examples.mobile.json";

/**
 * País por defecto para números nuevos y para los números antiguos de 10
 * dígitos que se guardaban sin código de país.
 */
export const DEFAULT_PHONE_COUNTRY: CountryCode = "CO";

/** Países que se muestran primero en el selector para agilizar el uso diario. */
const PRIORITY_COUNTRY_CODES: CountryCode[] = [
  "CO",
  "MX",
  "PE",
  "EC",
  "VE",
  "CL",
  "AR",
  "BR",
  "US",
  "ES",
];
const PRIORITY_COUNTRY_SET = new Set(PRIORITY_COUNTRY_CODES);
const PRIORITY_COUNTRY_ORDER = new Map(
  PRIORITY_COUNTRY_CODES.map((code, index) => [code, index]),
);

export type Country = {
  code: CountryCode;
  name: string;
  dialCode: string;
  flag: string;
};

export type PhoneParts = {
  country: CountryCode;
  /** Número nacional formateado para mostrar en el campo. */
  nationalNumber: string;
  /** Número completo en formato E.164 (ej. +573001234567). */
  e164: string;
  /** true si libphonenumber lo considera un número completable. */
  isPossible: boolean;
};

const regionNames =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["es"], { type: "region" })
    : null;
const collator = new Intl.Collator("es", { sensitivity: "base" });

function countryFlag(code: string) {
  return code
    .toUpperCase()
    .replace(/./g, (character) =>
      String.fromCodePoint(127397 + character.charCodeAt(0)),
    );
}

function countryName(code: string) {
  try {
    return regionNames?.of(code) ?? code;
  } catch {
    return code;
  }
}

export const PHONE_COUNTRIES: Country[] = getCountries()
  .map((code) => ({
    code,
    name: countryName(code),
    dialCode: getCountryCallingCode(code),
    flag: countryFlag(code),
  }))
  .sort((a, b) => collator.compare(a.name, b.name));

export const PRIORITY_PHONE_COUNTRIES = PHONE_COUNTRIES.filter((country) =>
  PRIORITY_COUNTRY_SET.has(country.code),
).sort(
  (a, b) =>
    (PRIORITY_COUNTRY_ORDER.get(a.code) ?? 0) -
    (PRIORITY_COUNTRY_ORDER.get(b.code) ?? 0),
);

export const OTHER_PHONE_COUNTRIES = PHONE_COUNTRIES.filter(
  (country) => !PRIORITY_COUNTRY_SET.has(country.code),
);

export function getPhoneCountry(code: CountryCode): Country {
  return (
    PHONE_COUNTRIES.find((country) => country.code === code) ??
    PHONE_COUNTRIES.find((country) => country.code === DEFAULT_PHONE_COUNTRY)!
  );
}

export function getPhoneExample(country: CountryCode) {
  return getExampleNumber(country, phoneExamples)?.formatNational() ?? "";
}

function resolveParsedCountry(
  parsed: PhoneNumber,
  fallbackCountry: CountryCode,
): CountryCode {
  if (parsed.country) return parsed.country;

  const possibleCountries = parsed.getPossibleCountries();
  if (possibleCountries.includes(fallbackCountry)) return fallbackCountry;

  return possibleCountries[0] ?? fallbackCountry;
}

function fromParsed(
  parsed: PhoneNumber,
  fallbackCountry: CountryCode,
  displayCountry?: CountryCode,
): PhoneParts {
  return {
    country: displayCountry ?? resolveParsedCountry(parsed, fallbackCountry),
    nationalNumber: parsed.formatNational(),
    e164: parsed.number,
    isPossible: parsed.isPossible(),
  };
}

/**
 * Interpreta lo que haya guardado en `profiles.whatsapp`.
 * Los registros antiguos guardaban 10 dígitos locales de Colombia; los nuevos
 * guardan E.164 con `+`.
 */
export function parseStoredPhone(value?: string | null): PhoneParts {
  const raw = (value ?? "").trim();
  const digits = raw.replace(/\D/g, "");

  if (!raw) {
    return {
      country: DEFAULT_PHONE_COUNTRY,
      nationalNumber: "",
      e164: "",
      isPossible: false,
    };
  }

  // Compatibilidad: versiones anteriores guardaban solo los 10 dígitos
  // locales de Colombia, sin el +57.
  if (!raw.startsWith("+") && digits.length === 10) {
    const parsed = parsePhoneNumberFromString(digits, "CO");
    if (parsed) return fromParsed(parsed, "CO", "CO");
  }

  const parsed = raw.startsWith("+")
    ? parsePhoneNumberFromString(raw)
    : parsePhoneNumberFromString(`+${digits}`);

  if (parsed) return fromParsed(parsed, DEFAULT_PHONE_COUNTRY);

  return {
    country: DEFAULT_PHONE_COUNTRY,
    nationalNumber: digits,
    e164: digits ? `+${digits}` : "",
    isPossible: false,
  };
}

/**
 * Compone un número a partir del país seleccionado y el número nacional.
 * Se conserva el país elegido por el usuario aunque libphonenumber asigne el
 * número a un territorio vecino (caso típico de +1 o +44).
 */
export function composePhone(
  country: CountryCode,
  nationalNumber: string,
): PhoneParts {
  const raw = nationalNumber.trim();

  if (!raw) {
    return {
      country,
      nationalNumber: "",
      e164: "",
      isPossible: false,
    };
  }

  const parsed = parsePhoneNumberFromString(raw, country);

  if (parsed) {
    return fromParsed(parsed, country, country);
  }

  const digits = raw.replace(/\D/g, "");
  if (!digits) {
    return { country, nationalNumber: "", e164: "", isPossible: false };
  }

  return {
    country,
    nationalNumber: raw,
    e164: `+${getCountryCallingCode(country)}${digits}`,
    isPossible: false,
  };
}

/**
 * Detecta números pegados en formato internacional (con +) y devuelve el
 * país correspondiente. Devuelve null si no es un número internacional
 * reconocible.
 */
export function parseInternationalPhone(value: string): PhoneParts | null {
  const raw = value.trim();
  if (!raw.startsWith("+")) return null;

  const parsed = parsePhoneNumberFromString(raw);
  if (!parsed || !parsed.isPossible()) return null;

  return fromParsed(parsed, DEFAULT_PHONE_COUNTRY);
}

export function formatNationalInput(
  country: CountryCode,
  value: string,
): string {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";

  return formatIncompletePhoneNumber(digits, country);
}

export function formatInternationalPhone(e164: string) {
  const parsed = parsePhoneNumberFromString(e164);
  return parsed?.formatInternational() ?? e164;
}

/**
 * Normaliza un número recibido del formulario a E.164 para guardarlo.
 * Acepta el +E.164 nuevo y los 10 dígitos locales antiguos de Colombia.
 */
export function normalizePhoneForStorage(value: string): {
  e164: string | null;
  country?: CountryCode;
} {
  const raw = value.trim();
  if (!raw) return { e164: null };

  if (raw.startsWith("+")) {
    const parsed = parsePhoneNumberFromString(raw);
    if (parsed?.isPossible()) {
      return {
        e164: parsed.number,
        country: resolveParsedCountry(parsed, DEFAULT_PHONE_COUNTRY),
      };
    }
    return { e164: null };
  }

  const digits = raw.replace(/\D/g, "");

  // Compatibilidad con valores antiguos de Colombia guardados sin +57.
  if (digits.length === 10) {
    const parsed = parsePhoneNumberFromString(digits, "CO");
    if (parsed?.isPossible()) {
      return { e164: parsed.number, country: "CO" };
    }
  }

  const parsed = parsePhoneNumberFromString(`+${digits}`);
  if (parsed?.isPossible()) {
    return {
      e164: parsed.number,
      country: resolveParsedCountry(parsed, DEFAULT_PHONE_COUNTRY),
    };
  }

  return { e164: null };
}
