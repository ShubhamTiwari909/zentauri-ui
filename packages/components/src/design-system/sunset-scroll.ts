export const zuiSunsetScrollBase =
  "relative isolate grid min-h-48 place-items-center overflow-hidden [background:var(--zui-sunset-scroll-bg,linear-gradient(#697b93,#f2a983_68%,#f6ca8d))] dark:[background:var(--zui-sunset-scroll-bg-dark,linear-gradient(#697b93,#f2a983_68%,#f6ca8d))] [color:var(--zui-sunset-scroll-fg,#fff5e4)] dark:[color:var(--zui-sunset-scroll-fg-dark,#fff5e4)]";

export const zuiSunsetScrollNight =
  "pointer-events-none absolute inset-0 [opacity:var(--motion-progress)] [background:var(--zui-sunset-scroll-night,radial-gradient(ellipse_at_70%_12%,#324574,#131b39_55%,#1c3153))] dark:[background:var(--zui-sunset-scroll-night-dark,radial-gradient(ellipse_at_70%_12%,#324574,#131b39_55%,#1c3153))]";

export const zuiSunsetScrollSun =
  "pointer-events-none absolute top-[18%] left-[20%] aspect-square w-[12%] rounded-full [opacity:calc(1-var(--motion-progress))] [transform:translateY(calc(var(--motion-progress)*235%))] motion-reduce:[transform:none] [background:var(--zui-sunset-scroll-sun,#ffdd99)] dark:[background:var(--zui-sunset-scroll-sun-dark,#ffdd99)] [box-shadow:var(--zui-sunset-scroll-sun-glow,0_0_2.1rem_#ffa45b)] dark:[box-shadow:var(--zui-sunset-scroll-sun-glow-dark,0_0_2.1rem_#ffa45b)]";

export const zuiSunsetScrollMoon =
  "pointer-events-none absolute top-[18%] left-[72%] aspect-square w-[12%] rounded-full [opacity:var(--motion-progress)] [transform:translateY(calc((1-var(--motion-progress))*-90%))] motion-reduce:[transform:none] [background:var(--zui-sunset-scroll-moon,#f3efe0)] dark:[background:var(--zui-sunset-scroll-moon-dark,#f3efe0)] [box-shadow:var(--zui-sunset-scroll-moon-glow,inset_-.6rem_.12rem_#abb1c6,0_0_1.5rem_#becfff80)] dark:[box-shadow:var(--zui-sunset-scroll-moon-glow-dark,inset_-.6rem_.12rem_#abb1c6,0_0_1.5rem_#becfff80)]";

export const zuiSunsetScrollHorizon =
  "pointer-events-none absolute inset-[56%_0_0] [clip-path:polygon(0%_28%,13%_38%,23%_14%,37%_38%,52%_57%,68%_46%,81%_11%,100%_42%,100%_100%,0_100%)] [background:var(--zui-sunset-scroll-horizon,#263e47)] dark:[background:var(--zui-sunset-scroll-horizon-dark,#263e47)]";

export const zuiSunsetScrollContent = "relative";
