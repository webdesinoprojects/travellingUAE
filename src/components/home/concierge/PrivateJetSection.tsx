import { ArrowRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import { conciergeWhatsAppHref } from "@/lib/concierge-contact";
import { tr } from "@/lib/i18n";
import { getCurrentPublicLocale } from "@/server/public/translations";
import { JETS } from "./content";
import { SectionIntro } from "./SectionIntro";

export async function PrivateJetSection() {
  const locale = await getCurrentPublicLocale();
  const t = (text: string) => tr(locale.code, text);

  return (
    <section id="private-jets" className="scroll-mt-20 bg-surface-muted py-20 text-foreground sm:py-28">
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <SectionIntro
            eyebrow={t("Private aviation · Aircraft categories")}
            title={t("The right aircraft for every journey.")}
          />
          <p className="max-w-xl text-base leading-8 text-foreground/70">
            {t(
              "From short regional hops to long-range international flights, our aviation desk finds the right private aircraft for your route, schedule and party.",
            )}
          </p>
        </div>

        <ol className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {JETS.map((jet, index) => (
            <li key={jet.key} className="flex flex-col border border-border bg-surface p-7">
              <div className="flex items-baseline justify-between">
                <span className="font-serif text-3xl text-brand-blue">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="text-[0.62rem] uppercase tracking-[0.24em] text-foreground/45">
                  {t("Charter sourcing")}
                </span>
              </div>
              <h3 className="lux-display mt-6 text-[1.7rem]">{t(jet.name)}</h3>
              <p className="mt-3 text-xs uppercase tracking-[0.16em] text-brand-blue">
                {t(jet.seats)}
                <span className="mx-2 text-foreground/30">|</span>
                {t(jet.range)}
              </p>
              <p className="mt-4 text-sm leading-7 text-foreground/70">{t(jet.text)}</p>
              <div className="mt-auto grid gap-2 pt-7">
                <Link
                  href={`/enquire/private-jet?aircraft=${jet.key}`}
                  className="lux-btn lux-btn-ink min-h-11 w-full"
                >
                  {t("Enquire now")}
                  <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
                </Link>
                <a
                  href={conciergeWhatsAppHref(`Hello Fly Time, I would like to enquire about a ${jet.name} charter.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lux-btn lux-btn-outline min-h-11 w-full"
                >
                  <MessageCircle aria-hidden="true" className="size-4" />
                  {t("WhatsApp")}
                </a>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-8 max-w-4xl text-xs leading-6 text-foreground/50">
          {t(
            "Aircraft are arranged through Fly Time's charter sourcing network; Fly Time does not own or operate aircraft. Capacities and ranges are indicative and confirmed with the operator before booking.",
          )}
        </p>
      </div>
    </section>
  );
}
