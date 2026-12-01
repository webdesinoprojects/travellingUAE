"use client";

import { useState } from "react";

import { HeroEsimSearch } from "@/components/home/HeroEsimSearch";
import { HeroHotelSearch } from "@/components/home/HeroHotelSearch";
import { TravelIcon } from "@/components/ui/TravelIcon";
import type { HeroSearchService } from "@/lib/hero-search";
import type { HeroTab, SearchServiceKey } from "@/types/travel";

const HERO_TABS: Array<HeroTab & { service: HeroSearchService }> = [
  { label: "Hotels", icon: "hotel", service: "hotel" },
  { label: "eSIM", icon: "sim", service: "e-sim" },
];

type HeroSearchProps = {
  initialService: HeroSearchService;
  serviceLabels: Partial<Record<SearchServiceKey, string>>;
};

export function HeroSearch({ initialService, serviceLabels }: HeroSearchProps) {
  const [selectedService, setSelectedService] =
    useState<HeroSearchService>(initialService);

  function handleServiceSelect(service: HeroSearchService) {
    setSelectedService(service);

    if (typeof window === "undefined") return;

    const url = new URL(window.location.href);
    url.searchParams.set("service", service);
    url.hash = "travel-search";
    window.history.replaceState(null, "", url);
  }

  return (
    <section
      id="travel-search"
      className="mt-8 w-full scroll-mt-28 rounded-lg border border-white/22 bg-white/14 p-3 backdrop-blur-xl"
      aria-label="Travel search"
    >
      <div
        role="tablist"
        aria-label="Choose what to search"
        className="mb-3 flex flex-wrap gap-2"
      >
        {HERO_TABS.map((tab) => {
          const isActive = selectedService === tab.service;
          return (
            <button
              key={tab.service}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleServiceSelect(tab.service)}
              className={`flex min-h-10 shrink-0 items-center gap-2 rounded-lg border px-4 text-sm font-extrabold transition ${
                isActive
                  ? "border-brand-sand bg-brand-sand text-brand-navy"
                  : "border-white/24 bg-white/12 text-white hover:bg-white/18"
              }`}
            >
              <TravelIcon icon={tab.icon} className="size-4" />
              {serviceLabels[tab.service] ?? tab.label}
            </button>
          );
        })}
      </div>

      {selectedService === "hotel" ? <HeroHotelSearch /> : <HeroEsimSearch />}
    </section>
  );
}
