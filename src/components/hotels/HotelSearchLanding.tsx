import { BadgeCheck, Clock3, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { HeroHotelSearch } from "@/components/home/HeroHotelSearch";
import { tr } from "@/lib/i18n";
import { getCurrentPublicLocale } from "@/server/public/translations";

const HERO =
  "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=2400&q=80";

/**
 * Entry point for live hotel booking. The homepage no longer has a search
 * box, so `/hotels` without an active search shows this form.
 */
export async function HotelSearchLanding({ expired = false }: { expired?: boolean }) {
  const locale = await getCurrentPublicLocale();
  const t = (text: string) => tr(locale.code, text);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="lux-dark relative isolate flex min-h-[100svh] items-center overflow-hidden">
        <Image
          src={HERO}
          alt="Resort pool lit up at night"
          fill
          preload
          sizes="100vw"
          className="-z-10 object-cover"
        />
        <div className="hero-mask absolute inset-0 -z-10" aria-hidden="true" />
        <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 pt-36 sm:px-6 lg:pb-24 lg:pt-44">
          <p className="lux-eyebrow flex items-center gap-3">
            <span className="lux-rule" aria-hidden="true" />
            {t("Luxury Hotels & Resorts")}
          </p>
          <h1 className="lux-display mt-5 max-w-3xl text-[2.6rem] sm:text-6xl">
            {t("Find your next stay.")}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-[#f3ede2]/75">
            {t(
              "Live availability and rates from hotels and resorts worldwide. Book online in minutes, or ask our concierge to arrange it for you.",
            )}
          </p>

          {expired ? (
            <p
              role="status"
              className="mt-6 max-w-2xl border border-[#c9a96e]/40 bg-black/30 px-4 py-3 text-sm text-[#f3ede2]/85"
            >
              {locale.code === "ar"
                ? "تتغير أسعار الفنادق بسرعة، لذا انتهت صلاحية بحثك السابق. ابحث مجدداً للحصول على الأسعار الحالية."
                : "Hotel prices change quickly, so your previous search has expired. Search again for current rates."}
            </p>
          ) : null}

          <div className="mt-9 border border-white/15 bg-white/10 p-3 backdrop-blur-xl sm:p-4">
            <HeroHotelSearch />
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-[0.7rem] uppercase tracking-[0.2em] text-[#f3ede2]/70">
            <li className="flex items-center gap-2">
              <BadgeCheck aria-hidden="true" className="size-4 text-[#c9a96e]" />
              {t("Live rates")}
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck aria-hidden="true" className="size-4 text-[#c9a96e]" />
              {t("Secure payment")}
            </li>
            <li className="flex items-center gap-2">
              <Clock3 aria-hidden="true" className="size-4 text-[#c9a96e]" />
              {t("24/7 concierge support")}
            </li>
          </ul>
        </div>
      </section>
    </main>
  );
}
