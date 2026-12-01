"use client";

import { CalendarX2, Loader2, MapPin } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { HotelGuestRoom } from "@/types/hotels";

type Props = {
  hotelName: string;
  regionId: number;
  regionName: string | null;
  checkIn: string;
  checkOut: string;
  rooms: HotelGuestRoom[];
  residency: string;
  currency: string;
};

/**
 * Shown on a hotel page when the live availability check returns no rooms for
 * the chosen dates. Offers the nearest useful next step instead of a dead end:
 * the same dates and guests across the whole area, or new dates.
 */
export function HotelNoRoomsPanel({
  hotelName,
  regionId,
  regionName,
  checkIn,
  checkOut,
  rooms,
  residency,
  currency,
}: Props) {
  const router = useRouter();
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const areaLabel = regionName ?? "this area";

  async function searchArea() {
    setSearching(true);
    setError(null);
    try {
      const response = await fetch("/api/public/hotels/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          providerRegionId: regionId,
          destinationName: regionName ?? hotelName,
          checkIn,
          checkOut,
          residency,
          rooms,
          currency,
          language: "en",
        }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        data?: { searchId?: string };
        message?: string;
      };
      if (!response.ok || !payload.ok || !payload.data?.searchId) {
        throw new Error(payload.message || "Hotel search is unavailable.");
      }
      router.push(`/hotels?search=${encodeURIComponent(payload.data.searchId)}`);
    } catch (caught) {
      setError(
        caught instanceof Error && caught.message
          ? caught.message
          : "We could not search hotels right now. Please try again.",
      );
      setSearching(false);
    }
  }

  return (
    <div className="mt-5 rounded-lg border border-border-soft bg-surface-muted p-6">
      <div className="flex items-start gap-3">
        <CalendarX2 className="mt-0.5 size-6 shrink-0 text-brand-brown" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-lg font-black">No rooms available for these dates</p>
          <p className="mt-1 text-sm text-brand-navy/65 dark:text-white/65">
            {hotelName} has no rooms left for {checkIn} to {checkOut} with this
            occupancy. Try other hotels nearby or different dates.
          </p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={searchArea}
          disabled={searching}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-blue px-5 text-sm font-extrabold text-white transition hover:bg-brand-navy disabled:cursor-wait disabled:opacity-70"
        >
          {searching ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <MapPin className="size-4" aria-hidden="true" />
          )}
          {searching ? "Checking hotels…" : `See available hotels in ${areaLabel}`}
        </button>
        <Link
          href="/?service=hotel#travel-search"
          className="inline-flex min-h-11 items-center rounded-lg border border-border-soft bg-white px-5 text-sm font-extrabold text-brand-navy transition hover:bg-[#fffaf2] dark:bg-white/10 dark:text-white"
        >
          Change dates
        </Link>
      </div>
      {searching ? (
        <p className="mt-3 text-xs font-semibold text-brand-navy/55 dark:text-white/55">
          Checking live availability. This can take up to 15 seconds.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 text-sm font-bold text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
