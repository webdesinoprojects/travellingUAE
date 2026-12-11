import { ArrowRight, ChevronDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  CONCIERGE_EMAIL,
  CONCIERGE_PHONE_DISPLAY,
  conciergeWhatsAppHref,
} from "@/lib/concierge-contact";
import { tr } from "@/lib/i18n";
import { getCurrentPublicLocale } from "@/server/public/translations";
import { HERO_IMAGE } from "./content";

const QUICK_LINKS = [
  { href: "/hotels", label: "Hotels" },
  { href: "/trips", label: "Holidays" },
  { href: "/esim", label: "eSIM" },
  { href: "/enquire/flight", label: "Flights" },
  { href: "/enquire/private-jet", label: "Private jet" },
  { href: "/gulf-visa", label: "Visas" },
  { href: "/hajj-umrah", label: "Hajj & Umrah" },
];

export async function ConciergeHero() {
  const locale = await getCurrentPublicLocale();
  const t = (text: string) => tr(locale.code, text);

  return (
    <section className="lux-dark relative isolate min-h-[100svh] overflow-hidden">
      <Image
        src={HERO_IMAGE.src}
        alt={HERO_IMAGE.alt}
        fill
        preload
        sizes="100vw"
        className="-z-10 object-cover"
      />
      <div className="hero-mask absolute inset-0 -z-10" aria-hidden="true" />

      <div className="mx-auto flex min-h-[100svh] w-full max-w-[1320px] flex-col justify-center px-4 pb-24 pt-32 sm:px-6 lg:px-10">
        <p className="lux-eyebrow flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>{t("Dubai, United Arab Emirates")}</span>
          <span className="lux-rule" aria-hidden="true" />
          <span className="text-[#f3ede2]/70">{t("Your time. Your journey. Our priority.")}</span>
        </p>

        <h1 className="lux-display mt-6 max-w-4xl text-[2.9rem] text-[#f3ede2] sm:text-[4.4rem] lg:text-[5.6rem]">
          {t("Experience the art of luxury travel.")}
        </h1>

        <p className="mt-6 max-w-2xl text-base leading-8 text-[#f3ede2]/78 sm:text-lg">
          {t(
            "From flights and five-star stays to private transport and exclusive reservations, Fly Time takes care of every detail. Book online or let our concierge arrange it for you.",
          )}
        </p>

        <div className="mt-9 flex flex-wrap gap-3">
          <Link href="#services" className="lux-btn lux-btn-gold">
            {t("Explore our services")}
            <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
          </Link>
          <Link href="#enquire" className="lux-btn lux-btn-ghost">
            {t("Contact our concierge")}
          </Link>
        </div>

        <nav aria-label={t("Popular services")} className="mt-12 flex flex-wrap gap-2">
          {QUICK_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="border border-white/15 bg-black/20 px-4 py-2 text-[0.68rem] uppercase tracking-[0.2em] text-[#f3ede2]/85 backdrop-blur-sm transition hover:border-[#c9a96e] hover:text-[#c9a96e]"
            >
              {t(link.label)}
            </Link>
          ))}
        </nav>

        <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#f3ede2]/70">
          <span className="text-[#f3ede2]/50">{t("Direct concierge desk")}</span>
          <a
            href={conciergeWhatsAppHref()}
            target="_blank"
            rel="noopener noreferrer"
            className="transition hover:text-[#c9a96e]"
          >
            {t("WhatsApp")} <span dir="ltr">{CONCIERGE_PHONE_DISPLAY}</span>
          </a>
          <a href={`mailto:${CONCIERGE_EMAIL}`} className="transition hover:text-[#c9a96e]">
            {CONCIERGE_EMAIL}
          </a>
        </div>
      </div>

      <Link
        href="#about"
        className="absolute bottom-6 end-6 hidden items-center gap-2 text-[0.65rem] uppercase tracking-[0.28em] text-[#f3ede2]/60 transition hover:text-[#c9a96e] md:flex"
      >
        {t("Scroll to discover")}
        <ChevronDown aria-hidden="true" className="size-4 animate-bounce motion-reduce:animate-none" />
      </Link>
    </section>
  );
}
