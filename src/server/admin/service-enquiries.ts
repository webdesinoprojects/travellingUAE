import "server-only";

import {
  ENQUIRY_SOURCE,
  SERVICE_ENQUIRIES,
  displayValue,
  isServiceEnquiryKey,
  type ServiceEnquiryKey,
} from "@/lib/service-enquiry";
import {
  getSupabaseAdminClient,
  hasSupabaseAdminEnv,
} from "@/server/supabase/client";
import type { AdminActor } from "@/server/supabase/auth";

export type ServiceEnquiryRow = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  subject: string | null;
  message: string;
  status: string;
  adminNotes: string | null;
  service: ServiceEnquiryKey | null;
  serviceLabel: string;
  travelDate: string | null;
  travelers: number | null;
  nationality: string | null;
  details: Array<{ label: string; value: string }>;
  readAt: string | null;
  readBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ServiceEnquiryListResult = {
  source: "database" | "unconfigured";
  enquiries: ServiceEnquiryRow[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

type DbContactSubmission = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  subject: string | null;
  message: string;
  status: string;
  admin_notes: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
};

const SELECT =
  "id,full_name,email,phone,subject,message,status,admin_notes,metadata,created_at,updated_at";
const PAGE_SIZE = 20;
const VALID_STATUSES = ["new", "contacted", "confirmed", "cancelled", "completed"];
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function listServiceEnquiries({
  q,
  page = 1,
  status,
  service,
}: {
  q?: string;
  page?: number;
  status?: string;
  service?: string;
} = {}): Promise<ServiceEnquiryListResult> {
  const safePage = Math.max(1, Math.trunc(page));

  if (!hasSupabaseAdminEnv()) {
    return {
      source: "unconfigured",
      enquiries: [],
      page: safePage,
      pageSize: PAGE_SIZE,
      total: 0,
      totalPages: 0,
    };
  }

  const from = (safePage - 1) * PAGE_SIZE;
  let query = getSupabaseAdminClient()
    .from("contact_submissions")
    .select(SELECT, { count: "exact" })
    .eq("metadata->>source", ENQUIRY_SOURCE)
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);

  if (isServiceEnquiryKey(service)) {
    query = query.eq("metadata->>service", service);
  }

  if (status && VALID_STATUSES.includes(status)) {
    query = query.eq("status", status);
  }

  const trimmedQ = q?.trim().slice(0, 100);

  if (trimmedQ) {
    // Strip characters that have meaning in PostgREST filter syntax.
    const escaped = trimmedQ.replace(/[%_\\]/g, "\\$&").replace(/[,()]/g, " ");
    query = query.or(
      `full_name.ilike.%${escaped}%,email.ilike.%${escaped}%,phone.ilike.%${escaped}%,message.ilike.%${escaped}%`,
    );
  }

  const result = await query;

  if (result.error) {
    throw result.error;
  }

  const total = result.count ?? 0;

  return {
    source: "database",
    enquiries: ((result.data ?? []) as DbContactSubmission[]).map(mapRow),
    page: safePage,
    pageSize: PAGE_SIZE,
    total,
    totalPages: Math.ceil(total / PAGE_SIZE),
  };
}

/** Loads an enquiry and stamps it as read on first open. */
export async function markServiceEnquiryRead(
  id: string,
  actor: AdminActor,
): Promise<ServiceEnquiryRow | null> {
  if (!UUID_RE.test(id) || !hasSupabaseAdminEnv()) {
    return null;
  }

  const supabase = getSupabaseAdminClient();
  const current = await supabase
    .from("contact_submissions")
    .select(SELECT)
    .eq("id", id)
    .eq("metadata->>source", ENQUIRY_SOURCE)
    .maybeSingle();

  if (current.error) {
    throw current.error;
  }

  if (!current.data) {
    return null;
  }

  const row = current.data as DbContactSubmission;
  const metadata = row.metadata ?? {};

  if (typeof metadata.readAt === "string") {
    return mapRow(row);
  }

  const result = await supabase
    .from("contact_submissions")
    .update({
      metadata: {
        ...metadata,
        readAt: new Date().toISOString(),
        readBy: actor.email ?? actor.fullName ?? actor.id ?? actor.role,
      },
    })
    .eq("id", id)
    .select(SELECT)
    .single();

  if (result.error) {
    throw result.error;
  }

  return mapRow(result.data as DbContactSubmission);
}

function mapRow(row: DbContactSubmission): ServiceEnquiryRow {
  const metadata = row.metadata ?? {};
  const service = isServiceEnquiryKey(metadata.service) ? metadata.service : null;
  const config = service ? SERVICE_ENQUIRIES[service] : null;
  const rawDetails =
    metadata.details && typeof metadata.details === "object" && !Array.isArray(metadata.details)
      ? (metadata.details as Record<string, unknown>)
      : {};
  const details = config
    ? config.fields
        .filter((field) => {
          const value = rawDetails[field.key];
          return typeof value === "string" || typeof value === "number";
        })
        .map((field) => ({
          label: field.label,
          value: displayValue(field, rawDetails[field.key] as string | number),
        }))
    : [];

  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    subject: row.subject,
    message: row.message,
    status: row.status,
    adminNotes: row.admin_notes,
    service,
    serviceLabel: config?.label ?? "Unknown",
    travelDate: typeof metadata.travelDate === "string" ? metadata.travelDate : null,
    travelers: typeof metadata.travelers === "number" ? metadata.travelers : null,
    nationality: typeof metadata.nationality === "string" ? metadata.nationality : null,
    details,
    readAt: typeof metadata.readAt === "string" ? metadata.readAt : null,
    readBy: typeof metadata.readBy === "string" ? metadata.readBy : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
