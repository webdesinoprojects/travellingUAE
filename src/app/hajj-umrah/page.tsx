import { CheckCircle2, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { HajjUmrahEnquiryForm } from "@/components/hajj-umrah/HajjUmrahEnquiryForm";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { tr } from "@/lib/i18n";
import { getPublicHajjUmrahContent } from "@/server/public/hajj-umrah";
import { getCurrentPublicLocale } from "@/server/public/translations";

const unsplash = (id: string, width: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;

const HAJJ_HERO_IMAGES = [
  {
    src: unsplash("1564769625905-50e93615e769", 1800),
    alt: "Pilgrims beside the gold-embroidered door of the Kaaba in Makkah",
  },
  {
    src: unsplash("1591604129939-f1efa4d9f7fa", 1100),
    alt: "The Prophet's Mosque in Madinah with its green dome at sunset",
  },
  {
    src: unsplash("1565552645632-d725f8bfc19a", 1100),
    alt: "The Makkah clock tower rising above the Grand Mosque",
  },
];

/**
 * Images placed inside the CMS article are swapped for these, in order. The
 * CMS currently holds placeholder pictures; text and layout still come from
 * the CMS.
 */
const HAJJ_ARTICLE_IMAGES = [
  {
    src: unsplash("1580418827493-f2b22c0a76cb", 1400),
    alt: "Hotels and towers around the Grand Mosque in Makkah",
  },
  {
    src: unsplash("1584551246679-0daf3d275d0f", 1400),
    alt: "Worshippers at prayer inside a mosque",
  },
  {
    src: unsplash("1565552645632-d725f8bfc19a", 1400),
    alt: "The Makkah clock tower rising above the Grand Mosque",
  },
];

export async function generateMetadata(): Promise<Metadata> {
  const content = await getPublicHajjUmrahContent();

  return {
    title: content.seoTitle,
    description: content.seoDescription,
  };
}

export default async function HajjUmrahPage() {
  const [content, locale] = await Promise.all([
    getPublicHajjUmrahContent(),
    getCurrentPublicLocale(),
  ]);
  const t = (text: string) => tr(locale.code, text);

  return (
    <>
      <main className="min-h-screen bg-background text-foreground">
        <section className="lux-dark relative isolate overflow-hidden">
          {/* Fixed, curated pilgrimage photography (the CMS hero image is
              not used here until the client supplies their own). */}
          <div className="absolute inset-0 -z-10 grid grid-cols-1 gap-1 sm:grid-cols-[1.4fr_1fr]">
            <div className="relative min-w-0">
              <Image
                src={HAJJ_HERO_IMAGES[0].src}
                alt={HAJJ_HERO_IMAGES[0].alt}
                fill
                preload
                sizes="(min-width: 640px) 60vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="hidden min-w-0 grid-rows-2 gap-1 sm:grid">
              {HAJJ_HERO_IMAGES.slice(1).map((image) => (
                <div key={image.src} className="relative min-h-0">
                  <Image
                    src={image.src}
                    alt={image.alt}
                    fill
                    sizes="40vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-linear-to-t from-[#0c0b09]/92 via-[#0c0b09]/45 to-[#0c0b09]/30"
          />
          <div className="mx-auto flex min-h-[460px] w-full max-w-[1320px] flex-col justify-end px-4 pb-12 pt-36 sm:min-h-[540px] sm:px-6 lg:min-h-[600px] lg:px-10 lg:pb-16">
            <p className="lux-eyebrow flex items-center gap-3">
              <span className="lux-rule" aria-hidden="true" />
              {t("Pilgrimage · Makkah & Madinah")}
            </p>
            <h1 className="lux-display mt-5 max-w-3xl text-[2.6rem] text-[#f3ede2] sm:text-6xl">
              {content.heroTitle}
            </h1>
          </div>
        </section>

        <section className="mx-auto grid w-full max-w-[1320px] gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_480px] lg:px-10 lg:py-16 xl:gap-16">
          <div className="min-w-0">
            <nav
              aria-label="Breadcrumb"
              className="mb-9 flex items-center gap-2 text-sm font-semibold text-muted-foreground"
            >
              <Link href="/" className="transition hover:text-brand-blue">
                {t("Home")}
              </Link>
              <ChevronRight aria-hidden="true" className="size-4 rtl:rotate-180" />
              <span className="text-brand-blue">{t(content.breadcrumbLabel)}</span>
            </nav>

            <article className="max-w-5xl break-words">
              <h2 className="font-serif text-3xl font-semibold leading-tight text-brand-blue sm:text-4xl">
                {content.pageHeading}
              </h2>

              <div className="mt-6 grid gap-5 text-base font-medium leading-8 text-brand-navy/86 dark:text-white/78">
                <MarkdownContent markdown={content.contentMarkdown} />
              </div>

              <div className="mt-7">
                <h3 className="text-lg font-extrabold text-brand-navy dark:text-white">
                  {t("Key Benefits:")}
                </h3>
                <ul className="mt-4 grid gap-3 text-base font-semibold text-brand-navy/86 dark:text-white/78">
                  {content.benefits.map((benefit) => (
                    <li key={benefit} className="flex gap-3">
                      <CheckCircle2
                        aria-hidden="true"
                        className="mt-0.5 size-5 shrink-0 text-brand-blue dark:text-brand-sky"
                      />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 text-base font-semibold leading-8 text-brand-navy/86 dark:text-white/78">
                  {content.closingCtaText}
                </p>
              </div>
            </article>
          </div>

          <aside className="min-w-0 lg:pt-14">
            <div className="lg:sticky lg:top-28">
              <HajjUmrahEnquiryForm
                intro={content.formIntro}
                title={content.formTitle}
              />
            </div>
          </aside>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function MarkdownContent({ markdown }: { markdown: string }) {
  const blocks = toBlocks(markdown);
  let imageCount = 0;

  return blocks.map((block, index) => {
    const key = `${block.type}-${index}-${block.content.slice(0, 16)}`;

    if (block.type === "heading") {
      return (
        <h3
          key={key}
          className="font-serif text-2xl font-semibold leading-tight text-brand-navy dark:text-white"
        >
          {block.content}
        </h3>
      );
    }

    if (block.type === "quote") {
      return (
        <blockquote
          key={key}
          className="border-l-4 border-brand-sand pl-4 font-semibold italic text-brand-blue dark:text-brand-sky"
        >
          {renderInline(block.content)}
        </blockquote>
      );
    }

    if (block.type === "code") {
      return (
        <pre
          key={key}
          className="overflow-x-auto rounded-lg border border-border-soft bg-brand-navy p-4 text-sm leading-6 text-white"
        >
          <code>{block.content}</code>
        </pre>
      );
    }

    if (block.type === "image") {
      const image = HAJJ_ARTICLE_IMAGES[imageCount % HAJJ_ARTICLE_IMAGES.length];
      imageCount += 1;

      return (
        <figure key={key} className="overflow-hidden border border-border-soft">
          <Image
            src={image.src}
            alt={image.alt}
            width={1200}
            height={720}
            sizes="(min-width: 1024px) 58vw, 100vw"
            className="aspect-[5/3] h-auto w-full object-cover"
          />
          <figcaption className="bg-surface-muted px-4 py-2.5 text-xs text-foreground/65">
            {image.alt}
          </figcaption>
        </figure>
      );
    }

    return <p key={key}>{renderInline(block.content)}</p>;
  });
}

type MarkdownBlock =
  | { type: "heading" | "quote" | "paragraph" | "code"; content: string }
  | { type: "image"; content: string; url: string; alt: string };

function toBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.split(/\r?\n/);
  const blocks: MarkdownBlock[] = [];
  let paragraph: string[] = [];
  let code: string[] | null = null;

  function flushParagraph() {
    if (paragraph.length > 0) {
      blocks.push({ type: "paragraph", content: paragraph.join(" ") });
      paragraph = [];
    }
  }

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      if (code) {
        blocks.push({ type: "code", content: code.join("\n") });
        code = null;
      } else {
        flushParagraph();
        code = [];
      }
      continue;
    }

    if (code) {
      code.push(line);
      continue;
    }

    const trimmed = line.trim();

    if (!trimmed) {
      flushParagraph();
      continue;
    }

    const image = trimmed.match(/^!\[([^\]]*)\]\((https:\/\/[^)\s]+)\)$/);

    if (image && isTrustedMediaUrl(image[2])) {
      flushParagraph();
      blocks.push({
        type: "image",
        content: trimmed,
        alt: image[1] ?? "",
        url: image[2],
      });
      continue;
    }

    if (trimmed.startsWith("# ")) {
      flushParagraph();
      blocks.push({ type: "heading", content: trimmed.slice(2).trim() });
      continue;
    }

    if (trimmed.startsWith("## ")) {
      flushParagraph();
      blocks.push({ type: "heading", content: trimmed.slice(3).trim() });
      continue;
    }

    if (trimmed.startsWith("> ")) {
      flushParagraph();
      blocks.push({ type: "quote", content: trimmed.slice(2).trim() });
      continue;
    }

    paragraph.push(trimmed);
  }

  flushParagraph();

  if (code) {
    blocks.push({ type: "code", content: code.join("\n") });
  }

  return blocks;
}

function isTrustedMediaUrl(value: string | undefined) {
  if (!value) {
    return false;
  }

  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      ["images.unsplash.com", "res.cloudinary.com", "ik.imagekit.io"].includes(
        url.hostname,
      )
    );
  } catch {
    return false;
  }
}

function renderInline(value: string) {
  const parts = value.split(/(\[[^\]]+\]\([^)]+\))/g);

  return parts.map((part, index) => {
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]+)\)$/);

    if (link) {
      return (
        <a
          key={`${part}-${index}`}
          href={link[2]}
          className="font-extrabold text-brand-blue underline decoration-brand-sand underline-offset-4 dark:text-brand-sky"
          rel={link[2].startsWith("http") ? "noreferrer" : undefined}
          target={link[2].startsWith("http") ? "_blank" : undefined}
        >
          {link[1]}
        </a>
      );
    }

    return part;
  });
}
