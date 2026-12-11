import { CheckCircle2, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ServiceEnquiryForm } from "@/components/enquiry/ServiceEnquiryForm";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { tr } from "@/lib/i18n";
import {
  SERVICE_ENQUIRIES,
  isServiceEnquiryKey,
  prefillEnquiryValues,
} from "@/lib/service-enquiry";
import { getCurrentPublicLocale } from "@/server/public/translations";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ service: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const STEPS = [
  "Send your details - it takes about a minute.",
  "Our team checks live availability and prices.",
  "You get options by WhatsApp or email, usually within a few hours.",
];

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { service } = await params;

  if (!isServiceEnquiryKey(service)) {
    return { title: "Enquiry" };
  }

  const config = SERVICE_ENQUIRIES[service];
  return { title: `${config.title} | Fly Time`, description: config.intro };
}

export default async function ServiceEnquiryPage({ params, searchParams }: PageProps) {
  const { service } = await params;

  if (!isServiceEnquiryKey(service)) {
    notFound();
  }

  const config = SERVICE_ENQUIRIES[service];
  const [rawParams, locale] = await Promise.all([searchParams, getCurrentPublicLocale()]);
  const t = (text: string) => tr(locale.code, text);
  const flatParams = Object.fromEntries(
    Object.entries(rawParams).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ]),
  );
  const initialValues = prefillEnquiryValues(service, flatParams);

  return (
    <>
      <main className="min-h-screen bg-background pb-20 pt-32 text-foreground">
        <section className="mx-auto grid w-full max-w-[1200px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,620px)] lg:gap-12">
          <div className="min-w-0">
            <nav
              aria-label="Breadcrumb"
              className="mb-6 flex items-center gap-2 text-sm font-semibold text-muted-foreground"
            >
              <Link href="/" className="transition hover:text-brand-blue">
                {t("Home")}
              </Link>
              <ChevronRight aria-hidden="true" className="size-4 rtl:rotate-180" />
              <span className="text-brand-blue">{t(config.label)}</span>
            </nav>
            <p className="text-xs font-black uppercase tracking-[0.16em] text-brand-blue dark:text-brand-sand">
              {t(config.label)}
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">
              {t(config.title)}
            </h1>
            <p className="mt-4 max-w-xl text-base font-semibold leading-7 text-foreground/75">
              {t(config.intro)}
            </p>
            <ol className="mt-8 grid max-w-xl gap-3">
              {STEPS.map((step) => (
                <li key={step} className="flex gap-3 text-sm font-semibold leading-6 text-foreground/85">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-blue dark:text-brand-sky" />
                  <span>{t(step)}</span>
                </li>
              ))}
            </ol>
            <p className="mt-8 max-w-xl text-xs font-semibold leading-5 text-muted-foreground">
              {t(
                "This is a no-obligation request. Nothing is booked or charged until you confirm a quote with our team.",
              )}
            </p>
          </div>

          <div className="min-w-0">
            <ServiceEnquiryForm service={service} initialValues={initialValues} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
