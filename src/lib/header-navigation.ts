import { resolveLegacyServiceHref } from "./service-routes.ts";
import type { NavItem } from "@/types/travel";

const TRAVEL_DESK_LEADING_ITEMS: NavItem[] = [
  { label: "Flights", href: "/enquire/flight" },
  { label: "Hotels", href: "/hotels" },
];

const DEFAULT_TRAVEL_DESK_REST: NavItem[] = [
  { label: "Transfers", href: "/enquire/transfers" },
  { label: "Car Rental", href: "/enquire/car-rental" },
  { label: "Insurance", href: "/enquire/insurance" },
  { label: "Assist Service", href: "/enquire/assist-service" },
  { label: "E-SIM", href: "/esim" },
];

const DEFAULT_HOLIDAYS_CHILDREN: NavItem[] = [
  { label: "Holiday Packages", href: "/trips" },
  { label: "Customised Packages", href: "/enquire/customized-packages" },
  { label: "Hajj & Umrah", href: "/hajj-umrah" },
];

const DEFAULT_VISA_CHILDREN: NavItem[] = [
  { label: "Gulf Visa", href: "/gulf-visa" },
  { label: "Global Visa", href: "/global-visa" },
];

const DEFAULT_CONCIERGE_CHILDREN: NavItem[] = [
  { label: "Private Jet Charter", href: "/enquire/private-jet" },
  { label: "Yacht Charter", href: "/enquire/yacht" },
  { label: "Restaurant Reservations", href: "/enquire/dining" },
  { label: "VIP Concierge", href: "/enquire/vip-concierge" },
];

function resolveItemHrefs(item: NavItem): NavItem {
  const children = item.children?.map(resolveItemHrefs);

  return {
    ...item,
    href: resolveLegacyServiceHref(item.href),
    hasDropdown: Boolean(item.hasDropdown || children?.length),
    children: children?.length ? children : undefined,
  };
}

function findItemByLabels(items: NavItem[], labels: string[]) {
  const normalized = new Set(labels.map((label) => label.trim().toLowerCase()));
  return items.find((item) => normalized.has(item.label.trim().toLowerCase()));
}

function buildTravelDeskChildren(cmsChildren?: NavItem[]): NavItem[] {
  const baseRest = cmsChildren?.length ? cmsChildren : DEFAULT_TRAVEL_DESK_REST;
  const blockedHrefs = new Set(TRAVEL_DESK_LEADING_ITEMS.map((item) => item.href));
  const blockedLabels = new Set(
    TRAVEL_DESK_LEADING_ITEMS.map((item) => item.label.trim().toLowerCase()),
  );
  const seen = new Set<string>();
  const rest: NavItem[] = [];

  for (const child of baseRest) {
    const resolved = resolveItemHrefs(child);
    const normalizedLabel = resolved.label.trim().toLowerCase();

    if (
      blockedHrefs.has(resolved.href) ||
      blockedLabels.has(normalizedLabel) ||
      seen.has(`${normalizedLabel}:${resolved.href}`)
    ) {
      continue;
    }

    seen.add(`${normalizedLabel}:${resolved.href}`);
    rest.push(resolved);
  }

  return [...TRAVEL_DESK_LEADING_ITEMS, ...rest];
}

/**
 * Shapes the header navigation into the approved left-to-right order:
 * Home - About Us - Travel Desk - Holidays - Visa - Concierge,
 * with Travel Desk listing Flights and Hotels first before the rest of its items.
 */
export function normalizeHeaderNavigation(items: NavItem[]): NavItem[] {
  const resolvedItems = items
    .filter((item) => item.label !== "Wellness" && item.label !== "Journal")
    .map(resolveItemHrefs);

  const homeItem = findItemByLabels(resolvedItems, ["Home"]);
  const aboutItem = findItemByLabels(resolvedItems, ["About Us", "About"]);
  const travelDeskItem = findItemByLabels(resolvedItems, ["Travel Desk"]);
  const holidaysItem = findItemByLabels(resolvedItems, ["Holidays"]);
  const visaItem = findItemByLabels(resolvedItems, ["Visa", "Visa Desk"]);
  const conciergeItem = findItemByLabels(resolvedItems, ["Concierge"]);

  return [
    {
      label: "Home",
      href: homeItem?.href && homeItem.href !== "/#about" ? homeItem.href : "/",
    },
    {
      label: "About Us",
      href: aboutItem?.href ?? "/#about",
    },
    {
      label: "Travel Desk",
      href: travelDeskItem?.href ?? "/enquire/transfers",
      hasDropdown: true,
      children: buildTravelDeskChildren(travelDeskItem?.children),
    },
    {
      label: "Holidays",
      href: holidaysItem?.href ?? "/trips",
      hasDropdown: true,
      children: holidaysItem?.children?.length
        ? holidaysItem.children
        : DEFAULT_HOLIDAYS_CHILDREN,
    },
    {
      label: "Visa",
      href: visaItem?.href ?? "/gulf-visa",
      hasDropdown: true,
      children: visaItem?.children?.length
        ? visaItem.children
        : DEFAULT_VISA_CHILDREN,
    },
    {
      label: "Concierge",
      href: conciergeItem?.href ?? "/enquire/vip-concierge",
      hasDropdown: true,
      children: conciergeItem?.children?.length
        ? conciergeItem.children
        : DEFAULT_CONCIERGE_CHILDREN,
    },
  ];
}
