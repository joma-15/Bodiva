/**
 * Theme preference helpers.
 *
 * The chosen theme is stored in localStorage so it survives reloads. Until the
 * user makes an explicit choice, the app follows the operating system setting.
 * The initial theme is applied by a tiny inline script in index.html to avoid a
 * flash of the wrong theme before React mounts.
 */

export type Theme = "light" | "dark";
export type ThemePreference = Theme | "system";

const STORAGE_KEY = "bodiva.theme";

const THEME_COLORS: Record<Theme, string> = {
  light: "#f6f7fc",
  dark: "#0b0e18",
};

function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark";
}

export function getStoredTheme(): Theme | null {
  if (typeof window === "undefined") return null;

  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

export function getSystemTheme(): Theme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light";
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

/** Stored preference wins; otherwise follow the system setting. */
export function resolveTheme(): Theme {
  return getStoredTheme() ?? getSystemTheme();
}

/** Apply the theme to the document and keep the browser UI in sync. */
export function applyTheme(theme: Theme): void {
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;

  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.setAttribute("content", THEME_COLORS[theme]);
}

export function saveTheme(theme: Theme): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* Storage unavailable (private mode / quota) — theme still applies for this session. */
  }
}
