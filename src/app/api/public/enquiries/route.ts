import { NextResponse } from "next/server";

import { GENERIC_PUBLIC_ERROR } from "@/lib/safe-error";
import { jsonError, jsonOk, logServerError } from "@/server/http/response";
import { createServiceEnquiry } from "@/server/mutations/service-enquiry";
import { consumeProviderRateLimit } from "@/server/security/provider-rate-limit";

export const dynamic = "force-dynamic";

const SUCCESS_MESSAGE =
  "Thanks, your enquiry has been received. Our team will contact you shortly.";

export async function POST(request: Request) {
  const limit = await consumeProviderRateLimit({
    request,
    routeKey: "public-enquiry",
    limit: 5,
    windowSeconds: 600,
  });

  if (!limit.allowed) {
    return jsonError(
      limit.unavailable ? 503 : 429,
      limit.unavailable
        ? GENERIC_PUBLIC_ERROR
        : "Too many enquiries from this connection. Please try again in a few minutes.",
      { headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  try {
    const result = await createServiceEnquiry(request);

    switch (result.kind) {
      case "created":
      case "discarded":
        return jsonOk({ message: SUCCESS_MESSAGE }, { status: 201 });
      case "invalid":
        // Field errors are our own fixed copy keyed by known field names, so
        // they are safe to return and let the form highlight fields.
        return NextResponse.json(
          {
            ok: false,
            message: "Please fix the highlighted fields.",
            errors: result.errors,
          },
          { status: 422 },
        );
      case "unavailable":
        return jsonError(503, GENERIC_PUBLIC_ERROR);
      case "bad_request":
      default:
        return jsonError(400, GENERIC_PUBLIC_ERROR);
    }
  } catch (error) {
    logServerError("api.public.enquiries", error);
    return jsonError(500, GENERIC_PUBLIC_ERROR);
  }
}
