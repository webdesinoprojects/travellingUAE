import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";

import { StatusBadge } from "@/features/admin/components/StatusBadge";
import { SERVICE_ENQUIRIES, SERVICE_ENQUIRY_KEYS } from "@/lib/service-enquiry";
import { requireAdminPageAccess } from "@/server/admin/access";
import {
  listServiceEnquiries,
  type ServiceEnquiryRow,
} from "@/server/admin/service-enquiries";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

const STATUSES = ["new", "contacted", "confirmed", "cancelled", "completed"];
const selectClassName =
  "min-h-10 rounded-lg border border-border-soft bg-[#fffaf2] px-3 text-sm font-bold text-brand-navy outline-none [color-scheme:light] dark:border-white/10 dark:bg-[#121212] dark:text-white dark:[color-scheme:dark]";

export default async function ServiceEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdminPageAccess("admin");

  const params = await searchParams;
  const q = single(params.q);
  const page = parsePage(single(params.page));
  const status = single(params.status);
  const service = single(params.service);
  const { source, enquiries, pageSize, total, totalPages } = await listServiceEnquiries({
    q,
    page,
    status,
    service,
  });
  const visibleStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const visibleEnd = Math.min(page * pageSize, total);

  return (
    <div className="grid min-w-0 gap-5">
      <section className="rounded-lg border border-[#d7c5ad] bg-brand-navy p-5 text-white shadow-[0_22px_70px_rgb(7_23_57/0.16)] dark:border-white/10">
        <div className="flex min-w-0 flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 max-w-3xl">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-brand-sand">
              Leads
            </p>
            <h1 className="mt-3 font-serif text-3xl font-black tracking-tight sm:text-4xl">
              Service Enquiries
            </h1>
            <p className="mt-3 break-words text-sm font-semibold leading-6 text-[#c2e8ff] sm:text-base">
              Quote requests for flights, transfers, car rental, insurance,
              customised packages, assist service and cruises.
            </p>
          </div>
          <div className="w-fit rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-sm font-black text-brand-sand">
            {visibleStart}-{visibleEnd} of {total}
          </div>
        </div>
      </section>

      <form
        role="search"
        className="flex min-w-0 flex-wrap items-center gap-3 rounded-lg border border-[#d7c5ad] bg-white/78 p-3 shadow-[0_4px_20px_rgb(7_23_57/0.05)] dark:border-white/10 dark:bg-white/[0.06]"
      >
        <label className="flex min-w-0 basis-full items-center gap-2 rounded-lg border border-border-soft bg-[#fffaf2] px-3 py-2 dark:bg-white/10 sm:basis-[300px] lg:flex-1">
          <Search aria-hidden="true" className="size-4 shrink-0 text-brand-brown" />
          <input
            name="q"
            type="search"
            defaultValue={q ?? ""}
            placeholder="Search name, email, phone or message"
            aria-label="Search service enquiries"
            className="flex-1 bg-transparent text-sm font-semibold text-brand-navy outline-none placeholder:text-brand-brown dark:text-white"
          />
        </label>
        <select name="service" defaultValue={service ?? ""} aria-label="Filter by service" className={selectClassName}>
          <option value="">All services</option>
          {SERVICE_ENQUIRY_KEYS.map((key) => (
            <option key={key} value={key}>
              {SERVICE_ENQUIRIES[key].label}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={status ?? ""} aria-label="Filter by status" className={selectClassName}>
          <option value="">All statuses</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {value[0].toUpperCase() + value.slice(1)}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex min-h-10 items-center rounded-lg bg-brand-navy px-4 text-sm font-black text-white dark:bg-brand-sand dark:text-brand-navy"
        >
          Apply
        </button>
      </form>

      {source === "unconfigured" ? (
        <Empty message="Database is not configured. Service enquiries are unavailable." />
      ) : enquiries.length === 0 ? (
        <Empty message="No service enquiries found." />
      ) : (
        <>
          <Table enquiries={enquiries} />
          <Pagination page={page} totalPages={totalPages} q={q} status={status} service={service} />
        </>
      )}
    </div>
  );
}

function Table({ enquiries }: { enquiries: ServiceEnquiryRow[] }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-lg border border-[#d7c5ad] bg-white/78 p-2 shadow-[0_18px_50px_rgb(7_23_57/0.08)] dark:border-white/10 dark:bg-white/[0.06] sm:p-3">
      <div className="max-w-full overflow-x-auto pb-1">
        <table className="w-full min-w-[980px] table-fixed text-left text-xs">
          <thead>
            <tr className="border-b border-[#d7c5ad] text-[11px] uppercase tracking-[0.12em] text-brand-brown dark:border-white/10">
              <th className="w-[82px] py-2 pr-2">Read</th>
              <th className="w-[120px] py-2 pr-2">Received</th>
              <th className="w-[130px] py-2 pr-2">Service</th>
              <th className="w-[150px] py-2 pr-2">Name</th>
              <th className="w-[140px] py-2 pr-2">Phone</th>
              <th className="w-[180px] py-2 pr-2">Email</th>
              <th className="w-[100px] py-2 pr-2">Travel date</th>
              <th className="w-[70px] py-2 pr-2">Pax</th>
              <th className="w-[96px] py-2 pr-2">Status</th>
              <th className="w-[52px] py-2 text-right">Open</th>
            </tr>
          </thead>
          <tbody>
            {enquiries.map((enquiry) => (
              <tr key={enquiry.id} className="border-b border-[#ead7bd] last:border-none dark:border-white/10">
                <td className="py-2 pr-2">
                  <ReadBadge readAt={enquiry.readAt} />
                </td>
                <td className="truncate py-2 pr-2 font-bold">{formatDate(enquiry.createdAt)}</td>
                <td className="truncate py-2 pr-2 font-bold">{enquiry.serviceLabel}</td>
                <td className="truncate py-2 pr-2 font-bold">{enquiry.fullName}</td>
                <td className="truncate py-2 pr-2 font-bold">{enquiry.phone ?? "-"}</td>
                <td className="truncate py-2 pr-2 font-bold">{enquiry.email ?? "-"}</td>
                <td className="truncate py-2 pr-2 font-bold">{enquiry.travelDate ?? "-"}</td>
                <td className="truncate py-2 pr-2 font-bold">{enquiry.travelers ?? "-"}</td>
                <td className="py-2 pr-2">
                  <StatusBadge status={enquiry.status as Parameters<typeof StatusBadge>[0]["status"]} />
                </td>
                <td className="py-2 text-right">
                  <Link
                    href={`/admin/service-enquiries/${enquiry.id}`}
                    className="inline-grid size-9 place-items-center rounded-lg bg-brand-navy text-white dark:bg-brand-sand dark:text-brand-navy"
                    aria-label={`Open enquiry from ${enquiry.fullName}`}
                  >
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ReadBadge({ readAt }: { readAt: string | null }) {
  return readAt ? (
    <span className="inline-flex rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[11px] font-black text-emerald-700 dark:text-emerald-200">
      Read
    </span>
  ) : (
    <span className="inline-flex rounded-full border border-amber-500/25 bg-amber-500/15 px-2 py-1 text-[11px] font-black text-amber-800 dark:text-amber-200">
      Unread
    </span>
  );
}

function Pagination({
  page,
  totalPages,
  ...filters
}: {
  page: number;
  totalPages: number;
  q?: string;
  status?: string;
  service?: string;
}) {
  if (totalPages <= 1) return null;

  const href = (target: number) => {
    const params = new URLSearchParams();
    if (target > 1) params.set("page", String(target));
    for (const [key, value] of Object.entries(filters)) {
      if (value) params.set(key, value);
    }
    const query = params.toString();
    return query ? `/admin/service-enquiries?${query}` : "/admin/service-enquiries";
  };

  return (
    <nav
      aria-label="Service enquiry pages"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#d7c5ad] bg-white/78 p-3 text-sm font-bold text-brand-brown dark:border-white/10 dark:bg-white/[0.06]"
    >
      <span>
        Page {page} of {totalPages}
      </span>
      <div className="flex gap-2">
        <PageLink disabled={page <= 1} href={href(page - 1)} label="Previous" />
        <PageLink disabled={page >= totalPages} href={href(page + 1)} label="Next" />
      </div>
    </nav>
  );
}

function PageLink({ disabled, href, label }: { disabled: boolean; href: string; label: string }) {
  if (disabled) {
    return (
      <span className="inline-flex min-h-10 items-center rounded-lg border border-[#d7c5ad] px-3 text-brand-brown/50">
        {label}
      </span>
    );
  }

  return (
    <Link
      href={href}
      className="inline-flex min-h-10 items-center rounded-lg border border-[#d7c5ad] bg-[#fffaf2] px-3 text-brand-navy transition hover:bg-white dark:border-white/10 dark:bg-white/10 dark:text-white"
    >
      {label}
    </Link>
  );
}

function Empty({ message }: { message: string }) {
  return (
    <section className="rounded-lg border border-[#d7c5ad] bg-white/78 p-8 text-center shadow-[0_18px_50px_rgb(7_23_57/0.08)] dark:border-white/10 dark:bg-white/[0.06]">
      <p className="text-sm font-black text-brand-brown">{message}</p>
    </section>
  );
}

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parsePage(value: string | undefined) {
  const parsed = Number(value ?? 1);
  return Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : 1;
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
