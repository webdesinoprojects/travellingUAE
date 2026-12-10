import assert from "node:assert/strict";
import test from "node:test";

import { normalizeHeaderNavigation } from "./header-navigation.ts";
import type { NavItem } from "@/types/travel";

test("normalizeHeaderNavigation orders top-level links and puts Flights + Hotels first in Travel Desk", () => {
  const legacyCmsNav: NavItem[] = [
    { label: "Flights", href: "/?service=flight#travel-search" },
    {
      label: "Visa Desk",
      href: "/?service=visa#travel-search",
      hasDropdown: true,
      children: [
        { label: "Gulf Visa", href: "/gulf-visa" },
        { label: "Global Visa", href: "/global-visa" },
      ],
    },
    {
      label: "Holidays",
      href: "/?service=packages#travel-search",
      hasDropdown: true,
      children: [
        { label: "Holiday Packages", href: "/?service=packages#travel-search" },
        {
          label: "Customised Packages",
          href: "/?service=customized-packages#travel-search",
        },
        { label: "Hajj & Umrah", href: "/hajj-umrah" },
      ],
    },
    { label: "Wellness", href: "/?service=wellness#travel-search" },
    {
      label: "Travel Desk",
      href: "/?service=transfers#travel-search",
      hasDropdown: true,
      children: [
        { label: "Transfers", href: "/?service=transfers#travel-search" },
        { label: "Car Rental", href: "/?service=car-rental#travel-search" },
        { label: "Insurance", href: "/?service=insurance#travel-search" },
        { label: "Assist Service", href: "/?service=assist-service#travel-search" },
        { label: "E-SIM", href: "/?service=e-sim#travel-search" },
      ],
    },
    { label: "Hajj & Umrah", href: "/hajj-umrah" },
    { label: "Journal", href: "/journal" },
  ];

  const result = normalizeHeaderNavigation(legacyCmsNav);

  assert.deepEqual(
    result.map((item) => item.label),
    ["Home", "About Us", "Travel Desk", "Holidays", "Visa", "Concierge"],
  );
  assert.equal(result[0]?.href, "/");
  assert.equal(result[1]?.href, "/#about");

  assert.deepEqual(
    result[2]?.children?.map((child) => ({ label: child.label, href: child.href })),
    [
      { label: "Flights", href: "/enquire/flight" },
      { label: "Hotels", href: "/hotels" },
      { label: "Transfers", href: "/enquire/transfers" },
      { label: "Car Rental", href: "/enquire/car-rental" },
      { label: "Insurance", href: "/enquire/insurance" },
      { label: "Assist Service", href: "/enquire/assist-service" },
      { label: "E-SIM", href: "/esim" },
    ],
  );

  assert.deepEqual(
    result[4]?.children?.map((child) => ({ label: child.label, href: child.href })),
    [
      { label: "Gulf Visa", href: "/gulf-visa" },
      { label: "Global Visa", href: "/global-visa" },
    ],
  );
});

test("normalizeHeaderNavigation deduplicates Flights and Hotels if already present in Travel Desk", () => {
  const cmsNav: NavItem[] = [
    {
      label: "Travel Desk",
      href: "/enquire/transfers",
      hasDropdown: true,
      children: [
        { label: "Transfers", href: "/enquire/transfers" },
        { label: "Hotels", href: "/hotels" },
        { label: "Flights", href: "/enquire/flight" },
        { label: "E-SIM", href: "/esim" },
      ],
    },
  ];

  const result = normalizeHeaderNavigation(cmsNav);
  const travelDesk = result.find((item) => item.label === "Travel Desk");

  assert.deepEqual(
    travelDesk?.children?.map((child) => child.label),
    ["Flights", "Hotels", "Transfers", "E-SIM"],
  );
});
