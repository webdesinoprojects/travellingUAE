import Image from "next/image";
import { tr } from "@/lib/i18n";
import { getCurrentPublicLocale } from "@/server/public/translations";
import { cn } from "@/lib/utils";
import { GALLERY, REASONS, STEPS } from "./content";
import { SectionIntro } from "./SectionIntro";

export async function WhyChooseSection() {
  const locale = await getCurrentPublicLocale();
  const t = (text: string) => tr(locale.code, text);

  return (
    <section className="bg-background py-20 text-foreground sm:py-28">
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
        <SectionIntro
          eyebrow={t("Why choose Fly Time")}
          title={t("More than a service. An experience.")}
          lead={t(
            "Travellers rely on Fly Time for discretion, responsiveness and seamless coordination at every step of the journey.",
          )}
        />
        <ol className="mt-14 grid border-t border-border sm:grid-cols-2 lg:grid-cols-3">
          {REASONS.map((reason, index) => (
            <li key={reason.title} className="border-b border-border py-8 sm:pe-10">
              <span className="font-serif text-sm text-brand-blue">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 font-serif text-2xl">{t(reason.title)}</h3>
              <p className="mt-2 max-w-sm text-sm leading-7 text-foreground/65">{t(reason.text)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export async function GallerySection() {
  const locale = await getCurrentPublicLocale();
  const t = (text: string) => tr(locale.code, text);

  return (
    <section id="experiences" className="lux-dark scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
        <SectionIntro
          eyebrow={t("Luxury experiences")}
          title={t("Worlds of refined travel & access.")}
          lead={t(
            "Private aviation, Gulf superyachts, five-star sanctuaries and skyline dining, across Dubai and the world's capitals.",
          )}
        />
        <ul className="mt-14 grid auto-rows-[260px] gap-3 sm:grid-cols-2 lg:auto-rows-[300px] lg:grid-cols-3">
          {GALLERY.map((item) => (
            <li
              key={item.title}
              className={cn("group relative overflow-hidden", item.wide && "lg:col-span-2")}
            >
              <Image
                src={item.image}
                alt={item.alt}
                fill
                sizes={item.wide ? "(min-width: 1024px) 66vw, 100vw" : "(min-width: 1024px) 33vw, 100vw"}
                className="object-cover transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-[0.62rem] uppercase tracking-[0.24em] text-[#c9a96e]">{t(item.place)}</p>
                <h3 className="mt-2 font-serif text-2xl text-[#f3ede2]">{t(item.title)}</h3>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export async function HowItWorksSection() {
  const locale = await getCurrentPublicLocale();
  const t = (text: string) => tr(locale.code, text);

  return (
    <section className="bg-surface-muted py-20 text-foreground sm:py-28">
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
        <SectionIntro
          eyebrow={t("How it works")}
          title={t("From first enquiry to effortless arrival.")}
          align="center"
        />
        <ol className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
          {STEPS.map((step, index) => (
            <li key={step.title} className="relative text-center lg:px-6">
              {index < STEPS.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="absolute top-7 hidden h-px w-full bg-border lg:start-1/2 lg:block"
                />
              ) : null}
              <span className="relative mx-auto grid size-14 place-items-center rounded-full border border-brand-blue/50 bg-surface-muted font-serif text-xl text-brand-blue">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-6 text-xs font-medium uppercase tracking-[0.22em]">{t(step.title)}</h3>
              <p className="mx-auto mt-3 max-w-60 text-sm leading-7 text-foreground/65">{t(step.text)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
