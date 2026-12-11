"use client";

import { Moon, Sun } from "lucide-react";
import { useRef, useSyncExternalStore } from "react";

import { useI18n } from "@/components/providers/LocaleProvider";
import { THEME_STORAGE_KEY } from "@/lib/theme";

type Theme = "light" | "dark";

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => {
    ready: Promise<void>;
  };
};

/**
 * The `dark` class on <html> is the single source of truth. It's set before
 * first paint by THEME_INIT_SCRIPT (app/layout.tsx), so this component only
 * reads it. useSyncExternalStore renders the server snapshot ("light") during
 * hydration and then switches to the real value, so there is no mismatch.
 */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
}

function getTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerTheme(): Theme {
  return "light";
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage can be unavailable (private mode); the class still applies.
  }
}

export function ThemeToggle({ tone = "default" }: { tone?: "default" | "onDark" }) {
  const theme = useSyncExternalStore(subscribe, getTheme, getServerTheme);
  const { t } = useI18n();
  const buttonRef = useRef<HTMLButtonElement>(null);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    const transitionDocument = document as ViewTransitionDocument;

    if (!transitionDocument.startViewTransition) {
      applyTheme(nextTheme);
      return;
    }

    const transition = transitionDocument.startViewTransition(() => {
      applyTheme(nextTheme);
    });

    void transition.ready.then(() => {
      const rect = buttonRef.current?.getBoundingClientRect();

      if (!rect) {
        return;
      }

      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 420,
          easing: "cubic-bezier(.2,.8,.2,1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    });
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={t(`Switch to ${theme === "dark" ? "light" : "dark"} mode`)}
      onClick={toggleTheme}
      className={
        tone === "onDark"
          ? "relative grid size-9 overflow-hidden border border-white/15 bg-transparent text-[#f3ede2]/85 transition hover:border-[#c9a96e] hover:text-[#c9a96e]"
          : "relative grid size-10 overflow-hidden rounded-lg border border-border-soft bg-surface text-brand-navy shadow-sm transition hover:border-brand-blue hover:bg-surface-muted dark:bg-white/[0.08] dark:text-white dark:hover:border-brand-sand"
      }
    >
      {/* Icons switch with the `dark:` variant (pure CSS), so the markup is
          identical on server and client whatever the theme. */}
      <Sun
        className="absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rotate-0 scale-100 opacity-100 transition duration-300 dark:rotate-90 dark:scale-0 dark:opacity-0"
        aria-hidden="true"
      />
      <Moon
        className="absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 -rotate-90 scale-0 opacity-0 transition duration-300 dark:rotate-0 dark:scale-100 dark:opacity-100"
        aria-hidden="true"
      />
    </button>
  );
}
