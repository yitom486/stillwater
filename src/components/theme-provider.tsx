import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";

export type ThemeSetting = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export interface ThemeTransitionOrigin {
  x: number;
  y: number;
}

interface ThemeContextValue {
  theme: ThemeSetting;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemeSetting, origin?: ThemeTransitionOrigin) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "system",
  resolvedTheme: "light",
  setTheme: () => {},
});

export const THEME_INIT_SCRIPT = `(() => {
  try {
    const stored = localStorage.getItem("stillwater-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = stored === "dark" || ((stored === "system" || !stored) && prefersDark);
    document.documentElement.classList.toggle("dark", isDark);
  } catch {}
})();`;

function resolveSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function resolveSetting(setting: ThemeSetting): ResolvedTheme {
  return setting === "system" ? resolveSystemTheme() : setting;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeSetting>("system");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");

  const applyImmediate = useCallback((setting: ThemeSetting) => {
    const resolved = resolveSetting(setting);
    document.documentElement.classList.toggle("dark", resolved === "dark");
    setThemeState(setting);
    setResolvedTheme(resolved);
    return resolved;
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem("stillwater-theme");
    const initial: ThemeSetting =
      stored === "light" || stored === "dark" || stored === "system" ? stored : "system";
    applyImmediate(initial);

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      const current = localStorage.getItem("stillwater-theme");
      if (!current || current === "system") {
        applyImmediate("system");
      }
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [applyImmediate]);

  const setTheme = useCallback(
    (next: ThemeSetting, origin?: ThemeTransitionOrigin) => {
      const nextResolved = resolveSetting(next);
      localStorage.setItem("stillwater-theme", next);

      const supportsTransition =
        typeof document !== "undefined" &&
        "startViewTransition" in document &&
        typeof (document as Document & { startViewTransition?: unknown }).startViewTransition ===
          "function" &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
        nextResolved !== resolvedTheme;

      if (!supportsTransition) {
        applyImmediate(next);
        return;
      }

      const x = origin?.x ?? window.innerWidth / 2;
      const y = origin?.y ?? window.innerHeight / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      const transition = (
        document as Document & {
          startViewTransition: (cb: () => void) => { ready: Promise<void> };
        }
      ).startViewTransition(() => {
        flushSync(() => {
          applyImmediate(next);
        });
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 460,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {
          // Ignore interrupted transitions.
        });
    },
    [applyImmediate, resolvedTheme],
  );

  const value = useMemo(
    () => ({ theme, resolvedTheme, setTheme }),
    [theme, resolvedTheme, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
