import { behaviorMachine, type Behavior, type Input } from "@motion-studio/core";

/** This adapter is emitted into offline deliveries. Keep it closed over parameters only. */
export function attachControl(
  host: HTMLElement,
  config: Behavior,
  create: typeof behaviorMachine,
  validateOnly = false,
) {
  const visual = host.querySelector(":scope > [data-ms-visual]");
  if (
    !(host instanceof HTMLButtonElement) ||
    !host.isConnected ||
    !(visual instanceof HTMLElement) ||
    host.children.length !== 1 ||
    visual.hasAttribute("data-ms-owned")
  )
    throw Error("Use a connected native button with one dedicated data-ms-visual child.");
  const css = getComputedStyle(visual);
  if (
    ["inline", "contents", "none"].includes(css.display) ||
    css.scale !== "none" ||
    css.rotate !== "none" ||
    css.transform !== "none" ||
    css.translate !== "none" ||
    visual
      .getAnimations()
      .some((a) =>
        (a.effect as KeyframeEffect)
          ?.getKeyframes?.()
          .some((f) => "transform" in f || "translate" in f || "scale" in f || "rotate" in f),
      )
  )
    throw Error("The visual needs a free transform and translate.");
  if (validateOnly) return () => {};
  const machine = create(config);
  let state = machine.initial;
  const tilt = Math.min(12, Math.max(0, Number(host.dataset.msTilt) || 0));
  const originalRotate = visual.style.rotate;
  let ownedRotate = originalRotate;
  const original = visual.style.translate;
  let owned = original;
  const stop = new AbortController(),
    options = { signal: stop.signal };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)"),
    coarse = matchMedia("(pointer: coarse)");
  let animation: Animation | undefined, frame: number | undefined;
  let x = 0,
    y = 0,
    goalX = 0,
    goalY = 0,
    returnAt = 0,
    startX = 0,
    startY = 0;
  let ignoreMouseUntil = 0;
  const disabled = () => reduced.matches || coarse.matches;
  function write(now: number) {
    frame = undefined;
    if (returnAt) {
      const p = config.returnMs ? Math.min(1, Math.max(0, (now - returnAt) / config.returnMs)) : 1;
      goalX = startX * (1 - p) ** 3;
      goalY = startY * (1 - p) ** 3;
      if (p < 1) schedule();
      else returnAt = 0;
    }
    x = goalX;
    y = goalY;
    const style = (visual as HTMLElement).style;
    if (style.translate !== owned) return;
    style.translate = x || y ? x + "px " + y + "px" : original;
    owned = style.translate;
    if (tilt && config.maxTravelPx && style.rotate === ownedRotate) {
      const magnitude = Math.hypot(x, y);
      style.rotate = magnitude
        ? [-y, x, 0].join(" ") + " " + Math.min(1, magnitude / config.maxTravelPx) * tilt + "deg"
        : originalRotate;
      ownedRotate = style.rotate;
    }
  }
  function schedule() {
    if (frame === undefined) frame = requestAnimationFrame(write);
  }
  function reset(immediate = false) {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    goalX = goalY = 0;
    returnAt = 0;
    if (immediate || disabled() || !config.returnMs) {
      write(0);
      return;
    }
    if (x || y) {
      startX = x;
      startY = y;
      returnAt = performance.now();
      schedule();
    }
  }
  const transform = (p: { scale: number; lift: number }) =>
    "translateY(" + p.lift + "px) scale(" + p.scale + ")";
  function send(event: Input) {
    const before = state;
    state = machine.reduce(state, event);
    if (before.name !== state.name || event.type === "reset") {
      // Sample the rendered animation clock, which can lag wall time by a frame.
      if (animation && event.type !== "reset") {
        const elapsed = Number(animation.currentTime ?? 0);
        state.from = machine.pose(before, before.start + elapsed);
      }
      animation?.cancel();
      animation = undefined;
      if (!reduced.matches && event.type !== "reset") {
        animation = visual!.animate(
          [{ transform: transform(state.from) }, { transform: transform(state.to) }],
          { duration: config.durationMs, fill: "forwards", easing: "linear" },
        );
      }
      host.dispatchEvent(
        new CustomEvent("ms-state", {
          detail: { state: state.name, from: state.from, to: state.to },
        }),
      );
    }
    if (state.swipe)
      host.dispatchEvent(
        new CustomEvent("ms-swipe", {
          bubbles: true,
          detail: {
            axis: machine.axis,
            direction: state.swipe,
            velocity: event.type === "arrow" ? 0 : state.velocity,
          },
        }),
      );
  }
  function release() {
    const id = state.pointer;
    if (id !== null && host.hasPointerCapture(id)) host.releasePointerCapture(id);
  }
  function cancel() {
    release();
    send({ type: "reset", at: performance.now() });
    reset(true);
  }
  function allowed(e: PointerEvent) {
    if (e.pointerType === "touch") ignoreMouseUntil = performance.now() + 700;
    return (
      e.isPrimary !== false && !(e.pointerType === "mouse" && performance.now() < ignoreMouseUntil)
    );
  }
  function event(e: PointerEvent, type: "down" | "move" | "up" | "cancel") {
    send({ type, at: performance.now(), id: e.pointerId, x: e.clientX, y: e.clientY });
  }
  host.addEventListener(
    "pointerenter",
    (e) => {
      if (allowed(e) && e.pointerType !== "touch") send({ type: "enter", at: performance.now() });
    },
    options,
  );
  host.addEventListener(
    "pointerleave",
    (e) => {
      if (!allowed(e)) return;
      send({ type: "leave", at: performance.now() });
      if (!machine.axis || state.pointer === null) reset();
    },
    options,
  );
  host.addEventListener("focusin", () => send({ type: "focus", at: performance.now() }), options);
  host.addEventListener(
    "focusout",
    (e) => {
      if (e.relatedTarget instanceof Node && host.contains(e.relatedTarget)) return;
      release();
      send({ type: "blur", at: performance.now() });
      reset(true);
    },
    options,
  );
  host.addEventListener(
    "pointerdown",
    (e) => {
      if (!allowed(e) || state.pointer !== null || e.button !== 0) return;
      if (e.pointerType === "touch") reset(true);
      event(e, "down");
      if (machine.axis && e.pointerType !== "touch" && host.isConnected) {
        try {
          host.setPointerCapture(e.pointerId);
        } catch {
          /* Window listeners also handle uncaptured releases. */
        }
      }
    },
    options,
  );
  host.addEventListener(
    "pointermove",
    (e) => {
      if (!allowed(e) || (state.pointer !== null && state.pointer !== e.pointerId)) return;
      if (machine.axis && state.pointer === e.pointerId) event(e, "move");
      if (disabled() || e.pointerType === "touch") return;
      if (config.preset === "magnetic") {
        const rect = host.getBoundingClientRect();
        goalX =
          machine.normalize(e.clientX - rect.left - rect.width / 2, rect.width / 2) *
          config.maxTravelPx;
        goalY =
          machine.normalize(e.clientY - rect.top - rect.height / 2, rect.height / 2) *
          config.maxTravelPx;
      } else if (machine.axis && state.pointer === e.pointerId) {
        goalX = machine.axis === "x" ? state.drag : 0;
        goalY = machine.axis === "y" ? state.drag : 0;
      } else return;
      returnAt = 0;
      schedule();
    },
    options,
  );
  function finish(e: PointerEvent) {
    if (state.pointer !== e.pointerId) return;
    const up = e.type === "pointerup";
    event(e, up ? "up" : "cancel");
    if (host.hasPointerCapture(e.pointerId)) host.releasePointerCapture(e.pointerId);
    if (machine.axis || !up) reset(!up);
  }
  window.addEventListener("pointerup", finish, { ...options, capture: true });
  window.addEventListener("pointercancel", finish, { ...options, capture: true });
  host.addEventListener("lostpointercapture", finish, options);
  host.addEventListener(
    "keydown",
    (e) => {
      if (e.repeat) {
        if (e.key === "Enter" || e.key === " ") e.preventDefault();
        return;
      }
      if (e.key === "Enter" || e.key === " ")
        send({ type: "press", key: e.key, at: performance.now() });
      if (machine.axis) {
        const [minus, plus] =
          machine.axis === "x" ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
        if (e.key === minus || e.key === plus) {
          e.preventDefault();
          send({ type: "arrow", direction: e.key === minus ? -1 : 1, at: performance.now() });
        }
      }
    },
    options,
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        e.key === "Escape" &&
        (state.pointer !== null || state.key || x || y || frame !== undefined)
      ) {
        e.preventDefault();
        release();
        send({ type: "escape", at: performance.now() });
        reset(true);
      }
    },
    { ...options, capture: true },
  );
  host.addEventListener(
    "keyup",
    (e) => {
      if (e.key === "Enter" || e.key === " ")
        send({ type: "release", key: e.key, at: performance.now() });
    },
    options,
  );
  window.addEventListener("blur", cancel, options);
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) cancel();
    },
    options,
  );
  window.addEventListener("resize", () => reset(true), options);
  function preference() {
    cancel();
    if (host.matches(":focus")) send({ type: "focus", at: performance.now() });
  }
  reduced.addEventListener("change", preference, options);
  coarse.addEventListener("change", preference, options);
  visual.setAttribute("data-ms-owned", "");
  if (host.matches(":focus")) send({ type: "focus", at: performance.now() });
  return () => {
    if (stop.signal.aborted) return;
    stop.abort();
    release();
    animation?.cancel();
    reset(true);
    visual.removeAttribute("data-ms-owned");
  };
}

export function mountBehavior(host: HTMLElement, config: Behavior) {
  return attachControl(host, config, behaviorMachine);
}
