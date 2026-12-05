"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSitePalette } from "@zentauri-ui/shared/site-palette";
import { useLocalStorage } from "@zentauri-ui/zentauri-components/hooks/useLocalStorage";

import {
  chartAppearanceForMode,
  DEFAULT_MODE,
  DEFAULT_THEME_ID,
  getTheme,
  themeRootStyle,
  THEMES,
  type DashboardTheme,
  type ThemeMode,
} from "@/components/dashboard/lib/themes";

type ThemeContextValue = {
  theme: DashboardTheme;
  themeId: string;
  setThemeId: (id: string) => void;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  /** Chart series color key for the active theme. */
  accentChart: string;
  /** Chart container appearance for the active mode. */
  chartAppearance: ReturnType<typeof chartAppearanceForMode>;
  themes: DashboardTheme[];
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useDashboardTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useDashboardTheme must be used inside <ThemeProvider>");
  }
  return ctx;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeId] = useLocalStorage<string>(
    "zentauri-dashboard:theme",
    DEFAULT_THEME_ID,
  );
  const sitePalette = useSitePalette()?.palette;
  const [mode, setMode] = useLocalStorage<ThemeMode | "site">(
    "zentauri-dashboard:mode",
    "site",
  );

  // Avoid a hydration mismatch: the server renders the defaults, so the first
  // client render must too. After mount we switch to the persisted values.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  const activeThemeId = hydrated ? themeId : DEFAULT_THEME_ID;
  // Guard against invalid persisted values (e.g. manual localStorage edits).
  const theme = getTheme(activeThemeId);
  const paletteMode =
    theme.id === "site" && sitePalette === "tahini" ? "light" : DEFAULT_MODE;
  const activeMode: ThemeMode =
    hydrated && (mode === "light" || mode === "dark") ? mode : paletteMode;
  const accentChart =
    theme.id === "site" && sitePalette === "tahini"
      ? "amber"
      : theme.accentChart;

  // Ref keeps toggleMode's closure fresh without adding activeMode to its deps,
  // so rapid repeated calls before a rerender always read the latest value.
  const activeModeRef = useRef<ThemeMode>(activeMode);
  activeModeRef.current = activeMode;

  const toggleMode = useCallback(
    () => setMode(activeModeRef.current === "dark" ? "light" : "dark"),
    [setMode],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      themeId: activeThemeId,
      setThemeId,
      mode: activeMode,
      setMode,
      toggleMode,
      accentChart,
      chartAppearance: chartAppearanceForMode(activeMode),
      themes: THEMES,
    }),
    [
      theme,
      activeThemeId,
      activeMode,
      setThemeId,
      setMode,
      toggleMode,
      accentChart,
    ],
  );

  return (
    <ThemeContext.Provider value={value}>
      <body
        data-theme={activeMode}
        style={themeRootStyle(theme, activeMode)}
        className="flex min-h-dvh w-full flex-col transition-colors duration-300 motion-reduce:transition-none"
      >
        {children}
      </body>
    </ThemeContext.Provider>
  );
}
