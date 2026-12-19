// Light / dark / system colour theme. The choice is a personal preference, so it lives in localStorage, not the URL.

export type ThemeMode = "light" | "dark" | "system";
export const THEME_KEY = "theme";

/**
 * Runs in <head> before the first paint (src/app/layout.tsx), so a dark page never flashes light.
 * Keep it in step with applyTheme below. It also follows the device when the mode is "system".
 */
export const THEME_SCRIPT = `(function(){var q=matchMedia("(prefers-color-scheme: dark)");function a(){var t=null;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}document.documentElement.setAttribute("data-bs-theme",t==="dark"||(t!=="light"&&q.matches)?"dark":"light")}a();q.addEventListener("change",a)})()`;

export function readTheme(): ThemeMode {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

export function applyTheme(mode: ThemeMode) {
  try {
    if (mode === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, mode);
  } catch {
    // Private mode etc.: the theme still changes for this page.
  }
  const dark = mode === "dark" || (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-bs-theme", dark ? "dark" : "light");
}
