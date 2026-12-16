// In-memory experiments only. No project fields, event suppression or export surface.
export type Intent =
  "enter" | "leave" | "focus" | "blur" | "press" | "release" | "cancel" | "escape" | "touch";
export const idle = { hover: false, focus: false, pressed: false, from: 0, to: 0, start: 0 };
export function pose(state: typeof idle, now: number) {
  return state.from + (state.to - state.from) * Math.max(0, Math.min(1, (now - state.start) / 150));
}
export function transition(previous: typeof idle, event: Intent, now: number) {
  const s = { ...previous };
  switch (event) {
    case "enter":
      s.hover = true;
      break;
    case "leave":
      s.hover = false;
      break;
    case "focus":
      s.focus = true;
      break;
    case "press":
      s.pressed = true;
      break;
    case "touch":
      s.hover = false;
      s.pressed = true;
      break;
    case "release":
      s.pressed = false;
      break;
    case "cancel":
      s.hover = false;
      s.pressed = false;
      break;
    case "escape":
      s.pressed = false;
      break;
    case "blur":
      s.focus = false;
      s.pressed = false;
      break;
  }
  const to = s.pressed ? 2 : s.hover || s.focus ? 1 : 0;
  return to === s.to ? s : { ...s, to, from: pose(previous, now), start: now };
}

export function pointerTravel(target: HTMLElement, wrapper: HTMLElement) {
  if (!target.contains(wrapper) || target === wrapper)
    throw Error("Travel requires a dedicated inner wrapper");
  const disabled = window.matchMedia("(pointer: coarse), (prefers-reduced-motion: reduce)");
  const original = wrapper.style.translate;
  let frame: number | undefined;
  let x = 0,
    y = 0;
  function reset() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    wrapper.style.translate = original;
  }
  function move(e: PointerEvent) {
    if (disabled.matches || e.pointerType === "touch") return reset();
    x = e.clientX;
    y = e.clientY;
    if (frame !== undefined) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      const r = target.getBoundingClientRect();
      const axis = (n: number, size: number) =>
        size ? 12 * Math.min(1, Math.max(-1, (2 * n) / size - 1)) : 0;
      wrapper.style.translate =
        axis(x - r.left, r.width) + "px " + axis(y - r.top, r.height) + "px";
    });
  }
  const events = ["pointerleave", "pointercancel", "focusout"];
  target.addEventListener("pointermove", move);
  for (const event of events) target.addEventListener(event, reset);
  window.addEventListener("blur", reset);
  window.addEventListener("resize", reset);
  disabled.addEventListener("change", reset);
  return () => {
    reset();
    target.removeEventListener("pointermove", move);
    for (const event of events) target.removeEventListener(event, reset);
    window.removeEventListener("blur", reset);
    window.removeEventListener("resize", reset);
    disabled.removeEventListener("change", reset);
  };
}
