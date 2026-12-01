import "server-only";

import { GENERIC_PUBLIC_ERROR } from "@/lib/safe-error";
import {
  readDateString,
  readJsonObject,
  readNumber,
  readString,
  requireEmail,
} from "@/server/http/validation";
import {
  getSupabaseAdminClient,
  hasSupabaseAdminEnv,
} from "@/server/supabase/client";
import { hashSelectionSessionToken } from "@/server/itinerary/dal";
import type { ValidatedCheckoutGuestRoom } from "@/server/providers/ratehawk/booking/checkout-guests";

import type { MutationResult } from "@/server/mutations/newsletter";

type ResolvedTrip = {
  tripId?: string;
  destinationId?: string;
};

export async function createBooking(
  request: Request,
  optionSessionToken?: string,
): Promise<MutationResult> {
  if (!hasSupabaseAdminEnv()) {
    return {
      ok: false,
      message: GENERIC_PUBLIC_ERROR,
    };
  }

  const body = await readJsonObject(request);
  // Accept firstName+lastName (new checkout form) or legacy fullName for backward-compat.
  const firstName = readString(body, "firstName", { min: 1, max: 80 });
  const lastName = readString(body, "lastName", { min: 1, max: 80 });
  const legacyFullName = readString(body, "fullName", { min: 2, max: 120 });
  const resolvedFirst = firstName ?? (legacyFullName ?? "");
  const resolvedLast = lastName ?? "";
  const fullName = resolvedFirst && resolvedLast
    ? `${resolvedFirst} ${resolvedLast}`
    : resolvedFirst || legacyFullName || "";
  if (!fullName || fullName.length < 2) {
    return { ok: false, message: "Please provide your name." };
  }
  const email = requireEmail(
    readString(body, "email", { max: 180, required: true }),
  );
  const phone = readString(body, "phone", {
    min: 5,
    max: 40,
    required: true,
  })!;
  const nationality = readString(body, "nationality", { max: 80 });
  const destinationSlug = readString(body, "destinationSlug", { max: 120 });
  const tripSlug = readString(body, "tripSlug", { max: 160 });
  const travelDate = readDateString(body, "travelDate");
  const travelersCount = Math.round(
    readNumber(body, "travelersCount", { min: 1, max: 50, fallback: 1 }) ?? 1,
  );
  const message = readString(body, "message", { max: 2000 });
  const supabase = getSupabaseAdminClient();
  const resolvedTrip = await resolveTrip({
    destinationSlug,
    tripSlug,
  });
  const optionSessionId = await resolveOptionSessionId({
    optionSessionToken,
    tripId: resolvedTrip.tripId,
  });
  const result = await supabase.from("bookings").insert({
    trip_id: resolvedTrip.tripId,
    destination_id: resolvedTrip.destinationId,
    customer_name: fullName,
    customer_first_name: firstName ?? null,
    customer_last_name: lastName ?? null,
    customer_email: email,
    customer_phone: phone,
    nationality,
    travelers_count: travelersCount,
    travel_date: travelDate,
    message,
    option_session_id: optionSessionId,
    metadata: {
      source: "website",
      destinationSlug,
      tripSlug,
    },
  });

  if (result.error) {
    throw result.error;
  }

  return {
    ok: true,
    message: "Your booking request has been received.",
  };
}

// Stripe payment booking helpers.

/**
 * Create a booking in payment_status='pending' before a Stripe Checkout session is created.
 * Records the planned charge amount so we can verify it matches the actual Stripe charge.
 * Returns the new booking UUID.
 */
export async function createPaymentPendingBooking({
  tripId,
  destinationSlug,
  tripSlug,
  firstName,
  lastName,
  email,
  phone,
  nationality,
  travelersCount,
  travelDate,
  message,
  optionSessionToken,
  totalPayableAmount,
  totalPayableCurrency,
  pricingSnapshot,
  trustedUserIp,
  checkoutGuestRooms,
}: {
  tripId: string;
  destinationSlug: string;
  tripSlug: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  nationality?: string | null;
  travelersCount: number;
  travelDate?: string;
  message?: string | null;
  optionSessionToken?: string;
  /** Full trip total payable (base x travelers + option deltas). */
  totalPayableAmount: number;
  totalPayableCurrency: string;
  pricingSnapshot: {
    basePricePerTraveler: number;
    travelersCount: number;
    baseSubtotal: number;
    selectedOptionsSubtotal: number;
    totalPayable: number;
    currency: string;
    selectedSegmentIds?: string[];
  };
  trustedUserIp?: string | null;
  checkoutGuestRooms?: ValidatedCheckoutGuestRoom[] | null;
}): Promise<string> {
  const supabase = getSupabaseAdminClient();
  const optionSessionId = await resolveOptionSessionId({ optionSessionToken, tripId });

  const result = await supabase
    .from("bookings")
    .insert({
      trip_id: tripId,
      customer_name: `${firstName} ${lastName}`.trim(),
      customer_first_name: firstName,
      customer_last_name: lastName,
      customer_email: email,
      customer_phone: phone,
      nationality: nationality ?? null,
      travelers_count: travelersCount,
      travel_date: travelDate ?? null,
      message: message ?? null,
      option_session_id: optionSessionId,
      payment_status: "pending",
      metadata: {
        source: "stripe_checkout",
        charge_type: "full_trip",
        planned_charge_amount: totalPayableAmount,
        planned_charge_currency: totalPayableCurrency,
        destinationSlug,
        tripSlug,
        pricing_snapshot: pricingSnapshot,
        ...(trustedUserIp ? { user_ip: trustedUserIp } : {}),
        ...(checkoutGuestRooms && checkoutGuestRooms.length > 0
          ? { checkout_guest_rooms: checkoutGuestRooms }
          : {}),
      },
    })
    .select("id")
    .single();

  if (result.error) throw result.error;
  return (result.data as { id: string }).id;
}

/** After Stripe session is created, link its ID to the booking row. */
export async function linkStripeSessionToBooking({
  bookingId,
  stripeSessionId,
}: {
  bookingId: string;
  stripeSessionId: string;
}): Promise<void> {
  const supabase = getSupabaseAdminClient();
  const result = await supabase
    .from("bookings")
    .update({ stripe_checkout_session_id: stripeSessionId })
    .eq("id", bookingId)
    .eq("payment_status", "pending");
  if (result.error) throw result.error;
}

/**
 * Cancel a pending booking that has no linked Stripe session (orphan cleanup).
 * Only applies to bookings in 'pending' state to avoid clobbering real data.
 */
export async function cancelOrphanBooking(bookingId: string): Promise<void> {
  const supabase = getSupabaseAdminClient();
  // Use 'failed' to mark it as a non-chargeable dead record.
  const result = await supabase
    .from("bookings")
    .update({ payment_status: "failed" })
    .eq("id", bookingId)
    .eq("payment_status", "pending")
    .is("stripe_checkout_session_id", null);
  if (result.error) {
    // Log only - the booking being left in 'pending' is not a security issue, just DB cleanup debt.
    console.error("[bookings.cancelOrphanBooking]", result.error.message);
  }
}

/**
 * Idempotent status update by Stripe checkout session ID.
 * Guards:
 *   - 'paid' is terminal - never overwritten.
 *   - 'expired' and 'failed' only apply from 'pending' (prevent downgrading a confirmed payment).
 * Throws on DB error so the webhook caller can return 5xx and trigger Stripe retry.
 */
export async function updatePaymentStatusBySession({
  stripeSessionId,
  paymentStatus,
  stripePaymentIntentId,
  paidAmountUnits,
  paidCurrency,
}: {
  stripeSessionId: string;
  paymentStatus: "paid" | "failed" | "expired";
  stripePaymentIntentId?: string | null;
  /** Stripe amount_total (smallest units) - only set when paymentStatus='paid'. */
  paidAmountUnits?: number | null;
  paidCurrency?: string | null;
}): Promise<void> {
  const supabase = getSupabaseAdminClient();
  const patch: Record<string, unknown> = { payment_status: paymentStatus };

  if (stripePaymentIntentId) patch.stripe_payment_intent_id = stripePaymentIntentId;

  if (paymentStatus === "paid") {
    patch.paid_at = new Date().toISOString();
    if (paidAmountUnits != null && paidCurrency) {
      // Convert from Stripe smallest units to major units for storage.
      const { fromStripeAmount } = await import("@/server/payments/stripe");
      patch.paid_amount = fromStripeAmount(paidAmountUnits, paidCurrency);
      patch.paid_currency = paidCurrency.toUpperCase();
    }
  }

  // 'paid' is terminal - never downgrade it.
  // For 'expired'/'failed', only apply from 'pending' to prevent regressing a confirmed payment.
  const query = supabase
    .from("bookings")
    .update(patch)
    .eq("stripe_checkout_session_id", stripeSessionId);

  const guardedQuery =
    paymentStatus === "paid"
      ? query.neq("payment_status", "paid") // idempotent if already paid
      : query.eq("payment_status", "pending"); // expired/failed only from pending

  const result = await guardedQuery;
  if (result.error) throw result.error;
  // 0 rows affected = already processed (idempotent success) or session not found - both fine.
}

/**
 * Idempotent status update by internal booking ID (used for payment_intent.payment_failed).
 * 'paid' is terminal and will not be overwritten.
 */
export async function updatePaymentStatusByBookingId({
  bookingId,
  paymentStatus,
}: {
  bookingId: string;
  paymentStatus: "paid" | "failed" | "expired";
}): Promise<void> {
  const supabase = getSupabaseAdminClient();
  const result = await supabase
    .from("bookings")
    .update({ payment_status: paymentStatus })
    .eq("id", bookingId)
    .neq("payment_status", "paid"); // paid is terminal
  if (result.error) throw result.error;
}

export type SuccessPageResult =
  | { status: "pending" | "failed" | "expired" | "not_found" }
  | {
      status: "paid";
      reference: string;
      customerName: string;
      customerEmail: string;
      paidAmount: number | null;
      paidCurrency: string | null;
      travelDate: string | null;
      tripTitle: string;
    };

/**
 * Verify a Stripe session ID belongs to a booking for THIS specific trip/destination.
 * Prevents a valid Stripe session from a different trip from showing a success state.
 * Returns booking details when paid so the success page can show a proper confirmation.
 */
export async function getBookingPaymentForSuccessPage({
  stripeSessionId,
  destinationSlug,
  tripSlug,
}: {
  stripeSessionId: string;
  destinationSlug: string;
  tripSlug: string;
}): Promise<SuccessPageResult> {
  const supabase = getSupabaseAdminClient();

  // Resolve trip ID and title from slugs to gate the booking lookup.
  const tripResult = await supabase
    .from("trips")
    .select("id, title, destinations!inner(slug)")
    .eq("slug", tripSlug)
    .maybeSingle();

  if (tripResult.error) throw tripResult.error;
  if (!tripResult.data) return { status: "not_found" };

  const trip = tripResult.data as {
    id: string;
    title: string;
    destinations: { slug: string } | { slug: string }[];
  };
  const destSlug = Array.isArray(trip.destinations)
    ? trip.destinations[0]?.slug
    : trip.destinations.slug;
  if (destSlug !== destinationSlug) return { status: "not_found" };

  // Look up booking by session ID AND trip ID - both must match.
  const bookingResult = await supabase
    .from("bookings")
    .select("id, payment_status, customer_name, customer_email, paid_amount, paid_currency, travel_date")
    .eq("stripe_checkout_session_id", stripeSessionId)
    .eq("trip_id", trip.id)
    .maybeSingle();

  if (bookingResult.error) throw bookingResult.error;
  if (!bookingResult.data) return { status: "not_found" };

  let row = bookingResult.data as {
    id: string;
    payment_status: string | null;
    customer_name: string;
    customer_email: string;
    paid_amount: number | null;
    paid_currency: string | null;
    travel_date: string | null;
  };

  // The webhook is the primary way a booking becomes paid, but it can arrive
  // after the customer is redirected here (or not at all if the endpoint is
  // misconfigured). Ask Stripe directly so a paying customer never gets stuck
  // on "Confirming your payment". "failed" is included because a customer can
  // retry with another card on the same Checkout session after a decline.
  if (row.payment_status === "pending" || row.payment_status === "failed") {
    const confirmed = await confirmPaidFromStripe({
      bookingId: row.id,
      stripeSessionId,
    });

    if (confirmed) {
      const refreshed = await supabase
        .from("bookings")
        .select("id, payment_status, customer_name, customer_email, paid_amount, paid_currency, travel_date")
        .eq("id", row.id)
        .single();

      if (refreshed.error) throw refreshed.error;
      row = refreshed.data as typeof row;
    }
  }

  if (row.payment_status === "paid") {
    return {
      status: "paid",
      reference: row.id.slice(-8).toUpperCase(),
      customerName: row.customer_name,
      customerEmail: row.customer_email,
      paidAmount: row.paid_amount,
      paidCurrency: row.paid_currency,
      travelDate: row.travel_date,
      tripTitle: trip.title,
    };
  }

  return { status: (row.payment_status as "pending" | "failed" | "expired") ?? "not_found" };
}

/**
 * Checks the Checkout session with Stripe and, when Stripe reports it paid
 * for this exact booking, records the payment the same way the webhook does
 * (updatePaymentStatusBySession is idempotent and never downgrades "paid").
 * Returns true when the booking was confirmed as paid. Any Stripe error is
 * logged and treated as "not confirmed yet", so the page falls back to the
 * pending state instead of failing.
 */
async function confirmPaidFromStripe({
  bookingId,
  stripeSessionId,
}: {
  bookingId: string;
  stripeSessionId: string;
}): Promise<boolean> {
  const { getStripe, hasStripeEnv } = await import("@/server/payments/stripe");

  if (!hasStripeEnv()) {
    return false;
  }

  try {
    const session = await getStripe().checkout.sessions.retrieve(stripeSessionId);

    // The session must belong to this booking (set server-side at creation),
    // so a session id from another booking can't mark this one paid.
    if (session.metadata?.booking_id !== bookingId || session.payment_status !== "paid") {
      return false;
    }

    await updatePaymentStatusBySession({
      stripeSessionId: session.id,
      paymentStatus: "paid",
      stripePaymentIntentId:
        typeof session.payment_intent === "string" ? session.payment_intent : null,
      paidAmountUnits: session.amount_total ?? null,
      paidCurrency: session.currency ?? null,
    });

    return true;
  } catch (error) {
    const { logServerError } = await import("@/server/http/response");
    logServerError("checkout.success.stripe-confirm", error);
    return false;
  }
}

// Shared helpers.

async function resolveOptionSessionId({
  optionSessionToken,
  tripId,
}: {
  optionSessionToken?: string;
  tripId?: string;
}) {
  if (!optionSessionToken || !tripId) {
    return undefined;
  }

  const supabase = getSupabaseAdminClient();
  const result = await supabase
    .from("trip_option_selection_sessions")
    .select("id")
    .eq("session_token_hash", hashSelectionSessionToken(optionSessionToken))
    .eq("trip_id", tripId)
    .eq("status", "draft")
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (result.error) {
    throw result.error;
  }

  return (result.data as { id?: string } | null)?.id;
}

async function resolveTrip({
  destinationSlug,
  tripSlug,
}: {
  destinationSlug?: string;
  tripSlug?: string;
}): Promise<ResolvedTrip> {
  if (!destinationSlug && !tripSlug) {
    return {};
  }

  const supabase = getSupabaseAdminClient();
  const destinationResult = destinationSlug
    ? await supabase
        .from("destinations")
        .select("id")
        .eq("slug", destinationSlug)
        .maybeSingle()
    : null;

  if (destinationResult?.error) {
    throw destinationResult.error;
  }

  const destinationId = destinationResult?.data?.id as string | undefined;

  if (!tripSlug) {
    return { destinationId };
  }

  const tripQuery = supabase.from("trips").select("id,destination_id").eq("slug", tripSlug);
  const tripResult = destinationId
    ? await tripQuery.eq("destination_id", destinationId).maybeSingle()
    : await tripQuery.maybeSingle();

  if (tripResult.error) {
    throw tripResult.error;
  }

  return {
    tripId: tripResult.data?.id as string | undefined,
    destinationId:
      (tripResult.data?.destination_id as string | undefined) ?? destinationId,
  };
}
