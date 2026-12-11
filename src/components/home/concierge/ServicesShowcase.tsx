"use client";

import { ArrowRight, Check, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/components/providers/LocaleProvider";
import { conciergeWhatsAppHref } from "@/lib/concierge-contact";
import { cn } from "@/lib/utils";
import { SERVICE_CATEGORIES, SERVICES, type ServiceCategory } from "./content";
import { SectionIntro } from "./SectionIntro";

export function ServicesShowcase() {
  const { t } = useI18n();
  const [category, setCategory] = useState<"all" | ServiceCategory>("all");
  const visible =
    category === "all"
      ? SERVICES
      : SERVICES.filter((service) => service.category === category);

  return (
    <section id="services" className="lux-dark scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionIntro
            eyebrow={t("Our services · Concierge portfolio")}
            title={t("Curated travel, hospitality & lifestyle.")}
            lead={t(
              "Book hotels, holidays and eSIMs online in minutes. For everything else, tell us what you need and our team arranges it.",
            )}
          />
        </div>

        <div
          role="group"
          aria-label={t("Filter services")}
          className="no-scrollbar -mx-4 mt-10 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {SERVICE_CATEGORIES.map((item) => {
            const active = item.key === category;

            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(item.key)}
                className={cn(
                  "shrink-0 border px-4 py-2.5 text-[0.68rem] uppercase tracking-[0.2em] transition",
                  active
                    ? "border-[#c9a96e] bg-[#c9a96e] text-[#0c0b09]"
                    : "border-white/15 text-[#f3ede2]/75 hover:border-[#c9a96e] hover:text-[#c9a96e]",
                )}
              >
                {t(item.label)}
              </button>
            );
          })}
        </div>

        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {visible.map((service) => {
            const number = SERVICES.indexOf(service) + 1;

            return (
              <li key={service.href} className="group flex flex-col overflow-hidden border border-white/10 bg-[#13110e] transition duration-300 hover:-translate-y-1 hover:border-[#c9a96e]/50 hover:shadow-[0_24px_60px_rgb(0_0_0/0.45)] motion-reduce:hover:translate-y-0">
                <Link href={service.href} className="relative block aspect-[16/10] overflow-hidden" tabIndex={-1} aria-hidden="true">
                  <Image
                    src={service.image}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover opacity-80 transition duration-700 group-hover:scale-105 group-hover:opacity-100"
                  />
                  <span className="absolute inset-0 bg-linear-to-t from-[#13110e] via-[#13110e]/10 to-transparent" />
                </Link>
                <div className="flex flex-1 flex-col px-6 pb-6 pt-3 sm:px-7 sm:pb-7">
                  <p className="text-[0.65rem] uppercase tracking-[0.24em] text-[#c9a96e]">
                    {String(number).padStart(2, "0")} · {t(service.tag)}
                  </p>
                  <h3 className="mt-3 font-serif text-[1.7rem] leading-tight text-[#f3ede2]">
                    <Link href={service.href} className="transition hover:text-[#c9a96e]">
                      {t(service.title)}
                    </Link>
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-[#f3ede2]/65">{t(service.description)}</p>
                  <ul className="mb-7 mt-4 grid gap-2 text-sm text-[#f3ede2]/75">
                    {service.points.map((point) => (
                      <li key={point} className="flex gap-2.5">
                        <Check aria-hidden="true" className="mt-1 size-3.5 shrink-0 text-[#c9a96e]" />
                        {t(point)}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-t border-white/10 pt-5">
                    <Link
                      href={service.href}
                      className="inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.2em] text-[#c9a96e] transition hover:text-[#f3ede2]"
                    >
                      {t(service.cta)}
                      <ArrowRight aria-hidden="true" className="size-3.5 rtl:rotate-180" />
                    </Link>
                    <a
                      href={conciergeWhatsAppHref(`Hello Fly Time, I would like to enquire about ${service.title}.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.2em] text-[#f3ede2]/55 transition hover:text-[#f3ede2]"
                    >
                      <MessageCircle aria-hidden="true" className="size-3.5" />
                      {t("WhatsApp")}
                    </a>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
