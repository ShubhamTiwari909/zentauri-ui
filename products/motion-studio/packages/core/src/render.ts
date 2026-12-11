/**
 * How an element looks where the project doesn't say. The editor canvas and every exporter use
 * these, so the preview and the exported page start from the same defaults.
 */
export const RENDER_DEFAULTS = {
  fontFamily: "ui-sans-serif, system-ui, sans-serif",
  lineHeight: 1.1,
  /** Text keeps its line breaks and wraps at its frame's width (schema v3). */
  whiteSpace: "pre-wrap",
} as const;

/**
 * Font choices in v3 are system font stacks, so exports need no font files and render well on
 * every platform. Custom web fonts come later.
 */
export const FONT_STACKS = {
  system: { label: "System sans", css: "ui-sans-serif, system-ui, sans-serif" },
  humanist: {
    label: "Humanist",
    css: "Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif",
  },
  geometric: {
    label: "Geometric",
    css: "Avenir, Montserrat, Corbel, 'URW Gothic', source-sans-pro, sans-serif",
  },
  rounded: {
    label: "Rounded",
    css: "ui-rounded, 'Hiragino Maru Gothic ProN', Quicksand, Comfortaa, Manjari, 'Arial Rounded MT', sans-serif",
  },
  serif: {
    label: "Serif",
    css: "ui-serif, Charter, 'Bitstream Charter', 'Sitka Text', Cambria, serif",
  },
  mono: {
    label: "Monospace",
    css: "ui-monospace, 'Cascadia Code', 'Source Code Pro', Menlo, Consolas, 'DejaVu Sans Mono', monospace",
  },
} as const;

export type FontStackId = keyof typeof FONT_STACKS;
export const FONT_STACK_IDS = Object.keys(FONT_STACKS) as [FontStackId, ...FontStackId[]];
