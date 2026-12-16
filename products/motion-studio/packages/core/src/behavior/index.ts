import { z } from "zod";

export const presets = ["magnetic", "hoverLift", "press", "dragX", "dragY"] as const;
export const BehaviorSchema = z.strictObject({
  version: z.literal(1),
  preset: z.enum(presets),
  durationMs: z.number().int().min(0).max(2000).default(150),
  engagedScale: z.number().min(0.8).max(1.2).default(1.04),
  pressedScale: z.number().min(0.8).max(1.2).default(0.96),
  radiusPx: z.number().min(1).max(1000).default(120),
  maxTravelPx: z.number().min(0).max(12).default(12),
  returnMs: z.number().int().min(0).max(2000).default(450),
  thresholdPx: z.number().min(4).max(500).default(48),
});
export type Behavior = z.infer<typeof BehaviorSchema>;
const id = z.number().int().nonnegative();
const coordinate = z.number().min(-100000).max(100000);
const time = z.number().min(0).max(3600000);
export const InputSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.enum(["enter", "leave", "focus", "blur", "escape", "reset"]),
    at: time,
  }),
  z.strictObject({
    type: z.enum(["down", "move", "up", "cancel"]),
    at: time,
    id,
    x: coordinate,
    y: coordinate,
  }),
  z.strictObject({ type: z.enum(["press", "release"]), at: time, key: z.enum(["Enter", " "]) }),
  z.strictObject({
    type: z.literal("arrow"),
    at: time,
    direction: z.union([z.literal(-1), z.literal(1)]),
  }),
]);
export type Input = z.infer<typeof InputSchema>;
type Pose = { scale: number; lift: number };
type State = {
  hover: boolean;
  focus: boolean;
  key: string | null;
  pointer: number | null;
  start: number;
  from: Pose;
  to: Pose;
  name: "idle" | "engaged" | "pressed";
  origin: number;
  last: number;
  lastAt: number;
  velocity: number;
  drag: number;
  swipe: number;
};

/** Closure-free so standalone exports can use the same transition and interpolation code. */
export function behaviorMachine(config: Behavior) {
  const rest = { scale: 1, lift: 0 };
  const initial: State = {
    hover: false,
    focus: false,
    key: null,
    pointer: null,
    start: 0,
    from: rest,
    to: rest,
    name: "idle",
    origin: 0,
    last: 0,
    lastAt: 0,
    velocity: 0,
    drag: 0,
    swipe: 0,
  };
  const axis = config.preset === "dragX" ? "x" : config.preset === "dragY" ? "y" : null;
  function pose(s: State, at: number) {
    const p = config.durationMs ? Math.min(1, Math.max(0, (at - s.start) / config.durationMs)) : 1;
    return {
      scale: s.from.scale + (s.to.scale - s.from.scale) * p,
      lift: s.from.lift + (s.to.lift - s.from.lift) * p,
    };
  }
  function reduce(previous: State, event: Input): State {
    const s = { ...previous, swipe: 0 };
    const at = event.at;
    switch (event.type) {
      case "reset":
        return initial;
      case "focus":
        s.focus = true;
        break;
      case "blur":
        s.focus = false;
        s.key = null;
        s.pointer = null;
        s.drag = 0;
        break;
      case "enter":
        s.hover = true;
        break;
      case "leave":
        s.hover = false;
        break;
      case "escape":
        s.pointer = null;
        s.key = null;
        s.drag = 0;
        break;
      case "press":
        if (!s.key) s.key = event.key;
        break;
      case "release":
        if (event.key === s.key) s.key = null;
        break;
      case "arrow":
        if (axis && s.pointer === null) s.swipe = event.direction;
        break;
      case "down":
        if (s.pointer === null) {
          s.pointer = event.id;
          s.origin = s.last = axis ? event[axis] : 0;
          s.lastAt = at;
          s.velocity = 0;
          s.drag = 0;
        }
        break;
      case "move":
      case "up":
      case "cancel":
        if (s.pointer !== event.id) break;
        if (axis && event.type !== "cancel") {
          const pos = event[axis],
            delta = pos - s.origin;
          if (at > s.lastAt && (pos !== s.last || at - s.lastAt > 80))
            s.velocity = (pos - s.last) / (at - s.lastAt);
          s.lastAt = at;
          s.last = pos;
          s.drag = Math.max(-config.maxTravelPx, Math.min(config.maxTravelPx, delta));
          if (event.type === "up" && Math.abs(delta) >= config.thresholdPx)
            s.swipe = Math.sign(delta);
        }
        if (event.type !== "move") {
          s.pointer = null;
          s.drag = 0;
        }
        break;
    }
    const name =
      s.key !== null || s.pointer !== null ? "pressed" : s.hover || s.focus ? "engaged" : "idle";
    if (name !== previous.name) {
      s.from = pose(previous, at);
      s.start = at;
      s.name = name;
      s.to = {
        scale:
          name === "pressed" ? config.pressedScale : name === "engaged" ? config.engagedScale : 1,
        lift: name === "engaged" && config.preset === "hoverLift" ? -6 : 0,
      };
    }
    return s;
  }
  function normalize(offset: number, half: number) {
    return Math.max(-1, Math.min(1, offset / Math.max(1, Math.min(config.radiusPx, half))));
  }
  return { initial, pose, reduce, normalize, axis };
}
export const replaySchema = z.strictObject({
  behavior: BehaviorSchema,
  events: z.array(InputSchema).max(128),
});
export function replayBehavior(input: z.input<typeof replaySchema>) {
  const { behavior, events } = replaySchema.parse(input);
  const machine = behaviorMachine(behavior);
  let s = machine.initial,
    last = 0;
  return events.map((event) => {
    if (event.at < last) throw Error("Replay timestamps must be ordered");
    last = event.at;
    s = machine.reduce(s, event);
    return {
      at: event.at,
      state: s.name,
      pose: machine.pose(s, event.at),
      destination: s.to,
      drag: s.drag,
      swipe: s.swipe,
      velocity: s.velocity,
    };
  });
}
