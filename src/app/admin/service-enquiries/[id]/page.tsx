import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { StatusBadge } from "@/features/admin/components/StatusBadge";
import { requireAdminPageAccess } from "@/server/admin/access";
import { markServiceEnquiryRead } from "@/server/admin/service-enquiries";

export const dynamic = "force-dynamic";

export default async function ServiceEnquiryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireAdminPageAccess("admin");
  const { id } = await params;
  const enquiry = await markServiceEnquiryRead(id, actor);

  if (!enquiry) {
    notFound();
  }

  return (
    <div className="grid min-w-0 gap-5">
      <div className="flex min-w-0 items-center gap-3">
        <Link
          href="/admin/service-enquiries"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-border-soft bg-white text-brand-navy dark:bg-white/10 dark:text-white"
          aria-label="Back to service enquiries"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
        </Link>
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-brand-brown">
            {enquiry.serviceLabel}
          </p>
          <h1 className="truncate font-serif text-2xl font-black tracking-tight">
            Enquiry detail
          </h1>
        </div>
      </div>

      <section className="rounded-lg border border-[#d7c5ad] bg-white/78 p-5 shadow-[0_18px_50px_rgb(7_23_57/0.08)] dark:border-white/10 dark:bg-white/[0.06]">
        <div className="mb-5 flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <h2 className="break-words font-serif text-2xl font-black">{enquiry.fullName}</h2>
            <p className="mt-1 text-sm font-bold text-brand-brown">
              Received {formatDate(enquiry.createdAt)}
            </p>
          </div>
          <StatusBadge status={enquiry.status as Parameters<typeof StatusBadge>[0]["status"]} />
        </div>

        <h3 className="mb-3 text-xs font-black uppercase tracking-[0.16em] text-brand-brown">
          Contact
        </h3>
        <dl className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Info label="Email" value={enquiry.email ?? "Not provided"} />
          <Info label="Phone" value={enquiry.phone ?? "Not provided"} />
          <Info label="Nationality" value={enquiry.nationality ?? "Not provided"} />
          <Info
            label="Read"
            value={
              enquiry.readAt
                ? `${formatDate(enquiry.readAt)}${enquiry.readBy ? ` by ${enquiry.readBy}` : ""}`
                : "Unread"
            }
          />
        </dl>

        <h3 className="mb-3 mt-7 text-xs font-black uppercase tracking-[0.16em] text-brand-brown">
          {enquiry.serviceLabel} details
        </h3>
        <dl className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {enquiry.details.map((item) => (
            <Info key={item.label} label={item.label} value={item.value} />
          ))}
        </dl>
      </section>

      <section className="min-w-0 rounded-lg border border-[#d7c5ad] bg-white/78 p-5 shadow-[0_18px_50px_rgb(7_23_57/0.08)] dark:border-white/10 dark:bg-white/[0.06]">
        <h2 className="mb-3 text-lg font-black">Internal notes</h2>
        <p className="whitespace-pre-wrap break-words text-sm font-semibold leading-7">
          {enquiry.adminNotes || "No internal notes"}
        </p>
      </section>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-black uppercase tracking-[0.14em] text-brand-brown">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap break-words text-sm font-bold [overflow-wrap:anywhere]">
        {value}
      </dd>
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(value));
}
