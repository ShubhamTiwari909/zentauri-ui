export const zuiReleaseBeaconBase =
  "flex min-w-0 flex-col rounded-2xl border border-solid border-[color:var(--zui-release-beacon-border,#d4dce3)] bg-[color:var(--zui-release-beacon-bg,#f7f9fb)] text-[color:var(--zui-release-beacon-fg,#16232e)] dark:border-[color:var(--zui-release-beacon-border-dark,#303e50)] dark:bg-[color:var(--zui-release-beacon-bg-dark,#111b27)] dark:text-[color:var(--zui-release-beacon-fg-dark,#f2f6fa)]";

export const zuiReleaseBeaconAppearances = {
  emerald:
    "[--_zui-release-beacon-accent:var(--zui-release-beacon-emerald-accent,#196343)] dark:[--_zui-release-beacon-accent:var(--zui-release-beacon-emerald-accent-dark,#7df2bc)] [--_zui-release-beacon-tint:var(--zui-release-beacon-emerald-tint,#e1f6e9)] dark:[--_zui-release-beacon-tint:var(--zui-release-beacon-emerald-tint-dark,#103329)] [--_zui-release-beacon-outline:var(--zui-release-beacon-emerald-outline,#a9d9bd)] dark:[--_zui-release-beacon-outline:var(--zui-release-beacon-emerald-outline-dark,#29624d)] [--_zui-release-beacon-fill:var(--zui-release-beacon-emerald-fill,#208357)] dark:[--_zui-release-beacon-fill:var(--zui-release-beacon-emerald-fill-dark,#47d99a)]",
  blue: "[--_zui-release-beacon-accent:var(--zui-release-beacon-blue-accent,#174f9b)] dark:[--_zui-release-beacon-accent:var(--zui-release-beacon-blue-accent-dark,#9dccff)] [--_zui-release-beacon-tint:var(--zui-release-beacon-blue-tint,#e7f1ff)] dark:[--_zui-release-beacon-tint:var(--zui-release-beacon-blue-tint-dark,#142c47)] [--_zui-release-beacon-outline:var(--zui-release-beacon-blue-outline,#a9c9ef)] dark:[--_zui-release-beacon-outline:var(--zui-release-beacon-blue-outline-dark,#2b527c)] [--_zui-release-beacon-fill:var(--zui-release-beacon-blue-fill,#2563b8)] dark:[--_zui-release-beacon-fill:var(--zui-release-beacon-blue-fill-dark,#65a9fd)]",
  violet:
    "[--_zui-release-beacon-accent:var(--zui-release-beacon-violet-accent,#5f35a5)] dark:[--_zui-release-beacon-accent:var(--zui-release-beacon-violet-accent-dark,#d8baff)] [--_zui-release-beacon-tint:var(--zui-release-beacon-violet-tint,#f0e9ff)] dark:[--_zui-release-beacon-tint:var(--zui-release-beacon-violet-tint-dark,#2b2241)] [--_zui-release-beacon-outline:var(--zui-release-beacon-violet-outline,#cbb8ec)] dark:[--_zui-release-beacon-outline:var(--zui-release-beacon-violet-outline-dark,#574174)] [--_zui-release-beacon-fill:var(--zui-release-beacon-violet-fill,#7751b9)] dark:[--_zui-release-beacon-fill:var(--zui-release-beacon-violet-fill-dark,#b593f5)]",
  slate:
    "[--_zui-release-beacon-accent:var(--zui-release-beacon-slate-accent,#394956)] dark:[--_zui-release-beacon-accent:var(--zui-release-beacon-slate-accent-dark,#c6d4e1)] [--_zui-release-beacon-tint:var(--zui-release-beacon-slate-tint,#eaf0f4)] dark:[--_zui-release-beacon-tint:var(--zui-release-beacon-slate-tint-dark,#25313f)] [--_zui-release-beacon-outline:var(--zui-release-beacon-slate-outline,#c3d0da)] dark:[--_zui-release-beacon-outline:var(--zui-release-beacon-slate-outline-dark,#45586d)] [--_zui-release-beacon-fill:var(--zui-release-beacon-slate-fill,#516979)] dark:[--_zui-release-beacon-fill:var(--zui-release-beacon-slate-fill-dark,#9cb2c7)]",
} as const;

export const zuiReleaseBeaconSizes = {
  sm: "gap-3 p-3",
  md: "gap-4 p-4",
} as const;

export const zuiReleaseBeaconMedallion =
  "grid size-10 shrink-0 place-items-center rounded-full border border-solid border-[color:var(--_zui-release-beacon-outline)] bg-[color:var(--_zui-release-beacon-tint)] text-[color:var(--_zui-release-beacon-accent)]";

export const zuiReleaseBeaconStatus =
  "text-xs font-semibold text-[color:var(--_zui-release-beacon-accent)]";

export const zuiReleaseBeaconMeta =
  "text-sm tabular-nums text-[color:var(--zui-release-beacon-meta-fg,#435364)] dark:text-[color:var(--zui-release-beacon-meta-fg-dark,#a4b2c4)]";

export const zuiReleaseBeaconPill =
  "inline-flex max-w-full items-center gap-1.5 rounded-full border border-solid border-[color:var(--_zui-release-beacon-outline)] bg-[color:var(--_zui-release-beacon-tint)] px-2.5 py-0.5 text-xs font-semibold text-[color:var(--_zui-release-beacon-accent)]";

export const zuiReleaseBeaconRail =
  "h-1 overflow-hidden rounded-full bg-[color:var(--zui-release-beacon-rail-bg,#dbe4ec)] dark:bg-[color:var(--zui-release-beacon-rail-bg-dark,#263748)]";

export const zuiReleaseBeaconFill =
  "block size-full origin-left rounded-full bg-[color:var(--_zui-release-beacon-fill)] rtl:origin-right";
