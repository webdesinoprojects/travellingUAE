import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import {
  CONCIERGE_EMAIL,
  CONCIERGE_LOCATION,
  CONCIERGE_PHONE_DISPLAY,
  CONCIERGE_PHONE_TEL,
  conciergeWhatsAppHref,
} from "@/lib/concierge-contact";
import { tr } from "@/lib/i18n";
import { getCurrentPublicLocale } from "@/server/public/translations";
import { EnquiryDesk } from "./EnquiryDesk";
import { SectionIntro } from "./SectionIntro";

export async function ContactSection() {
  const locale = await getCurrentPublicLocale();
  const t = (text: string) => tr(locale.code, text);

  return (
    <section id="enquire" className="scroll-mt-20 bg-background py-20 text-foreground sm:py-28">
      <div className="mx-auto grid w-full max-w-[1320px] items-start gap-12 px-4 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16 lg:px-10">
        {/* Sticky so the intro and contact card stay beside the (tall) form
            instead of leaving an empty column under them. */}
        <div className="min-w-0 lg:sticky lg:top-24">
          <SectionIntro
            eyebrow={t("Contact & enquiry desk")}
            title={t("Let us arrange your next experience.")}
            lead={t(
              "Planning a journey, looking for exceptional accommodation or need something arranged? Choose a service, share a few details and our team will come back to you, usually within a few hours.",
            )}
          />

          <div className="lux-dark mt-8 p-7 sm:p-8">
            <p className="lux-eyebrow">{t("Private concierge office")}</p>
            <p className="mt-3 font-serif text-3xl">{t("Fly Time")}</p>
            <dl className="mt-6 grid gap-5 text-sm">
              <ContactRow icon={MapPin} label={t("Office")}>
                {t(CONCIERGE_LOCATION)}
              </ContactRow>
              <ContactRow icon={Phone} label={t("Phone")}>
                <a href={`tel:${CONCIERGE_PHONE_TEL}`} dir="ltr" className="transition hover:text-[#c9a96e]">
                  {CONCIERGE_PHONE_DISPLAY}
                </a>
              </ContactRow>
              <ContactRow icon={Mail} label={t("Email")}>
                <a href={`mailto:${CONCIERGE_EMAIL}`} className="transition hover:text-[#c9a96e]">
                  {CONCIERGE_EMAIL}
                </a>
              </ContactRow>
            </dl>
            <a
              href={conciergeWhatsAppHref()}
              target="_blank"
              rel="noopener noreferrer"
              className="lux-btn lux-btn-gold mt-8 w-full"
            >
              <MessageCircle aria-hidden="true" className="size-4" />
              {t("Chat directly on WhatsApp")}
            </a>
            <a
              href="https://www.google.com/maps/search/?api=1&query=Dubai%2C+United+Arab+Emirates"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 block text-center text-[0.65rem] uppercase tracking-[0.24em] text-[#f3ede2]/55 transition hover:text-[#c9a96e]"
            >
              {t("25.2048° N, 55.2708° E · Open Google Maps")}
            </a>
          </div>
        </div>

        <div className="min-w-0">
          <EnquiryDesk />
        </div>
      </div>
    </section>
  );
}

function ContactRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Mail;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-4">
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#c9a96e]" />
      <div>
        <dt className="text-[0.62rem] uppercase tracking-[0.24em] text-[#f3ede2]/50">{label}</dt>
        <dd className="mt-1 text-[#f3ede2]/85">{children}</dd>
      </div>
    </div>
  );
}
