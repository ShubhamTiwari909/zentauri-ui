export const zuiFlashlightModeBase =
  "relative isolate grid min-h-48 place-items-center overflow-hidden touch-pan-y focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current group [background:var(--zui-flashlight-mode-bg,#10110f)] dark:[background:var(--zui-flashlight-mode-bg-dark,#090a08)] [color:var(--zui-flashlight-mode-fg,#ffe9b5)] dark:[color:var(--zui-flashlight-mode-fg-dark,#ffe9b5)]";

export const zuiFlashlightModeScene =
  "absolute inset-0 grid place-content-center text-center [background:var(--zui-flashlight-mode-scene,radial-gradient(ellipse_at_center,#876136,#2e311f))] dark:[background:var(--zui-flashlight-mode-scene-dark,radial-gradient(ellipse_at_center,#876136,#2e311f))]";

export const zuiFlashlightModeShade =
  "pointer-events-none absolute inset-0 group-has-[.zui-flashlight-scene_:focus-visible]:opacity-0 [background:radial-gradient(circle_at_var(--motion-x,50%)_var(--motion-y,50%),transparent_var(--_flashlight-radius),var(--_flashlight-shade)_var(--_flashlight-falloff))] [--_flashlight-shade:var(--zui-flashlight-mode-shade,#10110f)] dark:[--_flashlight-shade:var(--zui-flashlight-mode-shade-dark,#090a08)] [--_flashlight-radius:var(--_flashlight-radius)] dark:[--_flashlight-radius:var(--zui-flashlight-mode-radius-dark,3rem)] [--_flashlight-falloff:var(--_flashlight-falloff)] dark:[--_flashlight-falloff:var(--zui-flashlight-mode-falloff-dark,10rem)]";
