/** localStorage key for the visitor's chosen theme ("light" | "dark"). */
export const THEME_STORAGE_KEY = "flytime-theme";

/**
 * Runs inline in <head> before first paint (see app/layout.tsx): applies the
 * saved theme, or the system preference, as the `dark` class on <html>.
 * Wrapped in try/catch because storage access can throw (private mode,
 * blocked site data).
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;
