"use client";

import { usePathname } from "next/navigation";

import { Header } from "@/components/layout/Header";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { CurrencyProvider } from "@/components/providers/CurrencyProvider";
import { LocaleProvider } from "@/components/providers/LocaleProvider";
import type { DisplayCurrency } from "@/lib/currency";
import type { PublicHeaderCopy, PublicLocale } from "@/types/locale";
import type { NavItem } from "@/types/travel";

type AppChromeProps = {
  children: React.ReactNode;
  currentCurrency: DisplayCurrency;
  currentLocale: PublicLocale;
  headerCopy: PublicHeaderCopy;
  locales: PublicLocale[];
  navItems: NavItem[];
};

export function AppChrome({
  children,
  currentCurrency,
  currentLocale,
  headerCopy,
  locales,
  navItems,
}: AppChromeProps) {
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdminRoute) {
    return children;
  }

  // `data-public-site` scopes the public type styles in globals.css so the
  // admin keeps its own look; `contents` keeps it out of layout.
  return (
    <LocaleProvider locale={currentLocale}>
      <CurrencyProvider initialCurrency={currentCurrency}>
        <div data-public-site className="contents">
          <Header
            currentLocale={currentLocale}
            copy={headerCopy}
            locales={locales}
            navItems={navItems}
          />
          {children}
          <WhatsAppButton />
        </div>
      </CurrencyProvider>
    </LocaleProvider>
  );
}
