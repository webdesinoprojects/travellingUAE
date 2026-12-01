/**
 * Services offered in the homepage search. The client currently sells only
 * live hotels (RateHawk) and eSIMs (Airhub), so the other services' search
 * forms (flights, packages, Hajj & Umrah, transfers...) are not shown. Their
 * pages and API routes are untouched; to bring one back, add it here and in
 * the tabs/forms of `src/components/home/HeroSearch.tsx`.
 *
 * Plain module (no "use client"): the server homepage reads it too.
 */
export const HERO_SEARCH_SERVICES = ["hotel", "e-sim"] as const;

export type HeroSearchService = (typeof HERO_SEARCH_SERVICES)[number];

export function isHeroSearchService(value: unknown): value is HeroSearchService {
  return (
    typeof value === "string" &&
    (HERO_SEARCH_SERVICES as readonly string[]).includes(value)
  );
}
