import { ArrowRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { SocialBrandIcon } from "@/components/ui/SocialBrandIcon";
import {
  CONCIERGE_EMAIL,
  CONCIERGE_LOCATION,
  CONCIERGE_PHONE_DISPLAY,
  CONCIERGE_PHONE_TEL,
  conciergeWhatsAppHref,
} from "@/lib/concierge-contact";
import { tr } from "@/lib/i18n";
import { resolveLegacyServiceHref } from "@/lib/service-routes";
import { getPublicFooterColumns, getPublicFooterSettings } from "@/server/public/cms";
import { getCurrentPublicLocale } from "@/server/public/translations";
import type { FooterColumn as FooterColumnData } from "@/types/travel";

export async function SiteFooter() {
  const [footerColumns, footerSettings, locale] = await Promise.all([
    getPublicFooterColumns(),
    getPublicFooterSettings(),
    getCurrentPublicLocale(),
  ]);
  const t = (text: string) => tr(locale.code, text);
  const companyColumn = footerColumns[0] ?? { title: "Company", links: [] };
  const travelColumn = footerColumns[1] ?? { title: "Travel Desk", links: [] };
  const legalColumn = footerColumns[2] ?? { title: "Legal", links: [] };
  const { contact, newsletter, socialLinks } = footerSettings;
  const visibleSocialLinks = socialLinks.filter((l) => l.href.startsWith("https://"));

  return (
    <footer id="contact" className="lux-dark relative overflow-hidden">
      {/* Closing call to action */}
      <div className="border-b border-white/8">
        <div className="mx-auto grid w-full max-w-[1320px] gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:px-10 lg:py-20">
          <div>
            <p className="lux-eyebrow flex items-center gap-3">
              <span className="lux-rule" />
              {t("Your time. Your journey. Our priority.")}
            </p>
            <h2 className="lux-display mt-5 text-4xl text-[#f3ede2] sm:text-5xl">
              {t("Your next journey starts with one message.")}
            </h2>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <Link href="/enquire" className="lux-btn lux-btn-gold">
              {t("Enquire now")}
              <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
            </Link>
            <a
              href={conciergeWhatsAppHref()}
              target="_blank"
              rel="noopener noreferrer"
              className="lux-btn lux-btn-ghost"
            >
              <MessageCircle aria-hidden="true" className="size-4" />
              {t("WhatsApp")}
            </a>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1320px] px-4 py-14 sm:px-6 lg:px-10 lg:py-16">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_0.7fr_0.9fr_1fr]">
          <div>
            <BrandLogo tone="light" />
            <p className="mt-6 max-w-sm text-sm leading-7 text-[#f3ede2]/65">
              {t(
                contact.tagline ||
                  "A Dubai travel and lifestyle concierge: flights, stays, holidays, visas, private transport and bespoke arrangements under one trusted contact.",
              )}
            </p>
            {visibleSocialLinks.length > 0 ? (
              <div className="mt-7 flex gap-3">
                {visibleSocialLinks.map((item) => (
                  <a
                    key={item.platform}
                    href={item.href}
                    aria-label={item.label}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="grid size-9 place-items-center border border-white/15 text-[#f3ede2]/75 transition hover:border-[#c9a96e] hover:text-[#c9a96e]"
                  >
                    <SocialBrandIcon tone={item.platform} />
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <FooterColumnBlock column={companyColumn} localeCode={locale.code} />

          <FooterColumnBlock column={travelColumn} localeCode={locale.code} />

          <div>
            <h3 className="lux-eyebrow">{t("Concierge desk")}</h3>
            <div className="mt-5 grid gap-4 text-sm leading-6 text-[#f3ede2]/75">
              <p className="flex gap-3">
                <MapPin aria-hidden="true" className="mt-1 size-4 shrink-0 text-[#c9a96e]" />
                {t(CONCIERGE_LOCATION)}
              </p>
              <a href={`tel:${CONCIERGE_PHONE_TEL}`} className="flex gap-3 transition hover:text-[#c9a96e]">
                <Phone aria-hidden="true" className="mt-1 size-4 shrink-0 text-[#c9a96e]" />
                <span dir="ltr">{CONCIERGE_PHONE_DISPLAY}</span>
              </a>
              <a href={`mailto:${CONCIERGE_EMAIL}`} className="flex gap-3 transition hover:text-[#c9a96e]">
                <Mail aria-hidden="true" className="mt-1 size-4 shrink-0 text-[#c9a96e]" />
                {CONCIERGE_EMAIL}
              </a>
            </div>

            <div className="mt-9">
              <FooterColumnBlock column={legalColumn} localeCode={locale.code} />
            </div>
          </div>
        </div>

        <div className="mt-14 grid gap-5 border-t border-white/8 pt-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <form className="flex max-w-xl flex-col gap-3 sm:flex-row" action="#">
            <label className="sr-only" htmlFor="newsletter-email">
              {t("Email address")}
            </label>
            <input
              suppressHydrationWarning
              id="newsletter-email"
              type="email"
              placeholder={t(newsletter.placeholder)}
              className="min-h-11 flex-1 border border-white/15 bg-transparent px-4 text-sm text-[#f3ede2] outline-none transition placeholder:text-[#f3ede2]/40 focus:border-[#c9a96e]"
            />
            <button
              suppressHydrationWarning
              type="submit"
              className="lux-btn lux-btn-ghost min-h-11"
            >
              {t(newsletter.buttonLabel)}
            </button>
          </form>
          <p className="text-xs uppercase tracking-[0.2em] text-[#f3ede2]/45">
            &copy; {new Date().getFullYear()} {t("Fly Time. All rights reserved.")}
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumnBlock({
  column,
  localeCode,
}: {
  column: FooterColumnData;
  localeCode: string;
}) {
  return (
    <div>
      <h3 className="lux-eyebrow">{tr(localeCode, column.title)}</h3>
      <ul className="mt-5 grid gap-3 text-sm text-[#f3ede2]/70">
        {column.links.map((link) => (
          <li key={`${column.title}-${link.href}-${link.label}`}>
            <Link href={resolveLegacyServiceHref(link.href)} className="transition hover:text-[#c9a96e]">
              {tr(localeCode, link.label)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
