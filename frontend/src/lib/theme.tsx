import { flushSync } from "react-dom";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Theme = "light" | "dark";
const KEY = "em_theme";

function initial(): Theme {
  const saved = localStorage.getItem(KEY);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

const ThemeContext = createContext<{ theme: Theme; toggle: () => void } | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initial);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#0d0818" : "#6a1b9a");
  }, [theme]);

  const toggle = useCallback(() => {
    const root = document.documentElement;
    const next: Theme = theme === "dark" ? "light" : "dark";
    const apply = () => {
      localStorage.setItem(KEY, next);
      root.classList.toggle("dark", next === "dark");
      setTheme(next);
    };

    const animate =
      typeof document.startViewTransition === "function" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!animate) {
      // Older browsers: plain colour cross-fade
      root.classList.add("theme-switching");
      window.setTimeout(() => root.classList.remove("theme-switching"), 600);
      apply();
      return;
    }
    // Curtain wipe: night pulls DOWN from the top, day rises UP from the bottom (see index.css).
    root.dataset.wipe = next === "dark" ? "down" : "up";
    const vt = document.startViewTransition(() => flushSync(apply));
    void vt.finished.finally(() => delete root.dataset.wipe);
  }, [theme]);

  const value = useMemo(() => ({ theme, toggle }), [theme, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
