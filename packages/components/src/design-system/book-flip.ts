export const zuiBookFlipBase =
  "relative isolate grid min-h-48 place-items-center overflow-hidden gap-3 [background:var(--zui-book-flip-bg,#805542)] dark:[background:var(--zui-book-flip-bg-dark,#4a3028)] [color:var(--zui-book-flip-fg,#3d211a)] dark:[color:var(--zui-book-flip-fg-dark,#f7e6c4)]";

export const zuiBookFlipBook =
  "relative grid min-h-36 w-4/5 [perspective:780px] [box-shadow:var(--zui-book-flip-shadow,0_1rem_2.4rem_#331b1bc7)] dark:[box-shadow:var(--zui-book-flip-shadow-dark,0_1rem_2.4rem_#331b1bc7)]";

export const zuiBookFlipPage =
  "grid min-w-0 place-content-center text-center border [background:var(--zui-book-flip-paper,#f7e6c4)] dark:[background:var(--zui-book-flip-paper-dark,#594035)] [border-color:var(--zui-book-flip-edge,#aa7956)] dark:[border-color:var(--zui-book-flip-edge-dark,#a27c62)]";

export const zuiBookFlipControl =
  "z-10 rounded-md border border-current bg-transparent px-3 py-1.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 aria-disabled:opacity-50";
