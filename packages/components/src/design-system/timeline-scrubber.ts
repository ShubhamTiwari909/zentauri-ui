import { zuiAccentAppearances } from "./accent-appearances";

export const zuiTimelineScrubberBase = "relative grid gap-2";
export const zuiTimelineScrubberTrack =
  "w-full touch-none cursor-pointer accent-[var(--zui-timeline-scrubber-accent,var(--_zui-appearance-accent,#4f46e5))] dark:accent-[var(--zui-timeline-scrubber-accent-dark,var(--_zui-appearance-accent,#a5b4fc))]";
export const zuiTimelineScrubberPreview =
  "pointer-events-none absolute -translate-x-(--scrubber-preview-position) rtl:translate-x-(--scrubber-preview-position) bottom-full z-10 mb-2 w-max max-w-full rounded-lg bg-[var(--zui-timeline-scrubber-preview,#18181b)] px-2 py-1 text-sm text-[color:var(--zui-timeline-scrubber-fg,#fff)] motion-safe:transition-opacity dark:bg-[var(--zui-timeline-scrubber-preview-dark,#fafafa)] dark:text-[color:var(--zui-timeline-scrubber-fg-dark,#18181b)]";

export const zuiTimelineScrubberAppearances = {
  default: "[--_zui-appearance-accent:initial]",
  ...zuiAccentAppearances,
} as const;
