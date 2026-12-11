"use client";

import { createContext, useCallback, useContext } from "react";

import { tr, trDynamic } from "@/lib/i18n";
import type { PublicLocale } from "@/types/locale";

const DEFAULT_LOCALE: PublicLocale = {
  code: "en",
  name: "English",
  direction: "ltr",
  isDefault: true,
};

const LocaleContext = createContext<PublicLocale>(DEFAULT_LOCALE);

export function LocaleProvider({
  locale,
  children,
}: {
  locale: PublicLocale;
  children: React.ReactNode;
}) {
  return (
    <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
  );
}

export function usePublicLocale(): PublicLocale {
  return useContext(LocaleContext);
}

export function useLocaleCode(): string {
  return useContext(LocaleContext).code;
}

export function useIsArabic(): boolean {
  return useContext(LocaleContext).code === "ar";
}

export function useI18n() {
  const locale = useContext(LocaleContext);
  const t = useCallback(
    (englishText: string) => tr(locale.code, englishText),
    [locale.code],
  );
  const td = useCallback(
    (text: string) => trDynamic(locale.code, text),
    [locale.code],
  );

  return {
    locale,
    code: locale.code,
    isArabic: locale.code === "ar",
    t,
    td,
  };
}
