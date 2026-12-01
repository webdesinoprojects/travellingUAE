import { cookies } from "next/headers";

import { jsonError, jsonOk, logServerError } from "@/server/http/response";
import { SESSION_COOKIE, startPackageCheckout } from "@/server/itinerary/dal";
import { consumeProviderRateLimit } from "@/server/security/provider-rate-limit";
import { hasSupabaseAdminEnv } from "@/server/supabase/client";

export const dynamic = "force-dynamic";

/**
 * "Book this package": starts a checkout session for the trip as published
 * and returns the checkout URL. Options the customer already changed in the
 * builder are kept.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ destination: string; trip: string }> },
) {
  if (!hasSupabaseAdminEnv()) {
    return jsonError(503, "Online booking is not available right now.");
  }

  const limit = await consumeProviderRateLimit({
    request,
    routeKey: "trip-book-package",
    limit: 20,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return jsonError(
      limit.unavailable ? 503 : 429,
      "Too many requests. Please wait a moment and try again.",
      { headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  try {
    const { destination, trip } = await context.params;
    const cookieStore = await cookies();
    const session = await startPackageCheckout({
      destinationSlug: destination,
      tripSlug: trip,
      request,
      cookieStore,
    });

    if (!session) {
      return jsonError(404, "This package is not available for booking.");
    }

    const response = jsonOk(
      {
        checkoutUrl: `/trips/${encodeURIComponent(destination)}/${encodeURIComponent(trip)}/checkout`,
      },
      { status: 201 },
    );
    response.cookies.set(SESSION_COOKIE, session.sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: session.maxAge,
    });

    return response;
  } catch (error) {
    logServerError("api.public.trip.book", error);
    return jsonError(500);
  }
}
