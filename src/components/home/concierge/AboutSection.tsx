import Image from "next/image";
import Link from "next/link";
import { tr } from "@/lib/i18n";
import { getCurrentPublicLocale } from "@/server/public/translations";
import { ABOUT_IMAGE, PILLARS } from "./content";
import { SectionIntro } from "./SectionIntro";

export async function AboutSection() {
  const locale = await getCurrentPublicLocale();
  const t = (text: string) => tr(locale.code, text);

  return (
    <section id="about" className="scroll-mt-20 bg-background py-20 text-foreground sm:py-28">
      <div className="mx-auto grid w-full max-w-[1320px] gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-20 lg:px-10">
        <div>
          <SectionIntro
            eyebrow={t("About Fly Time · Dubai, UAE")}
            title={t("Your journey deserves something extraordinary.")}
          />
          <div className="mt-6 grid max-w-xl gap-4 text-base leading-8 text-foreground/75">
            <p>
              {t(
                "At Fly Time, luxury is more than where you go. It is how effortlessly every detail comes together.",
              )}
            </p>
            <p>
              {t(
                "Based in Dubai, we bring premium travel, exceptional hospitality, private transport and personal concierge services together under one brand. Book hotels, holidays and eSIMs online, or let our team arrange everything else for you.",
              )}
            </p>
          </div>
          <Link href="#enquire" className="lux-btn lux-btn-ink mt-9">
            {t("Speak with our team")}
          </Link>
        </div>

        <div className="relative aspect-[4/5] w-full overflow-hidden sm:aspect-[5/4] lg:aspect-[4/5]">
          <Image
            src={ABOUT_IMAGE.src}
            alt={ABOUT_IMAGE.alt}
            fill
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 to-transparent p-6 pt-24">
            <p className="lux-eyebrow !text-[#c9a96e]">{t("Our positioning")}</p>
            <p className="mt-2 max-w-md font-serif text-xl leading-snug text-[#f3ede2]">
              {t(
                "More than a travel company: your personal partner for travel, reservations, transport and lifestyle arrangements.",
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-16 w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {PILLARS.map((pillar, index) => (
            <li
              key={pillar.title}
              className="flex h-full flex-col border border-border bg-surface px-7 py-8 transition hover:border-brand-blue/50"
            >
              <div className="flex items-center gap-4">
                <span className="font-serif text-lg leading-none text-brand-blue">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span aria-hidden="true" className="h-px flex-1 bg-border" />
              </div>
              <h3 className="lux-display mt-6 text-[1.6rem]">{t(pillar.title)}</h3>
              <p className="mt-3 text-sm leading-6 text-foreground/65">{t(pillar.text)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
