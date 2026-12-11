import { ArrowRight, Wifi } from "lucide-react";
import Link from "next/link";

import { ConvertedPriceText } from "@/components/ui/ConvertedPrice";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { tr, trDynamic } from "@/lib/i18n";
import type { EsimPromoContent } from "@/server/public/esim-promo-helpers";
import { getCurrentPublicLocale } from "@/server/public/translations";

import { EsimPromoFlag } from "./EsimPromoFlag";

/**
 * Homepage eSIM promo. Pure presentation: renders the cache-derived promo cards
 * (see server/public/esim-promo.ts). Never fetches — all data arrives as props,
 * so the homepage never calls Airhub live.
 */
export async function EsimPromoSection({ content }: { content: EsimPromoContent }) {
  if (content.cards.length === 0) {
    return null;
  }

  const locale = await getCurrentPublicLocale();
  const t = (text: string) => tr(locale.code, text);

  return (
    <section id="esim-promo" className="bg-background py-20 text-foreground sm:py-28">
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
        <SectionHeading
          eyebrow={t(content.eyebrow)}
          title={t(content.title)}
          description={t(content.subtitle)}
        />

        {/*
          Mobile: horizontal scroll-snap row (compact cards, hidden scrollbar).
          The overflow lives on this padded container, so the page never scrolls
          horizontally. sm+ is a responsive grid.
        */}
        <div className="no-scrollbar mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:pb-0 lg:grid-cols-3">
          {content.cards.map((card) => (
            <Link
              key={card.countryCode}
              href={card.href}
              aria-label={t(`View eSIM plans for ${card.countryName}`)}
              className="group flex w-[280px] shrink-0 snap-start flex-col gap-5 border border-border bg-surface p-6 transition hover:border-brand-blue/50 sm:w-auto sm:shrink"
            >
              <div className="flex items-center gap-4">
                <EsimPromoFlag
                  isoCode={card.countryCode}
                  countryName={card.countryName}
                  flagUrl={card.flagUrl}
                />
                <div className="min-w-0">
                  <h3 className="truncate font-serif text-2xl leading-tight">
                    {card.countryName}
                  </h3>
                  <p className="mt-1 text-[0.65rem] uppercase tracking-[0.24em] text-brand-blue">
                    {card.countryCode}
                  </p>
                </div>
              </div>

              {card.dataLabel || card.validityLabel ? (
                <div className="flex flex-wrap items-center gap-2 text-xs text-foreground/70">
                  {card.dataLabel ? (
                    <span className="inline-flex items-center gap-1.5 border border-border px-2.5 py-1">
                      <Wifi aria-hidden="true" className="size-3.5" />
                      {trDynamic(locale.code, card.dataLabel)}
                    </span>
                  ) : null}
                  {card.validityLabel ? (
                    <span className="inline-flex items-center border border-border px-2.5 py-1">
                      {trDynamic(locale.code, card.validityLabel)}
                    </span>
                  ) : null}
                </div>
              ) : null}

              <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
                <p className="text-sm text-foreground/65">
                  <ConvertedPriceText
                    priceText={card.startingPriceLabel}
                    fallback={t("View available plans")}
                  />
                </p>
                <span className="inline-flex items-center gap-1.5 text-[0.68rem] uppercase tracking-[0.2em] text-brand-blue transition group-hover:gap-2.5">
                  {t("View plans")}
                  <ArrowRight aria-hidden="true" className="size-3.5 rtl:rotate-180" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-12 flex justify-center">
          <Link href={content.ctaHref} className="lux-btn lux-btn-ink">
            {t(content.ctaLabel)}
            <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
          </Link>
        </div>
      </div>
    </section>
  );
}
