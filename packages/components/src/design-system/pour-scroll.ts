export const zuiPourScrollBase =
  "relative isolate grid min-h-48 place-items-center overflow-hidden [background:var(--zui-pour-scroll-bg,#e5c68d)] dark:[background:var(--zui-pour-scroll-bg-dark,#38271e)] [color:var(--zui-pour-scroll-fg,#2c1d12)] dark:[color:var(--zui-pour-scroll-fg-dark,#fff5e4)]";

export const zuiPourScrollVessel =
  "relative isolate grid min-h-32 w-1/2 place-items-center overflow-hidden rounded-t-sm rounded-b-[2.3rem] border-2 [background:var(--zui-pour-scroll-vessel,#f5deb0)] dark:[background:var(--zui-pour-scroll-vessel-dark,#422d21)] [border-color:var(--zui-pour-scroll-rim,#633e1f)] dark:[border-color:var(--zui-pour-scroll-rim-dark,#c19062)]";

export const zuiPourScrollFill =
  "pointer-events-none absolute inset-0 -z-10 border-t-[.36rem] [transform:translateY(calc((1-var(--motion-progress))*100%))] [background:var(--zui-pour-scroll-liquid,linear-gradient(#ae6028,#501e10_31%,#2d1009))] dark:[background:var(--zui-pour-scroll-liquid-dark,linear-gradient(#ae6028,#501e10_31%,#2d1009))] [border-color:var(--zui-pour-scroll-edge,#efad5a)] dark:[border-color:var(--zui-pour-scroll-edge-dark,#efad5a)]";
