import { ArrowLeft, CreditCard } from "lucide-react";
import Link from "next/link";

import { EsimCheckoutForm } from "@/components/esim/EsimCheckoutForm";
import { ConvertedAmount } from "@/components/ui/ConvertedPrice";
import { tr } from "@/lib/i18n";
import { getVisibleAirhubPlansForCountry } from "@/server/esim/public-plans";
import { getLocalAirhubCountryByCode } from "@/server/providers/airhub/countries";
import { getCurrentPublicLocale } from "@/server/public/translations";

export const dynamic = "force-dynamic";

export default async function EsimCheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ countryCode?: string; planCode?: string }>;
}) {
  const [{ countryCode, planCode }, locale] = await Promise.all([
    searchParams,
    getCurrentPublicLocale(),
  ]);
  const t = (text: string) => tr(locale.code, text);
  const normalizedCountryCode = countryCode?.trim().toUpperCase();
  const normalizedPlanCode = planCode?.trim();
  const country = normalizedCountryCode
    ? await getLocalAirhubCountryByCode(normalizedCountryCode)
    : null;
  const listing = country
    ? await getVisibleAirhubPlansForCountry(country.isoCode)
    : null;
  const plan =
    listing?.plans.find((item) => item.planCode === normalizedPlanCode) ?? null;

  return (
    <main className="min-h-screen bg-background pb-20 pt-32 text-brand-navy dark:text-white">
      <section className="mx-auto grid w-full max-w-[1120px] gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div>
          <Link
            href={normalizedCountryCode ? `/esim/${normalizedCountryCode.toLowerCase()}` : "/esim"}
            className="inline-flex items-center gap-2 text-sm font-black text-brand-blue"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            {t("Back to plans")}
          </Link>
          <p className="mt-6 text-xs font-black uppercase tracking-[0.16em] text-brand-blue dark:text-brand-sand">
            {t("eSIM checkout")}
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">
            {t("Complete your eSIM payment")}
          </h1>

          {plan ? (
            <div className="mt-8 rounded-lg border border-border-soft bg-surface p-5 shadow-sm">
              <div className="flex items-center gap-2 text-lg font-black">
                <CreditCard className="size-5 text-brand-blue" aria-hidden="true" />
                {t("Order summary")}
              </div>
              <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                <SummaryItem label={t("Plan")} value={plan.planName ?? plan.planCode} />
                <SummaryItem label={t("Country")} value={plan.countryName ?? normalizedCountryCode ?? ""} />
                <SummaryItem label={t("Plan code")} value={plan.planCode} />
                <SummaryItem
                  label={t("Amount")}
                  value={
                    plan.price != null && plan.currency ? (
                      <ConvertedAmount
                        amount={plan.price}
                        sourceCurrency={plan.currency}
                        showSettlementNote
                      />
                    ) : (
                      t("Unavailable")
                    )
                  }
                />
              </dl>
            </div>
          ) : (
            <div className="mt-8 rounded-lg border border-border-soft bg-surface p-8">
              <h2 className="text-2xl font-black">{t("Plan unavailable")}</h2>
              <p className="mt-2 text-brand-navy/60 dark:text-white/60">
                {t("Choose an eSIM plan again to continue checkout.")}
              </p>
            </div>
          )}
        </div>

        {plan && country ? (
          <EsimCheckoutForm plan={plan} countryCode={country.isoCode} />
        ) : null}
      </section>
    </main>
  );
}

function SummaryItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border-soft bg-white p-4 dark:bg-surface-muted">
      <dt className="text-xs font-black uppercase text-brand-navy/45 dark:text-white/45">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-bold">{value}</dd>
    </div>
  );
}
