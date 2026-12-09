import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";

const DEFAULT_ORDER_COUNTRY: CountryCode = "TR";

/** Meta CAPI city: lowercase, no spaces. */
export function normalizeMetaCity(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  const normalized = value
    .trim()
    .toLocaleLowerCase("tr-TR")
    .normalize("NFKC")
    .replace(/\s+/g, "");
  return normalized.length > 0 ? normalized : null;
}

/** Meta CAPI country: ISO 3166-1 alpha-2 lowercase. */
export function normalizeMetaCountry(
  value: string | null | undefined,
  fallback: string = "tr"
): string | null {
  const raw = (value ?? fallback).trim().toLowerCase();
  if (!/^[a-z]{2}$/.test(raw)) return null;
  return raw;
}

export function normalizeMetaEmail(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  const email = value.trim().toLowerCase();
  return email.includes("@") ? email : null;
}

export function normalizeMetaName(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  const name = value.trim().toLocaleLowerCase("tr-TR").normalize("NFKC");
  return name.length > 0 ? name : null;
}

/**
 * Meta `ph`: digits only, country code included (no +).
 * Invalid / ambiguous numbers return null (field omitted from CAPI).
 */
export function normalizeMetaPhone(
  value: string | null | undefined,
  defaultCountry: CountryCode = DEFAULT_ORDER_COUNTRY
): string | null {
  if (!value?.trim()) return null;

  const trimmed = value.trim();
  const hasExplicitCountry =
    trimmed.startsWith("+") || trimmed.startsWith("00");

  const parsed = hasExplicitCountry
    ? parsePhoneNumberFromString(
        trimmed.startsWith("00") ? `+${trimmed.slice(2)}` : trimmed
      )
    : parsePhoneNumberFromString(trimmed, defaultCountry);

  if (!parsed?.isValid()) return null;

  const e164 = parsed.format("E.164");
  const digits = e164.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return null;

  return digits;
}