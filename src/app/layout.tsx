import type { Metadata } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { cookies } from "next/headers";
import { AppChrome } from "@/components/layout/AppChrome";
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

export const metadata: Metadata = {
  title: "Fly Time | Luxury Travel & Lifestyle Concierge, Dubai",
  description:
    "Fly Time is a Dubai travel and lifestyle concierge: flights and private jets, luxury hotels, holiday packages, eSIMs, visas, Hajj & Umrah, chauffeurs, dining and VIP arrangements.",
};

const navTranslationKeys: Record<string, string> = {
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
  Packages: "nav.packages",
  Wellness: "nav.wellness",
  "Travel Desk": "nav.travelDesk",
  "Hajj & Umrah": "nav.hajjUmrah",
  Visa: "nav.visa",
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
  const commonTranslations = await getPublicTranslations(
    currentLocale.code,
    "common",
  );
  const localizedNavItems = localizeNavigation(
    withConciergeMenu(
      navItems.filter(
        (item) => item.label !== "Wellness" && item.label !== "Journal",
      ),
    ),
    commonTranslations,
  );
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
      className={`${jost.variable} ${cormorant.variable} h-full scroll-smooth antialiased`}
    >
      <head>
        {/* Apply the saved/system theme before first paint: avoids a light
            flash for dark-mode users. ThemeToggle reads the same class. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-background text-foreground">
        <AppChrome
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

/**
 * The concierge services (enquiry only) are not CMS navigation rows yet, so
 * the menu is added here unless an editor already created one.
 */
const CONCIERGE_MENU: NavItem = {
  label: "Concierge",
  href: "/enquire/vip-concierge",
  hasDropdown: true,
  children: [
    { label: "Private Jet Charter", href: "/enquire/private-jet" },
    { label: "Yacht Charter", href: "/enquire/yacht" },
    { label: "Restaurant Reservations", href: "/enquire/dining" },
    { label: "VIP Concierge", href: "/enquire/vip-concierge" },
  ],
};

function withConciergeMenu(items: NavItem[]): NavItem[] {
  if (items.some((item) => item.label === CONCIERGE_MENU.label)) {
    return items;
  }

  return [...items, CONCIERGE_MENU];
}
