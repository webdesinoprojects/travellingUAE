import "server-only";

import {
  ENQUIRY_HONEYPOT_FIELD,
  ENQUIRY_MAX_BODY_BYTES,
  ENQUIRY_MIN_FILL_MS,
  ENQUIRY_SOURCE,
  SERVICE_ENQUIRIES,
  buildServiceEnquiryMessage,
  displayValue,
  validateServiceEnquiry,
  type EnquiryFieldErrors,
  type ValidatedServiceEnquiry,
} from "@/lib/service-enquiry";
import { isRecord, type UnknownRecord } from "@/server/http/validation";
import { logServerError } from "@/server/http/response";
import { sendResendEmail } from "@/server/esim/email/resend-client";
import {
  getSupabaseAdminClient,
  hasSupabaseAdminEnv,
} from "@/server/supabase/client";

export type ServiceEnquiryResult =
  | { kind: "created" }
  /** Looks like a bot: respond as if it succeeded, store nothing. */
  | { kind: "discarded" }
  | { kind: "invalid"; errors: EnquiryFieldErrors }
  | { kind: "bad_request" }
  | { kind: "unavailable" };

export async function createServiceEnquiry(
  request: Request,
): Promise<ServiceEnquiryResult> {
  if (!isSameOriginRequest(request)) {
    return { kind: "bad_request" };
  }

  const body = await readLimitedJson(request);

  if (!body) {
    return { kind: "bad_request" };
  }

  if (isLikelyBot(body)) {
    return { kind: "discarded" };
  }

  const validation = validateServiceEnquiry(body.service, body);

  if (!validation.ok) {
    return { kind: "invalid", errors: validation.errors };
  }

  if (!hasSupabaseAdminEnv()) {
    return { kind: "unavailable" };
  }

  const data = validation.data;
  const config = SERVICE_ENQUIRIES[data.service];
  const message = buildServiceEnquiryMessage(data);
  const result = await getSupabaseAdminClient()
    .from("contact_submissions")
    .insert({
      full_name: data.contact.fullName,
      email: data.contact.email,
      phone: data.contact.phone,
      subject: config.subject,
      message,
      metadata: {
        source: ENQUIRY_SOURCE,
        service: data.service,
        details: data.details,
        nationality: data.contact.nationality || undefined,
        travelDate: config.primaryDateField
          ? data.details[config.primaryDateField]
          : undefined,
        travelers: config.primaryCountField
          ? data.details[config.primaryCountField]
          : undefined,
        consentAt: new Date().toISOString(),
      },
    });

  if (result.error) {
    throw result.error;
  }

  // Email after the insert so a provider failure never loses the lead.
  await notifyAdmin(data, message).catch((error) => {
    logServerError("enquiry.notify", error);
  });

  return { kind: "created" };
}

/**
 * Browsers always send Origin on cross-site POSTs. Reject a mismatching
 * Origin so other sites can't post enquiries through a visitor's browser.
 * Requests without Origin (server-to-server, smoke tests) are allowed and
 * still rate limited.
 */
function isSameOriginRequest(request: Request) {
  const origin = request.headers.get("origin");

  if (!origin) return true;

  try {
    const originHost = new URL(origin).host;
    const requestHost =
      request.headers.get("x-forwarded-host") ??
      request.headers.get("host") ??
      new URL(request.url).host;

    return originHost === requestHost;
  } catch {
    return false;
  }
}

async function readLimitedJson(request: Request): Promise<UnknownRecord | null> {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);

  if (declaredLength > ENQUIRY_MAX_BODY_BYTES) return null;

  const raw = await request.text().catch(() => "");

  if (!raw || new TextEncoder().encode(raw).length > ENQUIRY_MAX_BODY_BYTES) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function isLikelyBot(body: UnknownRecord) {
  const honeypot = body[ENQUIRY_HONEYPOT_FIELD];

  if (typeof honeypot === "string" && honeypot.trim() !== "") return true;

  const startedAt = Number(body.startedAt);

  if (!Number.isFinite(startedAt) || startedAt <= 0) return true;

  const elapsed = Date.now() - startedAt;

  // Too fast to be a human, or a timestamp from the future / more than a day old.
  return elapsed < ENQUIRY_MIN_FILL_MS || elapsed > 24 * 60 * 60 * 1000;
}

async function notifyAdmin(data: ValidatedServiceEnquiry, message: string) {
  const to = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();

  if (!to || !process.env.RESEND_API_KEY?.trim()) return;

  const config = SERVICE_ENQUIRIES[data.service];
  const rows = [
    ["Name", data.contact.fullName],
    ["Email", data.contact.email],
    ["Phone", data.contact.phone],
    ...(data.contact.nationality ? [["Nationality", data.contact.nationality]] : []),
    ...config.fields
      .filter((field) => data.details[field.key] !== undefined)
      .map((field) => [field.label, displayValue(field, data.details[field.key])]),
  ];

  const html = `<h2>${escapeHtml(config.subject)}</h2><table cellpadding="6">${rows
    .map(
      ([label, value]) =>
        `<tr><td><strong>${escapeHtml(label)}</strong></td><td style="white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
    )
    .join("")}</table>`;

  await sendResendEmail({
    to,
    subject: `New ${config.subject.toLowerCase()} - ${data.contact.fullName}`,
    html,
    text: `${message}\n\nName: ${data.contact.fullName}\nEmail: ${data.contact.email}\nPhone: ${data.contact.phone}`,
    scope: "service-enquiry-admin",
  });
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
