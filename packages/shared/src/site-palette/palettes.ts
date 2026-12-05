export const sitePalettes = {
  anthracite: {
    label: "Anthracite",
    colors: ["Anthracite Grey", "Oyster Suede", "Polar Cyan"],
  },
  tahini: {
    label: "Tahini",
    colors: ["Tahini Cream", "Thunder Navy", "Tangerine Blitz"],
  },
} as const;

export type SitePalette = keyof typeof sitePalettes;
export const DEFAULT_SITE_PALETTE: SitePalette = "anthracite";
export const SITE_PALETTE_STORAGE_KEY = "zentauri:site-palette";
export const SITE_PALETTE_QUERY = "palette";

export function isSitePalette(value: unknown): value is SitePalette {
  return typeof value === "string" && Object.hasOwn(sitePalettes, value);
}
