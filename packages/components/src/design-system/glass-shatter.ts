export const zuiGlassShatterBase =
  "relative isolate grid min-h-48 place-items-center overflow-hidden gap-3 [background:var(--zui-glass-shatter-bg,radial-gradient(ellipse_at_center,#34434a,#171c21_70%))] dark:[background:var(--zui-glass-shatter-bg-dark,radial-gradient(ellipse_at_center,#34434a,#171c21_70%))] [color:var(--zui-glass-shatter-fg,#fff5e4)] dark:[color:var(--zui-glass-shatter-fg-dark,#fff5e4)]";

export const zuiGlassShatterSurface =
  "relative grid min-h-28 w-3/5 place-items-center rounded-sm";

export const zuiGlassShatterSkin =
  "[background:var(--zui-glass-shatter-surface,linear-gradient(135deg,#94a3b8,#334155))] dark:[background:var(--zui-glass-shatter-surface-dark,linear-gradient(135deg,#94a3b8,#334155))]";

export const zuiGlassShatterFragment =
  "pointer-events-none absolute inset-0 grid place-items-center rounded-[inherit] [transition:transform_650ms_cubic-bezier(.15,.7,.25,1)] motion-reduce:transition-none";

export const zuiGlassShatterControl =
  "z-10 rounded-md border border-current bg-transparent px-3 py-1.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 mb-3";
