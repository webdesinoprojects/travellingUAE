import { ArrowRight, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { SiteFooter } from "@/components/layout/SiteFooter";
import { tr } from "@/lib/i18n";
import { SERVICE_ENQUIRIES } from "@/lib/service-enquiry";
import { getCurrentPublicLocale } from "@/server/public/translations";

export const metadata: Metadata = {
  title: "Enquire | Fly Time",
  description:
    "Tell us what you need - flights, transfers, car rental, insurance, packages, visas or Hajj & Umrah - and our team will come back with options.",
};

/** Services with their own pages rather than the shared enquiry form. */
const OTHER_SERVICES = [
  { href: "/trips", label: "Holiday packages", intro: "Browse ready-made trips and book online." },
  { href: "/hotels", label: "Hotels", intro: "Search live hotel rates and book instantly." },
  { href: "/gulf-visa", label: "Gulf visas", intro: "UAE, Saudi and GCC visa applications." },
  { href: "/global-visa", label: "Global visas", intro: "Schengen, UK, US and other visa support." },
  { href: "/hajj-umrah", label: "Hajj & Umrah", intro: "Packages and guidance for pilgrimage." },
];

export default async function EnquireIndexPage() {
  const [services, locale] = [Object.values(SERVICE_ENQUIRIES), await getCurrentPublicLocale()];
  const t = (text: string) => tr(locale.code, text);

  return (
    <>
      <main className="min-h-screen bg-background pb-20 pt-32 text-foreground">
        <section className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex items-center gap-2 text-sm font-semibold text-muted-foreground"
          >
            <Link href="/" className="transition hover:text-brand-blue">
              {t("Home")}
            </Link>
            <ChevronRight aria-hidden="true" className="size-4 rtl:rotate-180" />
            <span className="text-brand-blue">{t("Enquire")}</span>
          </nav>
          <h1 className="font-serif text-4xl font-semibold sm:text-5xl">
            {t("How can we help?")}
          </h1>
          <p className="mt-4 max-w-2xl text-base font-semibold leading-7 text-foreground/75">
            {t(
              "Pick a service and send us a few details. Our team replies by WhatsApp or email, usually within a few hours. Nothing is booked until you confirm.",
            )}
          </p>

          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <li key={service.key}>
                <ServiceCard
                  href={`/enquire/${service.key}`}
                  label={t(service.label)}
                  intro={t(service.intro)}
                />
              </li>
            ))}
          </ul>

          <h2 className="mt-14 font-serif text-2xl font-semibold">{t("More from Fly Time")}</h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {OTHER_SERVICES.map((service) => (
              <li key={service.href}>
                <ServiceCard
                  href={service.href}
                  label={t(service.label)}
                  intro={t(service.intro)}
                />
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function ServiceCard({ href, label, intro }: { href: string; label: string; intro: string }) {
  return (
    <Link
      href={href}
      className="group flex h-full items-start justify-between gap-4 rounded-lg border border-border-soft bg-surface p-5 transition hover:border-brand-blue/40 hover:shadow-[0_14px_36px_rgb(7_23_57/0.1)]"
    >
      <span>
        <span className="block text-lg font-extrabold">{label}</span>
        <span className="mt-1.5 block text-sm font-semibold leading-6 text-foreground/70">
          {intro}
        </span>
      </span>
      <ArrowRight
        aria-hidden="true"
        className="mt-1 size-5 shrink-0 text-brand-blue transition group-hover:translate-x-0.5 rtl:rotate-180 dark:text-brand-sand"
      />
    </Link>
  );
}
