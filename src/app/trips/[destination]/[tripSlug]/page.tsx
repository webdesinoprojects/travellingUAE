import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TripDetail } from "@/components/trips/TripDetail";
import { getTripItineraryDTO } from "@/server/itinerary/dal";
import { hasSupabaseAdminEnv } from "@/server/supabase/client";
import {
  getPublicTripDestination,
  getPublicTripPackage,
} from "@/server/public/dal";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ destination: string; tripSlug: string }>;
}): Promise<Metadata> {
  const { destination, tripSlug } = await params;
  const pkg = await getPublicTripPackage(destination, tripSlug);

  if (!pkg) {
    return {
      title: "Trip Not Found | Fly Time",
    };
  }

  return {
    title: `${pkg.title} | Fly Time`,
    description: pkg.overview,
  };
}

export default async function TripPackagePage({
  params,
}: {
  params: Promise<{ destination: string; tripSlug: string }>;
}) {
  const { destination, tripSlug } = await params;
  const [tripDestination, pkg, itinerary] = await Promise.all([
    getPublicTripDestination(destination),
    getPublicTripPackage(destination, tripSlug),
    getTripItineraryDTO(destination, tripSlug),
  ]);

  if (!tripDestination || !pkg) {
    notFound();
  }

  // Online checkout needs the database (selection sessions + bookings).
  // Without it, "Book this package" falls back to the enquiry form.
  const bookingMode = hasSupabaseAdminEnv() ? "checkout" : "enquiry";
  const enquiryParams = new URLSearchParams({
    destination: tripDestination.name,
    notes: `I would like to book the "${pkg.title}" package (${pkg.durationLabel}).`,
  });
  const enquiryHref = `/enquire/customized-packages?${enquiryParams.toString()}`;

  return (
    <TripDetail
      destination={tripDestination}
      pkg={pkg}
      itinerary={itinerary}
      bookingMode={bookingMode}
      enquiryHref={enquiryHref}
    />
  );
}
