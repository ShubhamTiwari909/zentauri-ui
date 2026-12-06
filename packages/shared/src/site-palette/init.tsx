import {
  DEFAULT_SITE_PALETTE,
  SITE_PALETTE_QUERY,
  SITE_PALETTE_STORAGE_KEY,
  sitePalettes,
} from "./palettes";

const bootstrap = `(() => {
  const allowed = ${JSON.stringify(Object.keys(sitePalettes))};
  const incoming = new URLSearchParams(location.search).get(${JSON.stringify(SITE_PALETTE_QUERY)});
  let saved;
  try { saved = localStorage.getItem(${JSON.stringify(SITE_PALETTE_STORAGE_KEY)}); } catch {}
  document.documentElement.dataset.sitePalette = allowed.includes(incoming)
    ? incoming
    : allowed.includes(saved) ? saved : ${JSON.stringify(DEFAULT_SITE_PALETTE)};
})();`;

export function SitePaletteInit() {
  return <script dangerouslySetInnerHTML={{ __html: bootstrap }} />;
}
