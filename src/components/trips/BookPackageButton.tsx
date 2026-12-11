"use client";

import { useI18n } from "@/components/providers/LocaleProvider";
import { ArrowRight, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export type PackageBookingMode = "checkout" | "enquiry";

/**
 * Books the package as published.
 * - "checkout": starts a checkout session server-side, then opens checkout.
 * - "enquiry": online booking is unavailable (e.g. no database configured),
 *   so it links to the package enquiry form instead.
 */
export function BookPackageButton({
  mode,
  destinationSlug,
  tripSlug,
  enquiryHref,
  travelersCount,
  label = "Book this package",
  variant = "primary",
  className = "",
}: {
  mode: PackageBookingMode;
  destinationSlug: string;
  tripSlug: string;
  enquiryHref: string;
  travelersCount?: number;
  label?: string;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const buttonClassName = [
    "flex h-12 w-full items-center justify-center gap-2 rounded-lg text-sm font-extrabold transition disabled:cursor-not-allowed disabled:opacity-65",
    variant === "primary"
      ? "bg-brand-blue text-white hover:bg-brand-navy dark:bg-brand-sand dark:text-brand-navy dark:hover:bg-brand-sand/90"
      : "border border-border-soft text-brand-navy hover:border-brand-blue dark:text-white",
    className,
  ].join(" ");

  if (mode === "enquiry") {
    return (
      <Link href={enquiryHref} className={buttonClassName}>
        {t(label)}
        <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
      </Link>
    );
  }

  async function handleClick() {
    setPending(true);
    setError("");

    try {
      const response = await fetch(
        `/api/public/trips/${encodeURIComponent(destinationSlug)}/${encodeURIComponent(tripSlug)}/book`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(travelersCount ? { travelersCount } : {}),
        },
      );
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        data?: { checkoutUrl?: string };
      } | null;

      if (response.ok && payload?.data?.checkoutUrl) {
        router.push(payload.data.checkoutUrl);
        return;
      }

      if (response.status === 503) {
        // Online booking unavailable: fall back to the enquiry form.
        router.push(enquiryHref);
        return;
      }

      setError("We could not start your booking. Please try again.");
    } catch {
      setError("A connection error occurred. Please try again.");
    }

    setPending(false);
  }

  return (
    <div className="grid gap-2">
      <button type="button" onClick={handleClick} disabled={pending} className={buttonClassName}>
        {pending ? (
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
        ) : null}
        {pending ? t("Starting booking...") : t(label)}
        {pending ? null : <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />}
      </button>
      {error ? (
        <p role="alert" className="text-xs font-bold text-rose-600 dark:text-rose-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
