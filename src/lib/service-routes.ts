/**
 * Where each service lives now that the homepage has no search box.
 *
 * Navigation rows in the CMS (and old shared links) still point at
 * `/?service=<key>#travel-search`. `resolveLegacyServiceHref` turns those into
 * the real page, so the header links go straight there and the homepage can
 * redirect any old link it still receives. Pure module.
 */

const DEDICATED_PAGES: Record<string, string> = {
  hotel: "/hotels",
  hotels: "/hotels",
  "e-sim": "/esim",
  esim: "/esim",
  packages: "/trips",
  wellness: "/trips",
  visa: "/gulf-visa",
  "hajj-umrah": "/hajj-umrah",
};

const ENQUIRY_SERVICES = new Set([
  "flight",
  "transfers",
  "car-rental",
  "insurance",
  "customized-packages",
  "assist-service",
  "cruise",
  "private-jet",
  "dining",
  "yacht",
  "vip-concierge",
]);

/** The page for a service key, or null when the key is unknown. */
export function serviceHref(service: string | null | undefined): string | null {
  if (!service) {
    return null;
  }

  if (Object.hasOwn(DEDICATED_PAGES, service)) {
    return DEDICATED_PAGES[service];
  }

  return ENQUIRY_SERVICES.has(service) ? `/enquire/${service}` : null;
}

/** Rewrites `/?service=x#travel-search` style links; other hrefs pass through. */
export function resolveLegacyServiceHref(href: string): string {
  const match = /^\/\?service=([a-z-]+)(?:#.*)?$/.exec(href);

  if (!match) {
    return href;
  }

  return serviceHref(match[1]) ?? "/#services";
}
