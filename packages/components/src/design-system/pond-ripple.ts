export const zuiPondRippleBase =
  "relative isolate grid min-h-48 place-items-center overflow-hidden touch-pan-y cursor-crosshair gap-3 [background:var(--zui-pond-ripple-bg,radial-gradient(ellipse_at_65%_10%,#377d6e,#17483f_55%,#0d2f2d))] dark:[background:var(--zui-pond-ripple-bg-dark,radial-gradient(ellipse_at_65%_10%,#377d6e,#17483f_55%,#0d2f2d))] [color:var(--zui-pond-ripple-fg,#fff5e4)] dark:[color:var(--zui-pond-ripple-fg-dark,#fff5e4)]";

export const zuiPondRippleRipple =
  "pointer-events-none absolute size-[clamp(8rem,29vw,21rem)] rounded-full border-2 [transform:translate(-50%,-50%)_scale(.8)] opacity-65 [border-color:var(--zui-pond-ripple-ring,#e3ffda)] dark:[border-color:var(--zui-pond-ripple-ring-dark,#e3ffda)] [box-shadow:var(--zui-pond-ripple-glow,inset_0_0_.6rem_#a9f3e2aa,0_0_.35rem_#cefee3a5)] dark:[box-shadow:var(--zui-pond-ripple-glow-dark,inset_0_0_.6rem_#a9f3e2aa,0_0_.35rem_#cefee3a5)]";

export const zuiPondRippleControl =
  "z-10 rounded-md border border-current bg-transparent px-3 py-1.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 mb-3";
