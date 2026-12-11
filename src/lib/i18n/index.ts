import { AR_STRINGS } from "./ar.ts";

/**
 * Translates UI strings when the active locale is Arabic ("ar").
 * Falls back to the English string if no override exists.
 */
export function tr(locale: string | undefined, englishText: string): string {
  if (locale !== "ar") {
    return englishText;
  }

  return AR_STRINGS[englishText] ?? AR_STRINGS[englishText.trim()] ?? englishText;
}

/**
 * Translates common dynamic UI patterns (counts, nights, days, dates) for Arabic.
 */
export function trDynamic(locale: string | undefined, text: string): string {
  if (locale !== "ar") {
    return text;
  }

  const direct = tr(locale, text);
  if (direct !== text) {
    return direct;
  }

  const daysMatch = /^(\d+)\s+Days?$/i.exec(text.trim());
  if (daysMatch) {
    return `${daysMatch[1]} أيام`;
  }

  const nightsMatch = /^(\d+)\s+nights?$/i.exec(text.trim());
  if (nightsMatch) {
    return `${nightsMatch[1]} ليالٍ`;
  }

  const starMatch = /^(\d+)\s+star\s+hotels?$/i.exec(text.trim());
  if (starMatch) {
    return `فنادق ${starMatch[1]} نجوم`;
  }

  const dataDaysMatch = /^(\d+(?:\.\d+)?)\s*GB\s*·\s*(\d+)\s*days?$/i.exec(text.trim());
  if (dataDaysMatch) {
    return `${dataDaysMatch[1]} جيجابايت · ${dataDaysMatch[2]} يوماً`;
  }

  return text;
}
