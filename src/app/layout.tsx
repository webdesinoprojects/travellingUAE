import type { Metadata } from "next";
import { Amiri, Cairo, Cormorant_Garamond, Jost } from "next/font/google";
import { cookies } from "next/headers";
import { AppChrome } from "@/components/layout/AppChrome";
import { CURRENCY_COOKIE_NAME, resolveDisplayCurrency } from "@/lib/currency";
import { resolveLegacyServiceHref } from "@/lib/service-routes";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { getPublicHeaderNavigation } from "@/server/public/cms";
import {
  getPublicLocales,
  getPublicTranslations,
  LOCALE_COOKIE_NAME,
  readPublicMessage,
  resolvePublicLocale,
} from "@/server/public/translations";
import type { PublicTranslationBundle } from "@/types/locale";
import type { NavItem } from "@/types/travel";
import "./globals.css";

const jost = Jost({
  subsets: ["latin"],
  variable: "--font-jost",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-cormorant",
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cairo",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Fly Time | Luxury Travel & Lifestyle Concierge, Dubai",
  description:
    "Fly Time is a Dubai travel and lifestyle concierge: flights and private jets, luxury hotels, holiday packages, eSIMs, visas, Hajj & Umrah, chauffeurs, dining and VIP arrangements.",
};

const navTranslationKeys: Record<string, string> = {
  Home: "nav.home",
  "About Us": "nav.aboutUs",
  Flights: "nav.flight",
  Flight: "nav.flight",
  "Visa Desk": "nav.visaDesk",
  "Gulf Visa": "nav.gulfVisa",
  "Global Visa": "nav.globalVisa",
  "Passport Services": "nav.passportServices",
  "Document Attestation": "nav.documentAttestation",
  Holidays: "nav.holidays",
  "Holiday Packages": "nav.holidayPackages",
  Hotel: "nav.hotel",
  Hotels: "nav.hotels",
  Packages: "nav.packages",
  Wellness: "nav.wellness",
  "Travel Desk": "nav.travelDesk",
  "Hajj & Umrah": "nav.hajjUmrah",
  Visa: "nav.visa",
  Concierge: "nav.concierge",
  "Private Jet Charter": "nav.privateJet",
  "Yacht Charter": "nav.yacht",
  "Restaurant Reservations": "nav.dining",
  "VIP Concierge": "nav.vipConcierge",
  More: "nav.more",
  Transfers: "nav.transfers",
  "Car Rental": "nav.carRental",
  Insurance: "nav.insurance",
  "Assist Service": "nav.assistService",
  Cruise: "nav.cruise",
  "Customised Packages": "nav.customizedPackages",
  "E-SIM": "nav.eSim",
  Journal: "nav.journal",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [navItems, locales] = await Promise.all([
    getPublicHeaderNavigation(),
    getPublicLocales(),
  ]);
  const cookieStore = await cookies();
  const currentLocale = resolvePublicLocale(
    locales,
    cookieStore.get(LOCALE_COOKIE_NAME)?.value,
  );
  const currentCurrency = resolveDisplayCurrency(
    cookieStore.get(CURRENCY_COOKIE_NAME)?.value,
  );
  const commonTranslations = await getPublicTranslations(
    currentLocale.code,
    "common",
  );
  const localizedNavItems = localizeNavigation(navItems, commonTranslations);
  const headerCopy = {
    enquire: readPublicMessage(
      commonTranslations,
      "common",
      "enquire",
      "Enquire",
    ),
  };

  return (
    <html
      lang={currentLocale.code}
      dir={currentLocale.direction}
      suppressHydrationWarning
      className={`${jost.variable} ${cormorant.variable} ${cairo.variable} ${amiri.variable} h-full scroll-smooth antialiased`}
    >
      <head>
        {/* Apply the saved/system theme before first paint: avoids a light
            flash for dark-mode users. ThemeToggle reads the same class. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-background text-foreground">
        <AppChrome
          currentCurrency={currentCurrency}
          currentLocale={currentLocale}
          navItems={localizedNavItems}
          locales={locales}
          headerCopy={headerCopy}
        >
          {children}
        </AppChrome>
      </body>
    </html>
  );
}

function localizeNavigation(
  items: NavItem[],
  translations: PublicTranslationBundle,
): NavItem[] {
  return items.map((item) => ({
    ...item,
    href: resolveLegacyServiceHref(item.href),
    label: localizeNavLabel(item.label, translations),
    children: item.children
      ? localizeNavigation(item.children, translations)
      : undefined,
  }));
}

function localizeNavLabel(
  label: string,
  translations: PublicTranslationBundle,
) {
  const key = navTranslationKeys[label];

  if (!key) {
    return label;
  }

  return readPublicMessage(translations, "common", key, label);
}
