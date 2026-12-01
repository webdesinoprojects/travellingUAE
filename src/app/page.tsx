import { EsimPromoSection } from "@/components/home/EsimPromoSection";
import { Hero } from "@/components/home/Hero";
import { isHeroSearchService, type HeroSearchService } from "@/lib/hero-search";
import { Testimonials } from "@/components/home/Testimonials";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { getEsimPromoContent } from "@/server/public/esim-promo";
import { getPublicHomeContent } from "@/server/public/home";
import {
  getCurrentPublicLocale,
  getPublicTranslations,
  readPublicMessage,
} from "@/server/public/translations";
import type { SearchServiceKey } from "@/types/travel";

type HomeProps = {
  searchParams: Promise<{
    service?: string | string[];
  }>;
};

const serviceLabelMessages: Record<
  SearchServiceKey,
  { key: string; fallback: string }
> = {
  flight: { key: "nav.flight", fallback: "Flights" },
  hotel: { key: "nav.hotel", fallback: "Hotel" },
  packages: { key: "nav.packages", fallback: "Packages" },
  wellness: { key: "nav.wellness", fallback: "Wellness" },
  "hajj-umrah": { key: "nav.hajjUmrah", fallback: "Hajj & Umrah" },
  visa: { key: "nav.visa", fallback: "Visa" },
  transfers: { key: "nav.transfers", fallback: "Transfers" },
  "car-rental": { key: "nav.carRental", fallback: "Car Rental" },
  insurance: { key: "nav.insurance", fallback: "Insurance" },
  cruise: { key: "nav.cruise", fallback: "Cruise" },
  "customized-packages": {
    key: "nav.customizedPackages",
    fallback: "Customised Packages",
  },
  "assist-service": {
    key: "nav.assistService",
    fallback: "Assist Service",
  },
  "e-sim": { key: "nav.eSim", fallback: "E-SIM" },
};

/**
 * The homepage search only offers hotels and eSIMs. Any other `?service=`
 * (old links, the navbar's flight/holiday shortcuts) opens the hotel tab.
 */
function getInitialService(service?: string | string[]): HeroSearchService {
  const value = Array.isArray(service) ? service[0] : service;
  return isHeroSearchService(value) ? value : "hotel";
}

export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  const [homeContent, currentLocale, esimPromo] = await Promise.all([
    getPublicHomeContent(),
    getCurrentPublicLocale(),
    getEsimPromoContent(),
  ]);
  const [homeTranslations, commonTranslations] = await Promise.all([
    getPublicTranslations(currentLocale.code, "home"),
    getPublicTranslations(currentLocale.code, "common"),
  ]);
  const heroCopy = {
    title: homeContent.hero.title,
    description: homeContent.hero.subtitle,
    quickAccess: readPublicMessage(
      homeTranslations,
      "home",
      "hero.quickAccess",
      "Quick access",
    ),
    serviceLabels: Object.fromEntries(
      Object.entries(serviceLabelMessages).map(([service, message]) => [
        service,
        readPublicMessage(
          commonTranslations,
          "common",
          message.key,
          message.fallback,
        ),
      ]),
    ) as Partial<Record<SearchServiceKey, string>>,
    stats: [
      {
        value: "18+",
        label: readPublicMessage(
          homeTranslations,
          "home",
          "hero.stat.destinations",
          "Destination lanes",
        ),
      },
      {
        value: "24/7",
        label: readPublicMessage(
          homeTranslations,
          "home",
          "hero.stat.assistance",
          "Trip assistance",
        ),
      },
      {
        value: "4-step",
        label: readPublicMessage(
          homeTranslations,
          "home",
          "hero.stat.booking",
          "Booking journey",
        ),
      },
    ],
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <main>
        <Hero
          copy={heroCopy}
          media={homeContent.hero}
          initialService={getInitialService(params.service)}
        />
        {/*
          Only hotels and eSIMs are on sale right now, so the package/picks/
          services sections (SmartExclusives, PackageBento, ServicesStrip) are
          not rendered. Their CMS data and components are unchanged.
        */}
        <EsimPromoSection content={esimPromo} />
        {homeContent.testimonials.length > 0 ? (
          <Testimonials
            testimonials={homeContent.testimonials}
            section={homeContent.testimonialsSection}
          />
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
