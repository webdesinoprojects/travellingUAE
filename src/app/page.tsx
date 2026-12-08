import { redirect } from "next/navigation";
import { EsimPromoSection } from "@/components/home/EsimPromoSection";
import { Testimonials } from "@/components/home/Testimonials";
import { AboutSection } from "@/components/home/concierge/AboutSection";
import { ConciergeHero } from "@/components/home/concierge/ConciergeHero";
import { ContactSection } from "@/components/home/concierge/ContactSection";
import {
  GallerySection,
  HowItWorksSection,
  WhyChooseSection,
} from "@/components/home/concierge/ExperienceSections";
import { PrivateJetSection } from "@/components/home/concierge/PrivateJetSection";
import { ServicesShowcase } from "@/components/home/concierge/ServicesShowcase";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { serviceHref } from "@/lib/service-routes";
import { getEsimPromoContent } from "@/server/public/esim-promo";
import { getPublicHomeContent } from "@/server/public/home";

type HomeProps = {
  searchParams: Promise<{
    service?: string | string[];
  }>;
};

/**
 * Concierge homepage. There is no search box any more: every service is
 * reached through the services grid (online booking pages or enquiry forms).
 * The old hero search components in `components/home/Hero*` are unused.
 */
export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  const legacyService = Array.isArray(params.service)
    ? params.service[0]
    : params.service;

  // Old links such as `/?service=flight#travel-search` go to the real page.
  const target = serviceHref(legacyService);
  if (target) {
    redirect(target);
  }

  const [homeContent, esimPromo] = await Promise.all([
    getPublicHomeContent(),
    getEsimPromoContent(),
  ]);

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <main>
        <ConciergeHero />
        <AboutSection />
        <ServicesShowcase />
        <EsimPromoSection content={esimPromo} />
        <PrivateJetSection />
        <WhyChooseSection />
        <GallerySection />
        {homeContent.testimonials.length > 0 ? (
          <Testimonials
            testimonials={homeContent.testimonials}
            section={homeContent.testimonialsSection}
          />
        ) : null}
        <HowItWorksSection />
        <ContactSection />
      </main>
      <SiteFooter />
    </div>
  );
}
