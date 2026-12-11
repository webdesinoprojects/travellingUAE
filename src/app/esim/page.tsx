import { Globe2, ShieldCheck, Wifi } from "lucide-react";

import { CountryPicker } from "@/components/esim/CountryPicker";
import { tr } from "@/lib/i18n";
import { getLocalAirhubCountries } from "@/server/providers/airhub/countries";
import { getCurrentPublicLocale } from "@/server/public/translations";

export const dynamic = "force-dynamic";

export default async function EsimPage() {
  const [countries, locale] = await Promise.all([
    getLocalAirhubCountries({ limit: 250 }),
    getCurrentPublicLocale(),
  ]);
  const t = (text: string) => tr(locale.code, text);

  return (
    <main className="min-h-screen bg-background pb-20 pt-32 text-brand-navy dark:text-white">
      <section className="border-y border-border-soft bg-surface">
        <div className="mx-auto w-full max-w-[1080px] px-4 py-8 sm:px-6">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-brand-blue dark:text-brand-sand">
            {t("Travel connectivity")}
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">
            {t("eSIM plans")}
          </h1>
          <div className="mt-5 flex flex-wrap gap-3 text-sm font-bold text-brand-navy/65 dark:text-white/65">
            <span className="inline-flex items-center gap-2">
              <Globe2 className="size-4" aria-hidden="true" />
              {t("Country plans")}
            </span>
            <span className="inline-flex items-center gap-2">
              <Wifi className="size-4" aria-hidden="true" />
              {t("Instant-ready checkout")}
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="size-4" aria-hidden="true" />
              {t("Secure payment")}
            </span>
          </div>
        </div>
      </section>

      <CountryPicker countries={countries} />
    </main>
  );
}
