import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { CountryCode } from "libphonenumber-js";
import {
  composePhone,
  formatInternationalPhone,
  formatNationalInput,
  getPhoneCountry,
  getPhoneExample,
  OTHER_PHONE_COUNTRIES,
  parseInternationalPhone,
  parseStoredPhone,
  PRIORITY_PHONE_COUNTRIES,
} from "~/lib/phone";

type PhoneInputProps = {
  id?: string;
  name: string;
  defaultValue?: string | null;
  required?: boolean;
  disabled?: boolean;
};

export default function PhoneInput({
  id = "whatsapp",
  name,
  defaultValue,
  required = false,
  disabled = false,
}: PhoneInputProps) {
  const initial = useMemo(() => parseStoredPhone(defaultValue), []);
  const [country, setCountry] = useState<CountryCode>(initial.country);
  const [nationalNumber, setNationalNumber] = useState(
    initial.nationalNumber,
  );

  const parts = useMemo(
    () => composePhone(country, nationalNumber),
    [country, nationalNumber],
  );
  const selectedCountry = getPhoneCountry(country);
  const hasDigits = nationalNumber.replace(/\D/g, "").length > 0;
  const hasError = hasDigits && !parts.isPossible;
  const example = getPhoneExample(country);

  const handleCountryChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const nextCountry = event.target.value as CountryCode;
    setCountry(nextCountry);
    setNationalNumber((current) => formatNationalInput(nextCountry, current));
  };

  const handleNationalChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setNationalNumber(formatNationalInput(country, event.target.value));
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text").trim();
    if (!pasted) return;

    const international = parseInternationalPhone(pasted);
    if (!international) return;

    event.preventDefault();
    setCountry(international.country);
    setNationalNumber(international.nationalNumber);
  };

  let helperText = `${selectedCountry.name} (+${selectedCountry.dialCode}). Escribe el número local, sin el código de país.`;

  if (hasError) {
    helperText = `Ese número no parece válido para ${selectedCountry.name}. Revisa los dígitos.`;
  } else if (hasDigits && parts.isPossible) {
    helperText = `Se usará ${formatInternationalPhone(parts.e164)} en los enlaces de WhatsApp.`;
  }

  return (
    <div className="mt-1.5 space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative sm:w-52 sm:shrink-0">
          <select
            value={country}
            onChange={handleCountryChange}
            disabled={disabled}
            aria-label="País del número de WhatsApp"
            className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3 pr-9 text-sm text-slate-900 outline-none transition-all focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <optgroup label="Recomendados">
              {PRIORITY_PHONE_COUNTRIES.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.flag} {option.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Todos los países">
              {OTHER_PHONE_COUNTRIES.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.flag} {option.name}
                </option>
              ))}
            </optgroup>
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
        </div>

        <input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required={required}
          disabled={disabled}
          value={nationalNumber}
          onChange={handleNationalChange}
          onPaste={handlePaste}
          placeholder={example || "Número de WhatsApp"}
          aria-invalid={hasError || undefined}
          aria-describedby={`${id}-help`}
          className={`min-w-0 flex-1 rounded-xl border bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:bg-white focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
            hasError
              ? "border-red-300 focus:border-red-500 focus:ring-red-100"
              : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-100"
          }`}
        />
      </div>

      <input type="hidden" name={name} value={parts.e164} />

      <p
        id={`${id}-help`}
        aria-live="polite"
        className={`text-xs leading-relaxed ${
          hasError ? "text-red-500" : "text-slate-400"
        }`}
      >
        {helperText}
      </p>
    </div>
  );
}
