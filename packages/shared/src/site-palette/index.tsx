"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_SITE_PALETTE,
  isSitePalette,
  SITE_PALETTE_QUERY,
  SITE_PALETTE_STORAGE_KEY,
  sitePalettes,
  type SitePalette,
} from "./palettes";

export { sitePalettes, type SitePalette };

const SitePaletteContext = createContext<{
  palette: SitePalette;
  selectPalette: (palette: SitePalette) => void;
} | null>(null);

export function useSitePalette() {
  return useContext(SitePaletteContext);
}

export function SitePaletteProvider({ children }: { children: ReactNode }) {
  const [palette, setPalette] = useState<SitePalette>(DEFAULT_SITE_PALETTE);

  const applyPalette = useCallback((next: SitePalette) => {
    document.documentElement.dataset.sitePalette = next;
    setPalette(next);
  }, []);

  const selectPalette = useCallback(
    (next: SitePalette) => {
      applyPalette(next);
      try {
        window.localStorage.setItem(SITE_PALETTE_STORAGE_KEY, next);
      } catch {
        // The palette still applies for the current visit when storage is blocked.
      }
    },
    [applyPalette],
  );

  useEffect(() => {
    const url = new URL(window.location.href);
    const incoming = url.searchParams.get(SITE_PALETTE_QUERY);
    const initial = document.documentElement.dataset.sitePalette;

    if (isSitePalette(incoming)) {
      selectPalette(incoming);
      url.searchParams.delete(SITE_PALETTE_QUERY);
      window.history.replaceState(window.history.state, "", url);
    } else if (isSitePalette(initial)) {
      applyPalette(initial);
    }

    const syncPalette = (event: StorageEvent) => {
      if (event.key === SITE_PALETTE_STORAGE_KEY || event.key === null) {
        applyPalette(
          isSitePalette(event.newValue) ? event.newValue : DEFAULT_SITE_PALETTE,
        );
      }
    };

    window.addEventListener("storage", syncPalette);
    return () => window.removeEventListener("storage", syncPalette);
  }, [applyPalette, selectPalette]);

  return (
    <SitePaletteContext.Provider value={{ palette, selectPalette }}>
      {children}
    </SitePaletteContext.Provider>
  );
}

export function SitePaletteSelect({ className }: { className?: string }) {
  const state = useSitePalette();
  if (!state) return null;

  return (
    <span
      className={
        className
          ? `zentauri-palette-control ${className}`
          : "zentauri-palette-control"
      }
    >
      <select
        aria-label="Site palette"
        className="zentauri-palette-select"
        value={state.palette}
        onChange={(event) => {
          if (isSitePalette(event.target.value))
            state.selectPalette(event.target.value);
        }}
      >
        <option value="anthracite">{sitePalettes.anthracite.label}</option>
        <option value="tahini">{sitePalettes.tahini.label}</option>
      </select>
    </span>
  );
}
