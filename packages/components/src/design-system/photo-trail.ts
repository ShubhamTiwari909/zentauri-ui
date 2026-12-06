export const zuiPhotoTrailBase =
  "relative isolate grid min-h-48 place-items-center overflow-hidden touch-pan-y cursor-crosshair gap-3 [background:var(--zui-photo-trail-bg,#ddd5c6)] dark:[background:var(--zui-photo-trail-bg-dark,#343332)] [color:var(--zui-photo-trail-fg,#25332e)] dark:[color:var(--zui-photo-trail-fg-dark,#fff5e4)]";

export const zuiPhotoTrailPhoto =
  "pointer-events-none absolute aspect-[.86] w-[clamp(4rem,15%,8rem)] border-[.26rem] object-cover [border-color:var(--zui-photo-trail-frame,#fff4df)] dark:[border-color:var(--zui-photo-trail-frame-dark,#eee1cc)] [box-shadow:var(--zui-photo-trail-shadow,0_.55rem_1.2rem_#1c292f6b)] dark:[box-shadow:var(--zui-photo-trail-shadow-dark,0_.55rem_1.2rem_#1c292f6b)]";

export const zuiPhotoTrailControl =
  "z-10 rounded-md border border-current bg-transparent px-3 py-1.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 mb-3";
