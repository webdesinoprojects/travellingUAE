"use client";

import { Globe2, Mail, Menu, Phone, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import {
  CONCIERGE_EMAIL,
  CONCIERGE_PHONE_DISPLAY,
  conciergeWhatsAppHref,
} from "@/lib/concierge-contact";
import { cn } from "@/lib/utils";
import type { PublicHeaderCopy, PublicLocale } from "@/types/locale";
import type { NavItem } from "@/types/travel";

type HeaderProps = {
  copy: PublicHeaderCopy;
  currentLocale: PublicLocale;
  locales: PublicLocale[];
  navItems: NavItem[];
};

const LINK_TEXT =
  "text-[0.68rem] font-normal uppercase leading-none tracking-[0.16em] text-[#f3ede2]/80 transition hover:text-[#c9a96e]";

export function Header({ copy, currentLocale, locales, navItems }: HeaderProps) {
  const pathname = usePathname();
  const navRef = useRef<HTMLDivElement>(null);
  const [openDesktopMenu, setOpenDesktopMenu] = useState<string | null>(null);
  const [openMobileMenu, setOpenMobileMenu] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const isHome = pathname === "/";
  const solid = scrolled || !isHome || drawerOpen;

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 40);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        navRef.current?.contains(event.target)
      ) {
        return;
      }

      setOpenDesktopMenu(null);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenDesktopMenu(null);
        setOpenMobileMenu(null);
        setDrawerOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Lock page scroll behind the open mobile drawer.
  useEffect(() => {
    if (!drawerOpen) {
      return;
    }

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [drawerOpen]);

  function closeDrawer() {
    setDrawerOpen(false);
    setOpenMobileMenu(null);
  }

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300",
        solid
          ? "border-b border-white/8 bg-[#0c0b09]/94 backdrop-blur-md"
          : "border-b border-transparent bg-transparent",
      )}
    >
      <div
        ref={navRef}
        className="mx-auto flex h-[68px] w-full max-w-[1440px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-10"
      >
        <BrandLogo tone="light" size="xs" />

        <nav
          className="hidden min-w-0 flex-1 items-center justify-center gap-6 xl:flex 2xl:gap-8"
          aria-label="Primary navigation"
        >
          {navItems.map((item) => {
            const menuId = getMenuId(item);

            return (
              <NavEntry
                key={menuId}
                item={item}
                isActive={isActivePath(pathname, item)}
                isOpen={openDesktopMenu === menuId}
                menuId={menuId}
                onClose={() => setOpenDesktopMenu(null)}
                onToggle={() =>
                  setOpenDesktopMenu((current) =>
                    current === menuId ? null : menuId,
                  )
                }
              />
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <LanguageSelector
            currentLocale={currentLocale}
            locales={locales}
            pathname={pathname}
          />
          <div className="shrink-0">
            <ThemeToggle tone="onDark" />
          </div>
          <Link
            href="/enquire"
            className="ms-1 hidden h-9 items-center border border-[#c9a96e] px-4 text-[0.66rem] font-normal uppercase tracking-[0.18em] text-[#c9a96e] transition hover:bg-[#c9a96e] hover:text-[#0c0b09] sm:inline-flex"
          >
            {copy.enquire}
          </Link>
          <button
            type="button"
            aria-expanded={drawerOpen}
            aria-controls="mobile-drawer"
            onClick={() => setDrawerOpen((open) => !open)}
            className="grid size-9 place-items-center border border-white/15 text-[#f3ede2] xl:hidden"
          >
            {drawerOpen ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
            <span className="sr-only">
              {drawerOpen ? "Close menu" : "Open menu"}
            </span>
          </button>
        </div>
      </div>

      {drawerOpen ? (
        <div
          id="mobile-drawer"
          className="h-[calc(100dvh-68px)] overflow-y-auto border-t border-white/8 bg-[#0c0b09] px-4 pb-10 pt-4 sm:px-6 xl:hidden"
        >
          <nav className="grid" aria-label="Mobile navigation">
            {navItems.map((item) => {
              const menuId = getMenuId(item);

              return (
                <MobileNavEntry
                  key={menuId}
                  item={item}
                  isOpen={openMobileMenu === menuId}
                  onNavigate={closeDrawer}
                  onToggle={() =>
                    setOpenMobileMenu((current) =>
                      current === menuId ? null : menuId,
                    )
                  }
                />
              );
            })}
          </nav>

          <Link
            href="/enquire"
            onClick={closeDrawer}
            className="lux-btn lux-btn-gold mt-8 w-full"
          >
            {copy.enquire}
          </Link>

          <div className="mt-8 grid gap-3 border-t border-white/10 pt-6 text-sm text-[#f3ede2]/75">
            <p className="lux-eyebrow !text-[#c9a96e]">Direct concierge desk</p>
            <a href={conciergeWhatsAppHref()} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-[#c9a96e]">
              <Phone aria-hidden="true" className="size-4" />
              WhatsApp {CONCIERGE_PHONE_DISPLAY}
            </a>
            <a href={`mailto:${CONCIERGE_EMAIL}`} className="flex items-center gap-3 hover:text-[#c9a96e]">
              <Mail aria-hidden="true" className="size-4" />
              {CONCIERGE_EMAIL}
            </a>
            <div className="mt-2 md:hidden">
              <MobileLanguageLinks locales={locales} pathname={pathname} currentLocale={currentLocale} />
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}

function NavEntry({
  isActive,
  isOpen,
  item,
  menuId,
  onClose,
  onToggle,
}: {
  isActive: boolean;
  isOpen: boolean;
  item: NavItem;
  menuId: string;
  onClose: () => void;
  onToggle: () => void;
}) {
  const activeClass = isActive ? "!text-[#c9a96e]" : "";

  if (item.children?.length) {
    return (
      <div className="relative">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={`${menuId}-menu`}
          onClick={onToggle}
          className={cn("inline-flex h-9 items-center gap-1.5 whitespace-nowrap", LINK_TEXT, activeClass)}
        >
          {item.label}
          <DownCaret />
        </button>
        {isOpen ? (
          <div
            id={`${menuId}-menu`}
            className="absolute start-1/2 top-11 z-20 grid min-w-60 -translate-x-1/2 border border-white/10 bg-[#0c0b09] py-2 shadow-[0_24px_60px_rgb(0_0_0/0.45)] rtl:translate-x-1/2"
          >
            {item.children.map((child) => (
              <Link
                key={`${child.href}:${child.label}`}
                href={child.href}
                onClick={onClose}
                className="px-5 py-2.5 text-[0.8rem] tracking-[0.02em] text-[#f3ede2]/80 transition hover:bg-white/[0.04] hover:text-[#c9a96e]"
              >
                {child.label}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <Link
      href={item.href}
      className={cn("inline-flex h-9 items-center whitespace-nowrap", LINK_TEXT, activeClass)}
    >
      {item.label}
    </Link>
  );
}

function MobileNavEntry({
  isOpen,
  item,
  onNavigate,
  onToggle,
}: {
  isOpen: boolean;
  item: NavItem;
  onNavigate: () => void;
  onToggle: () => void;
}) {
  const rowClass =
    "flex w-full items-center justify-between border-b border-white/8 py-3.5 text-start text-[0.78rem] uppercase tracking-[0.16em] text-[#f3ede2]/90 transition hover:text-[#c9a96e]";

  if (item.children?.length) {
    return (
      <div>
        <button type="button" aria-expanded={isOpen} onClick={onToggle} className={rowClass}>
          {item.label}
          <DownCaret />
        </button>
        {isOpen ? (
          <div className="grid gap-1 py-2 ps-4">
            {item.children.map((child) => (
              <Link
                key={`${child.href}:${child.label}`}
                href={child.href}
                onClick={onNavigate}
                className="py-2 text-sm text-[#f3ede2]/75 transition hover:text-[#c9a96e]"
              >
                {child.label}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <Link href={item.href} onClick={onNavigate} className={rowClass}>
      {item.label}
    </Link>
  );
}

function DownCaret() {
  return (
    <span
      aria-hidden="true"
      className="mb-0.5 size-[5px] rotate-45 border-b border-r border-current opacity-70"
    />
  );
}

function LanguageSelector({
  currentLocale,
  locales,
  pathname,
}: {
  currentLocale: PublicLocale;
  locales: PublicLocale[];
  pathname: string;
}) {
  if (locales.length < 2) {
    return null;
  }

  return (
    <details className="group relative hidden md:block">
      <summary className="inline-flex h-9 cursor-pointer list-none items-center gap-1.5 border border-white/15 px-2.5 text-[0.66rem] uppercase tracking-[0.16em] text-[#f3ede2]/85 transition hover:border-[#c9a96e]">
        <Globe2 aria-hidden="true" className="size-3.5" />
        <span>{currentLocale.code.toUpperCase()}</span>
        <DownCaret />
      </summary>
      <div className="absolute end-0 top-11 z-20 grid min-w-40 border border-white/10 bg-[#0c0b09] py-2 shadow-xl">
        {locales.map((locale) => (
          <Link
            key={locale.code}
            href={buildLocaleHref(pathname, locale.code)}
            className="px-4 py-2 text-sm text-[#f3ede2]/85 transition hover:text-[#c9a96e]"
          >
            {locale.code.toUpperCase()}
            <span className="ms-2 text-xs text-[#f3ede2]/50">{locale.name}</span>
          </Link>
        ))}
      </div>
    </details>
  );
}

function MobileLanguageLinks({
  currentLocale,
  locales,
  pathname,
}: {
  currentLocale: PublicLocale;
  locales: PublicLocale[];
  pathname: string;
}) {
  if (locales.length < 2) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {locales.map((locale) => (
        <Link
          key={locale.code}
          href={buildLocaleHref(pathname, locale.code)}
          className={cn(
            "border px-3 py-1.5 text-xs uppercase tracking-[0.18em]",
            locale.code === currentLocale.code
              ? "border-[#c9a96e] text-[#c9a96e]"
              : "border-white/15 text-[#f3ede2]/75",
          )}
        >
          {locale.name}
        </Link>
      ))}
    </div>
  );
}

function isActivePath(pathname: string, item: NavItem) {
  if (item.href === "/") {
    return pathname === "/";
  }

  const hrefs = [item.href, ...(item.children ?? []).map((child) => child.href)]
    .map((href) => href.split(/[?#]/)[0])
    .filter((href) => href && href !== "/");

  return hrefs.some((href) => pathname === href || pathname.startsWith(`${href}/`));
}

function buildLocaleHref(pathname: string, locale: string) {
  const params = new URLSearchParams();
  params.set("locale", locale);
  params.set("returnTo", pathname);
  return `/api/public/locale?${params.toString()}`;
}

function getMenuId(item: NavItem) {
  return `${item.href}:${item.label}`;
}
