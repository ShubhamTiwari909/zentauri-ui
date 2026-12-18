import { z } from "zod";
export declare const presets: readonly ["magnetic", "hoverLift", "press", "dragX", "dragY"];
export declare const BehaviorSchema: z.ZodObject<{
  version: z.ZodLiteral<1>;
  preset: z.ZodEnum<{
    magnetic: "magnetic";
    hoverLift: "hoverLift";
    press: "press";
    dragX: "dragX";
    dragY: "dragY";
  }>;
  durationMs: z.ZodDefault<z.ZodNumber>;
  engagedScale: z.ZodDefault<z.ZodNumber>;
  pressedScale: z.ZodDefault<z.ZodNumber>;
  radiusPx: z.ZodDefault<z.ZodNumber>;
  maxTravelPx: z.ZodDefault<z.ZodNumber>;
  returnMs: z.ZodDefault<z.ZodNumber>;
  thresholdPx: z.ZodDefault<z.ZodNumber>;
}, z.core.$strict>;
export type Behavior = z.infer<typeof BehaviorSchema>;
export declare const InputSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
  type: z.ZodEnum<{
    enter: "enter";
    leave: "leave";
    focus: "focus";
    blur: "blur";
    escape: "escape";
    reset: "reset";
  }>;
  at: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
  type: z.ZodEnum<{
    down: "down";
    move: "move";
    up: "up";
    cancel: "cancel";
  }>;
  at: z.ZodNumber;
  id: z.ZodNumber;
  x: z.ZodNumber;
  y: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
  type: z.ZodEnum<{
    press: "press";
    release: "release";
  }>;
  at: z.ZodNumber;
  key: z.ZodEnum<{
    Enter: "Enter";
    " ": " ";
  }>;
}, z.core.$strict>, z.ZodObject<{
  type: z.ZodLiteral<"arrow">;
  at: z.ZodNumber;
  direction: z.ZodUnion<readonly [z.ZodLiteral<-1>, z.ZodLiteral<1>]>;
}, z.core.$strict>], "type">;
export type Input = z.infer<typeof InputSchema>;
type Pose = {
  scale: number;
  lift: number;
};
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
export declare function behaviorMachine(config: Behavior): {
  initial: State;
  pose: (s: State, at: number) => {
    scale: number;
    lift: number;
  };
  reduce: (previous: State, event: Input) => State;
  normalize: (offset: number, half: number) => number;
  axis: string | null;
};
export declare const replaySchema: z.ZodObject<{
  behavior: z.ZodObject<{
    version: z.ZodLiteral<1>;
    preset: z.ZodEnum<{
      magnetic: "magnetic";
      hoverLift: "hoverLift";
      press: "press";
      dragX: "dragX";
      dragY: "dragY";
    }>;
    durationMs: z.ZodDefault<z.ZodNumber>;
    engagedScale: z.ZodDefault<z.ZodNumber>;
    pressedScale: z.ZodDefault<z.ZodNumber>;
    radiusPx: z.ZodDefault<z.ZodNumber>;
    maxTravelPx: z.ZodDefault<z.ZodNumber>;
    returnMs: z.ZodDefault<z.ZodNumber>;
    thresholdPx: z.ZodDefault<z.ZodNumber>;
  }, z.core.$strict>;
  events: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
    type: z.ZodEnum<{
      enter: "enter";
      leave: "leave";
      focus: "focus";
      blur: "blur";
      escape: "escape";
      reset: "reset";
    }>;
    at: z.ZodNumber;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodEnum<{
      down: "down";
      move: "move";
      up: "up";
      cancel: "cancel";
    }>;
    at: z.ZodNumber;
    id: z.ZodNumber;
    x: z.ZodNumber;
    y: z.ZodNumber;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodEnum<{
      press: "press";
      release: "release";
    }>;
    at: z.ZodNumber;
    key: z.ZodEnum<{
      Enter: "Enter";
      " ": " ";
    }>;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"arrow">;
    at: z.ZodNumber;
    direction: z.ZodUnion<readonly [z.ZodLiteral<-1>, z.ZodLiteral<1>]>;
  }, z.core.$strict>], "type">>;
}, z.core.$strict>;
export declare function replayBehavior(input: z.input<typeof replaySchema>): {
  at: number;
  state: "idle" | "engaged" | "pressed";
  pose: {
    scale: number;
    lift: number;
  };
  destination: Pose;
  drag: number;
  swipe: number;
  velocity: number;
}[];
/** Layers are clipped in their border box before ancestor transforms and canvas zoom. */
export declare function coverRadius(width: number, height: number, [x, y]?: readonly [number, number]): number;
export declare function circleAt(radius: number, center?: readonly [number, number]): string;
export declare const EFFECT_PROPERTIES: {
  readonly maskRadius: {
    readonly kind: "number";
    readonly unit: "px";
    readonly min: 0;
    readonly max: 100000;
    readonly default: 0;
  };
  readonly maskX: {
    readonly kind: "number";
    readonly unit: "%";
    readonly min: 0;
    readonly max: 100;
    readonly default: 50;
  };
  readonly maskY: {
    readonly kind: "number";
    readonly unit: "%";
    readonly min: 0;
    readonly max: 100;
    readonly default: 50;
  };
  readonly wipe: {
    readonly default: 0;
    readonly kind: "number";
    readonly unit: "%";
    readonly min: 0;
    readonly max: 100;
  };
  readonly borderRadius: {
    readonly kind: "number";
    readonly unit: "px";
    readonly min: 0;
    readonly max: 100000;
    readonly default: 0;
  };
  readonly strokeWidth: {
    readonly max: 200;
    readonly default: 4;
    readonly kind: "number";
    readonly unit: "px";
    readonly min: 0;
  };
  readonly contrast: {
    readonly max: 3;
    readonly default: 1;
    readonly kind: "number";
    readonly unit: "none";
    readonly min: 0;
  };
  readonly polygonMix: {
    readonly kind: "number";
    readonly unit: "none";
    readonly min: 0;
    readonly max: 1;
    readonly default: 0;
  };
  readonly gradientMix: {
    readonly kind: "number";
    readonly unit: "none";
    readonly min: 0;
    readonly max: 1;
    readonly default: 0;
  };
  readonly shadowMix: {
    readonly kind: "number";
    readonly unit: "none";
    readonly min: 0;
    readonly max: 1;
    readonly default: 0;
  };
};
export type EffectProperty = keyof typeof EFFECT_PROPERTIES;
export declare const EFFECT_VARS: {
  readonly maskRadius: "--ms-radius";
  readonly maskX: "--ms-center-x";
  readonly maskY: "--ms-center-y";
  readonly wipe: "--ms-wipe";
  readonly borderRadius: "--ms-corner";
  readonly strokeWidth: "--ms-stroke-width";
  readonly contrast: "--ms-contrast";
  readonly polygonMix: "--ms-polygon";
  readonly gradientMix: "--ms-gradient";
  readonly shadowMix: "--ms-shadow";
};
export declare const EFFECT_LABELS: {
  maskRadius: string;
  maskX: string;
  maskY: string;
  wipe: string;
  borderRadius: string;
  contrast: string;
  strokeWidth: string;
  polygonMix: string;
  gradientMix: string;
  shadowMix: string;
};
export declare function effectDescriptor(property: EffectProperty): {
  label: string;
  variable: "--ms-radius" | "--ms-center-x" | "--ms-center-y" | "--ms-wipe" | "--ms-corner" | "--ms-stroke-width" | "--ms-contrast" | "--ms-polygon" | "--ms-gradient" | "--ms-shadow";
  interpolation: "clamped";
  layout: boolean;
  owner: string;
  cost: string;
  reducedPose: string;
  kind: "number";
  unit: "none";
  min: 0;
  max: 1;
  default: 0;
  property: "maskRadius" | "maskX" | "maskY" | "wipe" | "borderRadius" | "strokeWidth" | "contrast" | "polygonMix" | "gradientMix" | "shadowMix";
} | {
  label: string;
  variable: "--ms-radius" | "--ms-center-x" | "--ms-center-y" | "--ms-wipe" | "--ms-corner" | "--ms-stroke-width" | "--ms-contrast" | "--ms-polygon" | "--ms-gradient" | "--ms-shadow";
  interpolation: "clamped";
  layout: boolean;
  owner: string;
  cost: string;
  reducedPose: string;
  kind: "number";
  unit: "%";
  min: 0;
  max: 100;
  default: 50;
  property: "maskRadius" | "maskX" | "maskY" | "wipe" | "borderRadius" | "strokeWidth" | "contrast" | "polygonMix" | "gradientMix" | "shadowMix";
} | {
  label: string;
  variable: "--ms-radius" | "--ms-center-x" | "--ms-center-y" | "--ms-wipe" | "--ms-corner" | "--ms-stroke-width" | "--ms-contrast" | "--ms-polygon" | "--ms-gradient" | "--ms-shadow";
  interpolation: "clamped";
  layout: boolean;
  owner: string;
  cost: string;
  reducedPose: string;
  kind: "number";
  unit: "px";
  min: 0;
  max: 100000;
  default: 0;
  property: "maskRadius" | "maskX" | "maskY" | "wipe" | "borderRadius" | "strokeWidth" | "contrast" | "polygonMix" | "gradientMix" | "shadowMix";
} | {
  label: string;
  variable: "--ms-radius" | "--ms-center-x" | "--ms-center-y" | "--ms-wipe" | "--ms-corner" | "--ms-stroke-width" | "--ms-contrast" | "--ms-polygon" | "--ms-gradient" | "--ms-shadow";
  interpolation: "clamped";
  layout: boolean;
  owner: string;
  cost: string;
  reducedPose: string;
  default: 0;
  kind: "number";
  unit: "%";
  min: 0;
  max: 100;
  property: "maskRadius" | "maskX" | "maskY" | "wipe" | "borderRadius" | "strokeWidth" | "contrast" | "polygonMix" | "gradientMix" | "shadowMix";
} | {
  label: string;
  variable: "--ms-radius" | "--ms-center-x" | "--ms-center-y" | "--ms-wipe" | "--ms-corner" | "--ms-stroke-width" | "--ms-contrast" | "--ms-polygon" | "--ms-gradient" | "--ms-shadow";
  interpolation: "clamped";
  layout: boolean;
  owner: string;
  cost: string;
  reducedPose: string;
  max: 200;
  default: 4;
  kind: "number";
  unit: "px";
  min: 0;
  property: "maskRadius" | "maskX" | "maskY" | "wipe" | "borderRadius" | "strokeWidth" | "contrast" | "polygonMix" | "gradientMix" | "shadowMix";
} | {
  label: string;
  variable: "--ms-radius" | "--ms-center-x" | "--ms-center-y" | "--ms-wipe" | "--ms-corner" | "--ms-stroke-width" | "--ms-contrast" | "--ms-polygon" | "--ms-gradient" | "--ms-shadow";
  interpolation: "clamped";
  layout: boolean;
  owner: string;
  cost: string;
  reducedPose: string;
  max: 3;
  default: 1;
  kind: "number";
  unit: "none";
  min: 0;
  property: "maskRadius" | "maskX" | "maskY" | "wipe" | "borderRadius" | "strokeWidth" | "contrast" | "polygonMix" | "gradientMix" | "shadowMix";
};
export declare const isEffect: (key: string) => key is EffectProperty;
export declare function clampEffect(key: EffectProperty, value: number): number;
export declare const EffectStyleSchema: z.ZodObject<{
  polygonMix: z.ZodOptional<z.ZodTuple<[z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>], null>>;
  gradientMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
    angle: z.ZodNumber;
    stops: z.ZodArray<z.ZodObject<{
      at: z.ZodNumber;
      color: z.ZodString;
    }, z.core.$strict>>;
  }, z.core.$strict>, z.ZodObject<{
    angle: z.ZodNumber;
    stops: z.ZodArray<z.ZodObject<{
      at: z.ZodNumber;
      color: z.ZodString;
    }, z.core.$strict>>;
  }, z.core.$strict>], null>>;
  shadowMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    blur: z.ZodNumber;
    spread: z.ZodNumber;
    color: z.ZodString;
  }, z.core.$strict>, z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    blur: z.ZodNumber;
    spread: z.ZodNumber;
    color: z.ZodString;
  }, z.core.$strict>], null>>;
  gradientText: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
type Data = z.infer<typeof EffectStyleSchema>;
export declare function supportsEffect(kind: string, key: EffectProperty, data?: Data): boolean;
export declare const clipOwner: (key: string) => "circle" | "wipe" | "polygonMix" | null;
export declare function effectNumber(key: EffectProperty): string;
export declare function effectCss(active: ReadonlySet<string>, data?: Data): [string, string][];
/** Current schema version. Bump only with a migration in migrate.ts. */
export declare const SCHEMA_VERSION = 11;
/** v0 accepts hex colours only: #rgb, #rrggbb or #rrggbbaa. Interpolated in sRGB. */
export declare const ColorSchema: z.ZodString;
/**
 * A damped spring (schema v4), in Motion's terms. The segment follows the spring's motion in
 * real time from its start key toward its end key, and lands on the end key when the segment
 * ends. A segment shorter than the spring's settle time cuts the last of the settle short.
 */
export declare const SpringSchema: z.ZodObject<{
  type: z.ZodLiteral<"spring">;
  stiffness: z.ZodNumber;
  damping: z.ZodNumber;
  mass: z.ZodNumber;
}, z.core.$strict>;
/**
 * Easing for the segment that STARTS at a keyframe (matches CSS keyframes and Motion's ease[]).
 * A preset name, cubic-bezier control points [x1, y1, x2, y2] with x in [0, 1], or a spring.
 */
export declare const EaseSchema: z.ZodUnion<readonly [z.ZodEnum<{
  easeIn: "easeIn";
  easeOut: "easeOut";
  easeInOut: "easeInOut";
  linear: "linear";
}>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
  type: z.ZodLiteral<"spring">;
  stiffness: z.ZodNumber;
  damping: z.ZodNumber;
  mass: z.ZodNumber;
}, z.core.$strict>]>;
export declare const KeyframeSchema: z.ZodObject<{
  t: z.ZodNumber;
  v: z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodString]>;
  ease: z.ZodOptional<z.ZodUnion<readonly [z.ZodEnum<{
    easeIn: "easeIn";
    easeOut: "easeOut";
    easeInOut: "easeInOut";
    linear: "linear";
  }>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
    type: z.ZodLiteral<"spring">;
    stiffness: z.ZodNumber;
    damping: z.ZodNumber;
    mass: z.ZodNumber;
  }, z.core.$strict>]>>;
}, z.core.$strict>;
/**
 * Stagger (schema v4): a track on a group animates each of the group's children instead of the
 * group, child i delayed by `each` × its distance from the origin child (Motion's definition).
 */
export declare const StaggerSchema: z.ZodObject<{
  each: z.ZodNumber;
  from: z.ZodEnum<{
    center: "center";
    first: "first";
    last: "last";
  }>;
  by: z.ZodOptional<z.ZodEnum<{
    letter: "letter";
    word: "word";
    line: "line";
  }>>;
}, z.core.$strict>;
export declare const TrackSchema: z.ZodObject<{
  id: z.ZodString;
  target: z.ZodString;
  property: z.ZodEnum<{
    blur: "blur";
    x: "x";
    y: "y";
    maskRadius: "maskRadius";
    maskX: "maskX";
    maskY: "maskY";
    wipe: "wipe";
    borderRadius: "borderRadius";
    strokeWidth: "strokeWidth";
    contrast: "contrast";
    polygonMix: "polygonMix";
    gradientMix: "gradientMix";
    shadowMix: "shadowMix";
    opacity: "opacity";
    scale: "scale";
    rotate: "rotate";
    backgroundColor: "backgroundColor";
    draw: "draw";
    shape: "shape";
    brightness: "brightness";
    saturate: "saturate";
    grayscale: "grayscale";
    along: "along";
  }>;
  keyframes: z.ZodArray<z.ZodObject<{
    t: z.ZodNumber;
    v: z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodString]>;
    ease: z.ZodOptional<z.ZodUnion<readonly [z.ZodEnum<{
      easeIn: "easeIn";
      easeOut: "easeOut";
      easeInOut: "easeInOut";
      linear: "linear";
    }>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
      type: z.ZodLiteral<"spring">;
      stiffness: z.ZodNumber;
      damping: z.ZodNumber;
      mass: z.ZodNumber;
    }, z.core.$strict>]>>;
  }, z.core.$strict>>;
  stagger: z.ZodOptional<z.ZodObject<{
    each: z.ZodNumber;
    from: z.ZodEnum<{
      center: "center";
      first: "first";
      last: "last";
    }>;
    by: z.ZodOptional<z.ZodEnum<{
      letter: "letter";
      word: "word";
      line: "line";
    }>>;
  }, z.core.$strict>>;
  path: z.ZodOptional<z.ZodObject<{
    target: z.ZodString;
    orient: z.ZodDefault<z.ZodBoolean>;
  }, z.core.$strict>>;
}, z.core.$strict>;
export declare const TriggerSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
  type: z.ZodLiteral<"load">;
}, z.core.$strict>, z.ZodObject<{
  type: z.ZodLiteral<"hover">;
  target: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
  type: z.ZodLiteral<"click">;
  target: z.ZodString;
  action: z.ZodDefault<z.ZodEnum<{
    toggle: "toggle";
    restart: "restart";
  }>>;
}, z.core.$strict>, z.ZodObject<{
  type: z.ZodLiteral<"scroll">;
  target: z.ZodString;
  start: z.ZodDefault<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
  end: z.ZodDefault<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
}, z.core.$strict>, z.ZodObject<{
  type: z.ZodLiteral<"view">;
  target: z.ZodString;
  inset: z.ZodDefault<z.ZodNumber>;
  once: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strict>, z.ZodObject<{
  type: z.ZodLiteral<"pin">;
  length: z.ZodDefault<z.ZodNumber>;
}, z.core.$strict>], "type">;
/** A named point in time on a timeline (schema v2). Exports carry markers as engine labels. */
export declare const MarkerSchema: z.ZodObject<{
  id: z.ZodString;
  t: z.ZodNumber;
  label: z.ZodString;
}, z.core.$strict>;
export declare const TimelineSchema: z.ZodObject<{
  id: z.ZodString;
  name: z.ZodString;
  trigger: z.ZodDiscriminatedUnion<[z.ZodObject<{
    type: z.ZodLiteral<"load">;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"hover">;
    target: z.ZodString;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"click">;
    target: z.ZodString;
    action: z.ZodDefault<z.ZodEnum<{
      toggle: "toggle";
      restart: "restart";
    }>>;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"scroll">;
    target: z.ZodString;
    start: z.ZodDefault<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
    end: z.ZodDefault<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"view">;
    target: z.ZodString;
    inset: z.ZodDefault<z.ZodNumber>;
    once: z.ZodDefault<z.ZodBoolean>;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"pin">;
    length: z.ZodDefault<z.ZodNumber>;
  }, z.core.$strict>], "type">;
  playback: z.ZodOptional<z.ZodObject<{
    plays: z.ZodDefault<z.ZodNumber>;
    direction: z.ZodDefault<z.ZodEnum<{
      normal: "normal";
      alternate: "alternate";
    }>>;
    gapMs: z.ZodDefault<z.ZodNumber>;
  }, z.core.$strict>>;
  tracks: z.ZodArray<z.ZodObject<{
    id: z.ZodString;
    target: z.ZodString;
    property: z.ZodEnum<{
      blur: "blur";
      x: "x";
      y: "y";
      maskRadius: "maskRadius";
      maskX: "maskX";
      maskY: "maskY";
      wipe: "wipe";
      borderRadius: "borderRadius";
      strokeWidth: "strokeWidth";
      contrast: "contrast";
      polygonMix: "polygonMix";
      gradientMix: "gradientMix";
      shadowMix: "shadowMix";
      opacity: "opacity";
      scale: "scale";
      rotate: "rotate";
      backgroundColor: "backgroundColor";
      draw: "draw";
      shape: "shape";
      brightness: "brightness";
      saturate: "saturate";
      grayscale: "grayscale";
      along: "along";
    }>;
    keyframes: z.ZodArray<z.ZodObject<{
      t: z.ZodNumber;
      v: z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodString]>;
      ease: z.ZodOptional<z.ZodUnion<readonly [z.ZodEnum<{
        easeIn: "easeIn";
        easeOut: "easeOut";
        easeInOut: "easeInOut";
        linear: "linear";
      }>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
        type: z.ZodLiteral<"spring">;
        stiffness: z.ZodNumber;
        damping: z.ZodNumber;
        mass: z.ZodNumber;
      }, z.core.$strict>]>>;
    }, z.core.$strict>>;
    stagger: z.ZodOptional<z.ZodObject<{
      each: z.ZodNumber;
      from: z.ZodEnum<{
        center: "center";
        first: "first";
        last: "last";
      }>;
      by: z.ZodOptional<z.ZodEnum<{
        letter: "letter";
        word: "word";
        line: "line";
      }>>;
    }, z.core.$strict>>;
    path: z.ZodOptional<z.ZodObject<{
      target: z.ZodString;
      orient: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strict>>;
  }, z.core.$strict>>;
  markers: z.ZodDefault<z.ZodArray<z.ZodObject<{
    id: z.ZodString;
    t: z.ZodNumber;
    label: z.ZodString;
  }, z.core.$strict>>>;
}, z.core.$strict>;
/** How a layer's colours mix with what's behind it (schema v6), as CSS mix-blend-mode. */
export declare const BLEND_MODES: readonly ["multiply", "screen", "overlay", "darken", "lighten", "color-dodge", "color-burn", "hard-light", "soft-light", "difference", "exclusion", "hue", "saturation", "color", "luminosity"];
export declare const ElementSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
  type: z.ZodLiteral<"text">;
  content: z.ZodString;
  behavior: z.ZodOptional<z.ZodObject<{
    version: z.ZodLiteral<1>;
    preset: z.ZodEnum<{
      magnetic: "magnetic";
      hoverLift: "hoverLift";
      press: "press";
      dragX: "dragX";
      dragY: "dragY";
    }>;
    durationMs: z.ZodDefault<z.ZodNumber>;
    engagedScale: z.ZodDefault<z.ZodNumber>;
    pressedScale: z.ZodDefault<z.ZodNumber>;
    radiusPx: z.ZodDefault<z.ZodNumber>;
    maxTravelPx: z.ZodDefault<z.ZodNumber>;
    returnMs: z.ZodDefault<z.ZodNumber>;
    thresholdPx: z.ZodDefault<z.ZodNumber>;
  }, z.core.$strict>>;
  id: z.ZodString;
  name: z.ZodString;
  frame: z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    width: z.ZodNumber;
    height: z.ZodNumber;
    rotation: z.ZodOptional<z.ZodNumber>;
  }, z.core.$strict>;
  style: z.ZodDefault<z.ZodObject<{
    effects: z.ZodOptional<z.ZodObject<{
      polygonMix: z.ZodOptional<z.ZodTuple<[z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>], null>>;
      gradientMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
        angle: z.ZodNumber;
        stops: z.ZodArray<z.ZodObject<{
          at: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>>;
      }, z.core.$strict>, z.ZodObject<{
        angle: z.ZodNumber;
        stops: z.ZodArray<z.ZodObject<{
          at: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>>;
      }, z.core.$strict>], null>>;
      shadowMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodNumber;
        color: z.ZodString;
      }, z.core.$strict>, z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodNumber;
        color: z.ZodString;
      }, z.core.$strict>], null>>;
      gradientText: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    backgroundColor: z.ZodOptional<z.ZodString>;
    color: z.ZodOptional<z.ZodString>;
    borderRadius: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
    opacity: z.ZodOptional<z.ZodNumber>;
    fontSize: z.ZodOptional<z.ZodNumber>;
    fontWeight: z.ZodOptional<z.ZodNumber>;
    fontFamily: z.ZodOptional<z.ZodEnum<{
      system: "system";
      humanist: "humanist";
      geometric: "geometric";
      rounded: "rounded";
      serif: "serif";
      mono: "mono";
    }>>;
    letterSpacing: z.ZodOptional<z.ZodNumber>;
    lineHeight: z.ZodOptional<z.ZodNumber>;
    textAlign: z.ZodOptional<z.ZodEnum<{
      left: "left";
      center: "center";
      right: "right";
    }>>;
    borderWidth: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
    borderColor: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodTuple<[z.ZodString, z.ZodString, z.ZodString, z.ZodString], null>]>>;
    borderStyle: z.ZodOptional<z.ZodEnum<{
      solid: "solid";
      dashed: "dashed";
      dotted: "dotted";
    }>>;
    gradient: z.ZodOptional<z.ZodObject<{
      type: z.ZodEnum<{
        linear: "linear";
        radial: "radial";
      }>;
      angle: z.ZodDefault<z.ZodNumber>;
      stops: z.ZodArray<z.ZodObject<{
        color: z.ZodString;
        at: z.ZodNumber;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
    shadows: z.ZodOptional<z.ZodArray<z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      blur: z.ZodNumber;
      spread: z.ZodDefault<z.ZodNumber>;
      color: z.ZodString;
      inset: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>>;
    stroke: z.ZodOptional<z.ZodString>;
    strokeWidth: z.ZodOptional<z.ZodNumber>;
    strokeLinecap: z.ZodOptional<z.ZodEnum<{
      butt: "butt";
      round: "round";
      square: "square";
    }>>;
    fill: z.ZodOptional<z.ZodString>;
    fontStyle: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      italic: "italic";
    }>>;
    textDecoration: z.ZodOptional<z.ZodEnum<{
      underline: "underline";
      "line-through": "line-through";
    }>>;
    textTransform: z.ZodOptional<z.ZodEnum<{
      uppercase: "uppercase";
      lowercase: "lowercase";
      capitalize: "capitalize";
    }>>;
    verticalAlign: z.ZodOptional<z.ZodEnum<{
      top: "top";
      middle: "middle";
      bottom: "bottom";
    }>>;
    padding: z.ZodOptional<z.ZodNumber>;
    objectFit: z.ZodOptional<z.ZodEnum<{
      fill: "fill";
      cover: "cover";
      contain: "contain";
    }>>;
    objectPosition: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
    filter: z.ZodOptional<z.ZodObject<{
      blur: z.ZodOptional<z.ZodNumber>;
      brightness: z.ZodOptional<z.ZodNumber>;
      contrast: z.ZodOptional<z.ZodNumber>;
      saturate: z.ZodOptional<z.ZodNumber>;
      grayscale: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    backdropBlur: z.ZodOptional<z.ZodNumber>;
    blendMode: z.ZodOptional<z.ZodEnum<{
      color: "color";
      multiply: "multiply";
      screen: "screen";
      overlay: "overlay";
      darken: "darken";
      lighten: "lighten";
      "color-dodge": "color-dodge";
      "color-burn": "color-burn";
      "hard-light": "hard-light";
      "soft-light": "soft-light";
      difference: "difference";
      exclusion: "exclusion";
      hue: "hue";
      saturation: "saturation";
      luminosity: "luminosity";
    }>>;
    outline: z.ZodOptional<z.ZodObject<{
      width: z.ZodNumber;
      color: z.ZodString;
      style: z.ZodDefault<z.ZodEnum<{
        solid: "solid";
        dashed: "dashed";
        dotted: "dotted";
      }>>;
      offset: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strict>>;
  }, z.core.$strict>>;
  parentId: z.ZodOptional<z.ZodString>;
  locked: z.ZodOptional<z.ZodLiteral<true>>;
  hidden: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>, z.ZodObject<{
  type: z.ZodLiteral<"rect">;
  behavior: z.ZodOptional<z.ZodObject<{
    version: z.ZodLiteral<1>;
    preset: z.ZodEnum<{
      magnetic: "magnetic";
      hoverLift: "hoverLift";
      press: "press";
      dragX: "dragX";
      dragY: "dragY";
    }>;
    durationMs: z.ZodDefault<z.ZodNumber>;
    engagedScale: z.ZodDefault<z.ZodNumber>;
    pressedScale: z.ZodDefault<z.ZodNumber>;
    radiusPx: z.ZodDefault<z.ZodNumber>;
    maxTravelPx: z.ZodDefault<z.ZodNumber>;
    returnMs: z.ZodDefault<z.ZodNumber>;
    thresholdPx: z.ZodDefault<z.ZodNumber>;
  }, z.core.$strict>>;
  id: z.ZodString;
  name: z.ZodString;
  frame: z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    width: z.ZodNumber;
    height: z.ZodNumber;
    rotation: z.ZodOptional<z.ZodNumber>;
  }, z.core.$strict>;
  style: z.ZodDefault<z.ZodObject<{
    effects: z.ZodOptional<z.ZodObject<{
      polygonMix: z.ZodOptional<z.ZodTuple<[z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>], null>>;
      gradientMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
        angle: z.ZodNumber;
        stops: z.ZodArray<z.ZodObject<{
          at: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>>;
      }, z.core.$strict>, z.ZodObject<{
        angle: z.ZodNumber;
        stops: z.ZodArray<z.ZodObject<{
          at: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>>;
      }, z.core.$strict>], null>>;
      shadowMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodNumber;
        color: z.ZodString;
      }, z.core.$strict>, z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodNumber;
        color: z.ZodString;
      }, z.core.$strict>], null>>;
      gradientText: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    backgroundColor: z.ZodOptional<z.ZodString>;
    color: z.ZodOptional<z.ZodString>;
    borderRadius: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
    opacity: z.ZodOptional<z.ZodNumber>;
    fontSize: z.ZodOptional<z.ZodNumber>;
    fontWeight: z.ZodOptional<z.ZodNumber>;
    fontFamily: z.ZodOptional<z.ZodEnum<{
      system: "system";
      humanist: "humanist";
      geometric: "geometric";
      rounded: "rounded";
      serif: "serif";
      mono: "mono";
    }>>;
    letterSpacing: z.ZodOptional<z.ZodNumber>;
    lineHeight: z.ZodOptional<z.ZodNumber>;
    textAlign: z.ZodOptional<z.ZodEnum<{
      left: "left";
      center: "center";
      right: "right";
    }>>;
    borderWidth: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
    borderColor: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodTuple<[z.ZodString, z.ZodString, z.ZodString, z.ZodString], null>]>>;
    borderStyle: z.ZodOptional<z.ZodEnum<{
      solid: "solid";
      dashed: "dashed";
      dotted: "dotted";
    }>>;
    gradient: z.ZodOptional<z.ZodObject<{
      type: z.ZodEnum<{
        linear: "linear";
        radial: "radial";
      }>;
      angle: z.ZodDefault<z.ZodNumber>;
      stops: z.ZodArray<z.ZodObject<{
        color: z.ZodString;
        at: z.ZodNumber;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
    shadows: z.ZodOptional<z.ZodArray<z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      blur: z.ZodNumber;
      spread: z.ZodDefault<z.ZodNumber>;
      color: z.ZodString;
      inset: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>>;
    stroke: z.ZodOptional<z.ZodString>;
    strokeWidth: z.ZodOptional<z.ZodNumber>;
    strokeLinecap: z.ZodOptional<z.ZodEnum<{
      butt: "butt";
      round: "round";
      square: "square";
    }>>;
    fill: z.ZodOptional<z.ZodString>;
    fontStyle: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      italic: "italic";
    }>>;
    textDecoration: z.ZodOptional<z.ZodEnum<{
      underline: "underline";
      "line-through": "line-through";
    }>>;
    textTransform: z.ZodOptional<z.ZodEnum<{
      uppercase: "uppercase";
      lowercase: "lowercase";
      capitalize: "capitalize";
    }>>;
    verticalAlign: z.ZodOptional<z.ZodEnum<{
      top: "top";
      middle: "middle";
      bottom: "bottom";
    }>>;
    padding: z.ZodOptional<z.ZodNumber>;
    objectFit: z.ZodOptional<z.ZodEnum<{
      fill: "fill";
      cover: "cover";
      contain: "contain";
    }>>;
    objectPosition: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
    filter: z.ZodOptional<z.ZodObject<{
      blur: z.ZodOptional<z.ZodNumber>;
      brightness: z.ZodOptional<z.ZodNumber>;
      contrast: z.ZodOptional<z.ZodNumber>;
      saturate: z.ZodOptional<z.ZodNumber>;
      grayscale: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    backdropBlur: z.ZodOptional<z.ZodNumber>;
    blendMode: z.ZodOptional<z.ZodEnum<{
      color: "color";
      multiply: "multiply";
      screen: "screen";
      overlay: "overlay";
      darken: "darken";
      lighten: "lighten";
      "color-dodge": "color-dodge";
      "color-burn": "color-burn";
      "hard-light": "hard-light";
      "soft-light": "soft-light";
      difference: "difference";
      exclusion: "exclusion";
      hue: "hue";
      saturation: "saturation";
      luminosity: "luminosity";
    }>>;
    outline: z.ZodOptional<z.ZodObject<{
      width: z.ZodNumber;
      color: z.ZodString;
      style: z.ZodDefault<z.ZodEnum<{
        solid: "solid";
        dashed: "dashed";
        dotted: "dotted";
      }>>;
      offset: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strict>>;
  }, z.core.$strict>>;
  parentId: z.ZodOptional<z.ZodString>;
  locked: z.ZodOptional<z.ZodLiteral<true>>;
  hidden: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>, z.ZodObject<{
  type: z.ZodLiteral<"ellipse">;
  behavior: z.ZodOptional<z.ZodObject<{
    version: z.ZodLiteral<1>;
    preset: z.ZodEnum<{
      magnetic: "magnetic";
      hoverLift: "hoverLift";
      press: "press";
      dragX: "dragX";
      dragY: "dragY";
    }>;
    durationMs: z.ZodDefault<z.ZodNumber>;
    engagedScale: z.ZodDefault<z.ZodNumber>;
    pressedScale: z.ZodDefault<z.ZodNumber>;
    radiusPx: z.ZodDefault<z.ZodNumber>;
    maxTravelPx: z.ZodDefault<z.ZodNumber>;
    returnMs: z.ZodDefault<z.ZodNumber>;
    thresholdPx: z.ZodDefault<z.ZodNumber>;
  }, z.core.$strict>>;
  id: z.ZodString;
  name: z.ZodString;
  frame: z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    width: z.ZodNumber;
    height: z.ZodNumber;
    rotation: z.ZodOptional<z.ZodNumber>;
  }, z.core.$strict>;
  style: z.ZodDefault<z.ZodObject<{
    effects: z.ZodOptional<z.ZodObject<{
      polygonMix: z.ZodOptional<z.ZodTuple<[z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>], null>>;
      gradientMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
        angle: z.ZodNumber;
        stops: z.ZodArray<z.ZodObject<{
          at: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>>;
      }, z.core.$strict>, z.ZodObject<{
        angle: z.ZodNumber;
        stops: z.ZodArray<z.ZodObject<{
          at: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>>;
      }, z.core.$strict>], null>>;
      shadowMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodNumber;
        color: z.ZodString;
      }, z.core.$strict>, z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodNumber;
        color: z.ZodString;
      }, z.core.$strict>], null>>;
      gradientText: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    backgroundColor: z.ZodOptional<z.ZodString>;
    color: z.ZodOptional<z.ZodString>;
    borderRadius: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
    opacity: z.ZodOptional<z.ZodNumber>;
    fontSize: z.ZodOptional<z.ZodNumber>;
    fontWeight: z.ZodOptional<z.ZodNumber>;
    fontFamily: z.ZodOptional<z.ZodEnum<{
      system: "system";
      humanist: "humanist";
      geometric: "geometric";
      rounded: "rounded";
      serif: "serif";
      mono: "mono";
    }>>;
    letterSpacing: z.ZodOptional<z.ZodNumber>;
    lineHeight: z.ZodOptional<z.ZodNumber>;
    textAlign: z.ZodOptional<z.ZodEnum<{
      left: "left";
      center: "center";
      right: "right";
    }>>;
    borderWidth: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
    borderColor: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodTuple<[z.ZodString, z.ZodString, z.ZodString, z.ZodString], null>]>>;
    borderStyle: z.ZodOptional<z.ZodEnum<{
      solid: "solid";
      dashed: "dashed";
      dotted: "dotted";
    }>>;
    gradient: z.ZodOptional<z.ZodObject<{
      type: z.ZodEnum<{
        linear: "linear";
        radial: "radial";
      }>;
      angle: z.ZodDefault<z.ZodNumber>;
      stops: z.ZodArray<z.ZodObject<{
        color: z.ZodString;
        at: z.ZodNumber;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
    shadows: z.ZodOptional<z.ZodArray<z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      blur: z.ZodNumber;
      spread: z.ZodDefault<z.ZodNumber>;
      color: z.ZodString;
      inset: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>>;
    stroke: z.ZodOptional<z.ZodString>;
    strokeWidth: z.ZodOptional<z.ZodNumber>;
    strokeLinecap: z.ZodOptional<z.ZodEnum<{
      butt: "butt";
      round: "round";
      square: "square";
    }>>;
    fill: z.ZodOptional<z.ZodString>;
    fontStyle: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      italic: "italic";
    }>>;
    textDecoration: z.ZodOptional<z.ZodEnum<{
      underline: "underline";
      "line-through": "line-through";
    }>>;
    textTransform: z.ZodOptional<z.ZodEnum<{
      uppercase: "uppercase";
      lowercase: "lowercase";
      capitalize: "capitalize";
    }>>;
    verticalAlign: z.ZodOptional<z.ZodEnum<{
      top: "top";
      middle: "middle";
      bottom: "bottom";
    }>>;
    padding: z.ZodOptional<z.ZodNumber>;
    objectFit: z.ZodOptional<z.ZodEnum<{
      fill: "fill";
      cover: "cover";
      contain: "contain";
    }>>;
    objectPosition: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
    filter: z.ZodOptional<z.ZodObject<{
      blur: z.ZodOptional<z.ZodNumber>;
      brightness: z.ZodOptional<z.ZodNumber>;
      contrast: z.ZodOptional<z.ZodNumber>;
      saturate: z.ZodOptional<z.ZodNumber>;
      grayscale: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    backdropBlur: z.ZodOptional<z.ZodNumber>;
    blendMode: z.ZodOptional<z.ZodEnum<{
      color: "color";
      multiply: "multiply";
      screen: "screen";
      overlay: "overlay";
      darken: "darken";
      lighten: "lighten";
      "color-dodge": "color-dodge";
      "color-burn": "color-burn";
      "hard-light": "hard-light";
      "soft-light": "soft-light";
      difference: "difference";
      exclusion: "exclusion";
      hue: "hue";
      saturation: "saturation";
      luminosity: "luminosity";
    }>>;
    outline: z.ZodOptional<z.ZodObject<{
      width: z.ZodNumber;
      color: z.ZodString;
      style: z.ZodDefault<z.ZodEnum<{
        solid: "solid";
        dashed: "dashed";
        dotted: "dotted";
      }>>;
      offset: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strict>>;
  }, z.core.$strict>>;
  parentId: z.ZodOptional<z.ZodString>;
  locked: z.ZodOptional<z.ZodLiteral<true>>;
  hidden: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>, z.ZodObject<{
  type: z.ZodLiteral<"group">;
  behavior: z.ZodOptional<z.ZodObject<{
    version: z.ZodLiteral<1>;
    preset: z.ZodEnum<{
      magnetic: "magnetic";
      hoverLift: "hoverLift";
      press: "press";
      dragX: "dragX";
      dragY: "dragY";
    }>;
    durationMs: z.ZodDefault<z.ZodNumber>;
    engagedScale: z.ZodDefault<z.ZodNumber>;
    pressedScale: z.ZodDefault<z.ZodNumber>;
    radiusPx: z.ZodDefault<z.ZodNumber>;
    maxTravelPx: z.ZodDefault<z.ZodNumber>;
    returnMs: z.ZodDefault<z.ZodNumber>;
    thresholdPx: z.ZodDefault<z.ZodNumber>;
  }, z.core.$strict>>;
  id: z.ZodString;
  name: z.ZodString;
  frame: z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    width: z.ZodNumber;
    height: z.ZodNumber;
    rotation: z.ZodOptional<z.ZodNumber>;
  }, z.core.$strict>;
  style: z.ZodDefault<z.ZodObject<{
    effects: z.ZodOptional<z.ZodObject<{
      polygonMix: z.ZodOptional<z.ZodTuple<[z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>], null>>;
      gradientMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
        angle: z.ZodNumber;
        stops: z.ZodArray<z.ZodObject<{
          at: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>>;
      }, z.core.$strict>, z.ZodObject<{
        angle: z.ZodNumber;
        stops: z.ZodArray<z.ZodObject<{
          at: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>>;
      }, z.core.$strict>], null>>;
      shadowMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodNumber;
        color: z.ZodString;
      }, z.core.$strict>, z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodNumber;
        color: z.ZodString;
      }, z.core.$strict>], null>>;
      gradientText: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    backgroundColor: z.ZodOptional<z.ZodString>;
    color: z.ZodOptional<z.ZodString>;
    borderRadius: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
    opacity: z.ZodOptional<z.ZodNumber>;
    fontSize: z.ZodOptional<z.ZodNumber>;
    fontWeight: z.ZodOptional<z.ZodNumber>;
    fontFamily: z.ZodOptional<z.ZodEnum<{
      system: "system";
      humanist: "humanist";
      geometric: "geometric";
      rounded: "rounded";
      serif: "serif";
      mono: "mono";
    }>>;
    letterSpacing: z.ZodOptional<z.ZodNumber>;
    lineHeight: z.ZodOptional<z.ZodNumber>;
    textAlign: z.ZodOptional<z.ZodEnum<{
      left: "left";
      center: "center";
      right: "right";
    }>>;
    borderWidth: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
    borderColor: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodTuple<[z.ZodString, z.ZodString, z.ZodString, z.ZodString], null>]>>;
    borderStyle: z.ZodOptional<z.ZodEnum<{
      solid: "solid";
      dashed: "dashed";
      dotted: "dotted";
    }>>;
    gradient: z.ZodOptional<z.ZodObject<{
      type: z.ZodEnum<{
        linear: "linear";
        radial: "radial";
      }>;
      angle: z.ZodDefault<z.ZodNumber>;
      stops: z.ZodArray<z.ZodObject<{
        color: z.ZodString;
        at: z.ZodNumber;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
    shadows: z.ZodOptional<z.ZodArray<z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      blur: z.ZodNumber;
      spread: z.ZodDefault<z.ZodNumber>;
      color: z.ZodString;
      inset: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>>;
    stroke: z.ZodOptional<z.ZodString>;
    strokeWidth: z.ZodOptional<z.ZodNumber>;
    strokeLinecap: z.ZodOptional<z.ZodEnum<{
      butt: "butt";
      round: "round";
      square: "square";
    }>>;
    fill: z.ZodOptional<z.ZodString>;
    fontStyle: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      italic: "italic";
    }>>;
    textDecoration: z.ZodOptional<z.ZodEnum<{
      underline: "underline";
      "line-through": "line-through";
    }>>;
    textTransform: z.ZodOptional<z.ZodEnum<{
      uppercase: "uppercase";
      lowercase: "lowercase";
      capitalize: "capitalize";
    }>>;
    verticalAlign: z.ZodOptional<z.ZodEnum<{
      top: "top";
      middle: "middle";
      bottom: "bottom";
    }>>;
    padding: z.ZodOptional<z.ZodNumber>;
    objectFit: z.ZodOptional<z.ZodEnum<{
      fill: "fill";
      cover: "cover";
      contain: "contain";
    }>>;
    objectPosition: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
    filter: z.ZodOptional<z.ZodObject<{
      blur: z.ZodOptional<z.ZodNumber>;
      brightness: z.ZodOptional<z.ZodNumber>;
      contrast: z.ZodOptional<z.ZodNumber>;
      saturate: z.ZodOptional<z.ZodNumber>;
      grayscale: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    backdropBlur: z.ZodOptional<z.ZodNumber>;
    blendMode: z.ZodOptional<z.ZodEnum<{
      color: "color";
      multiply: "multiply";
      screen: "screen";
      overlay: "overlay";
      darken: "darken";
      lighten: "lighten";
      "color-dodge": "color-dodge";
      "color-burn": "color-burn";
      "hard-light": "hard-light";
      "soft-light": "soft-light";
      difference: "difference";
      exclusion: "exclusion";
      hue: "hue";
      saturation: "saturation";
      luminosity: "luminosity";
    }>>;
    outline: z.ZodOptional<z.ZodObject<{
      width: z.ZodNumber;
      color: z.ZodString;
      style: z.ZodDefault<z.ZodEnum<{
        solid: "solid";
        dashed: "dashed";
        dotted: "dotted";
      }>>;
      offset: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strict>>;
  }, z.core.$strict>>;
  parentId: z.ZodOptional<z.ZodString>;
  locked: z.ZodOptional<z.ZodLiteral<true>>;
  hidden: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>, z.ZodObject<{
  type: z.ZodLiteral<"path">;
  d: z.ZodString;
  viewBox: z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>;
  behavior: z.ZodOptional<z.ZodObject<{
    version: z.ZodLiteral<1>;
    preset: z.ZodEnum<{
      magnetic: "magnetic";
      hoverLift: "hoverLift";
      press: "press";
      dragX: "dragX";
      dragY: "dragY";
    }>;
    durationMs: z.ZodDefault<z.ZodNumber>;
    engagedScale: z.ZodDefault<z.ZodNumber>;
    pressedScale: z.ZodDefault<z.ZodNumber>;
    radiusPx: z.ZodDefault<z.ZodNumber>;
    maxTravelPx: z.ZodDefault<z.ZodNumber>;
    returnMs: z.ZodDefault<z.ZodNumber>;
    thresholdPx: z.ZodDefault<z.ZodNumber>;
  }, z.core.$strict>>;
  id: z.ZodString;
  name: z.ZodString;
  frame: z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    width: z.ZodNumber;
    height: z.ZodNumber;
    rotation: z.ZodOptional<z.ZodNumber>;
  }, z.core.$strict>;
  style: z.ZodDefault<z.ZodObject<{
    effects: z.ZodOptional<z.ZodObject<{
      polygonMix: z.ZodOptional<z.ZodTuple<[z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>], null>>;
      gradientMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
        angle: z.ZodNumber;
        stops: z.ZodArray<z.ZodObject<{
          at: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>>;
      }, z.core.$strict>, z.ZodObject<{
        angle: z.ZodNumber;
        stops: z.ZodArray<z.ZodObject<{
          at: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>>;
      }, z.core.$strict>], null>>;
      shadowMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodNumber;
        color: z.ZodString;
      }, z.core.$strict>, z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodNumber;
        color: z.ZodString;
      }, z.core.$strict>], null>>;
      gradientText: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    backgroundColor: z.ZodOptional<z.ZodString>;
    color: z.ZodOptional<z.ZodString>;
    borderRadius: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
    opacity: z.ZodOptional<z.ZodNumber>;
    fontSize: z.ZodOptional<z.ZodNumber>;
    fontWeight: z.ZodOptional<z.ZodNumber>;
    fontFamily: z.ZodOptional<z.ZodEnum<{
      system: "system";
      humanist: "humanist";
      geometric: "geometric";
      rounded: "rounded";
      serif: "serif";
      mono: "mono";
    }>>;
    letterSpacing: z.ZodOptional<z.ZodNumber>;
    lineHeight: z.ZodOptional<z.ZodNumber>;
    textAlign: z.ZodOptional<z.ZodEnum<{
      left: "left";
      center: "center";
      right: "right";
    }>>;
    borderWidth: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
    borderColor: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodTuple<[z.ZodString, z.ZodString, z.ZodString, z.ZodString], null>]>>;
    borderStyle: z.ZodOptional<z.ZodEnum<{
      solid: "solid";
      dashed: "dashed";
      dotted: "dotted";
    }>>;
    gradient: z.ZodOptional<z.ZodObject<{
      type: z.ZodEnum<{
        linear: "linear";
        radial: "radial";
      }>;
      angle: z.ZodDefault<z.ZodNumber>;
      stops: z.ZodArray<z.ZodObject<{
        color: z.ZodString;
        at: z.ZodNumber;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
    shadows: z.ZodOptional<z.ZodArray<z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      blur: z.ZodNumber;
      spread: z.ZodDefault<z.ZodNumber>;
      color: z.ZodString;
      inset: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>>;
    stroke: z.ZodOptional<z.ZodString>;
    strokeWidth: z.ZodOptional<z.ZodNumber>;
    strokeLinecap: z.ZodOptional<z.ZodEnum<{
      butt: "butt";
      round: "round";
      square: "square";
    }>>;
    fill: z.ZodOptional<z.ZodString>;
    fontStyle: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      italic: "italic";
    }>>;
    textDecoration: z.ZodOptional<z.ZodEnum<{
      underline: "underline";
      "line-through": "line-through";
    }>>;
    textTransform: z.ZodOptional<z.ZodEnum<{
      uppercase: "uppercase";
      lowercase: "lowercase";
      capitalize: "capitalize";
    }>>;
    verticalAlign: z.ZodOptional<z.ZodEnum<{
      top: "top";
      middle: "middle";
      bottom: "bottom";
    }>>;
    padding: z.ZodOptional<z.ZodNumber>;
    objectFit: z.ZodOptional<z.ZodEnum<{
      fill: "fill";
      cover: "cover";
      contain: "contain";
    }>>;
    objectPosition: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
    filter: z.ZodOptional<z.ZodObject<{
      blur: z.ZodOptional<z.ZodNumber>;
      brightness: z.ZodOptional<z.ZodNumber>;
      contrast: z.ZodOptional<z.ZodNumber>;
      saturate: z.ZodOptional<z.ZodNumber>;
      grayscale: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    backdropBlur: z.ZodOptional<z.ZodNumber>;
    blendMode: z.ZodOptional<z.ZodEnum<{
      color: "color";
      multiply: "multiply";
      screen: "screen";
      overlay: "overlay";
      darken: "darken";
      lighten: "lighten";
      "color-dodge": "color-dodge";
      "color-burn": "color-burn";
      "hard-light": "hard-light";
      "soft-light": "soft-light";
      difference: "difference";
      exclusion: "exclusion";
      hue: "hue";
      saturation: "saturation";
      luminosity: "luminosity";
    }>>;
    outline: z.ZodOptional<z.ZodObject<{
      width: z.ZodNumber;
      color: z.ZodString;
      style: z.ZodDefault<z.ZodEnum<{
        solid: "solid";
        dashed: "dashed";
        dotted: "dotted";
      }>>;
      offset: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strict>>;
  }, z.core.$strict>>;
  parentId: z.ZodOptional<z.ZodString>;
  locked: z.ZodOptional<z.ZodLiteral<true>>;
  hidden: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>, z.ZodObject<{
  type: z.ZodLiteral<"image">;
  src: z.ZodString;
  alt: z.ZodString;
  behavior: z.ZodOptional<z.ZodObject<{
    version: z.ZodLiteral<1>;
    preset: z.ZodEnum<{
      magnetic: "magnetic";
      hoverLift: "hoverLift";
      press: "press";
      dragX: "dragX";
      dragY: "dragY";
    }>;
    durationMs: z.ZodDefault<z.ZodNumber>;
    engagedScale: z.ZodDefault<z.ZodNumber>;
    pressedScale: z.ZodDefault<z.ZodNumber>;
    radiusPx: z.ZodDefault<z.ZodNumber>;
    maxTravelPx: z.ZodDefault<z.ZodNumber>;
    returnMs: z.ZodDefault<z.ZodNumber>;
    thresholdPx: z.ZodDefault<z.ZodNumber>;
  }, z.core.$strict>>;
  id: z.ZodString;
  name: z.ZodString;
  frame: z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    width: z.ZodNumber;
    height: z.ZodNumber;
    rotation: z.ZodOptional<z.ZodNumber>;
  }, z.core.$strict>;
  style: z.ZodDefault<z.ZodObject<{
    effects: z.ZodOptional<z.ZodObject<{
      polygonMix: z.ZodOptional<z.ZodTuple<[z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>], null>>;
      gradientMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
        angle: z.ZodNumber;
        stops: z.ZodArray<z.ZodObject<{
          at: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>>;
      }, z.core.$strict>, z.ZodObject<{
        angle: z.ZodNumber;
        stops: z.ZodArray<z.ZodObject<{
          at: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>>;
      }, z.core.$strict>], null>>;
      shadowMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodNumber;
        color: z.ZodString;
      }, z.core.$strict>, z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodNumber;
        color: z.ZodString;
      }, z.core.$strict>], null>>;
      gradientText: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    backgroundColor: z.ZodOptional<z.ZodString>;
    color: z.ZodOptional<z.ZodString>;
    borderRadius: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
    opacity: z.ZodOptional<z.ZodNumber>;
    fontSize: z.ZodOptional<z.ZodNumber>;
    fontWeight: z.ZodOptional<z.ZodNumber>;
    fontFamily: z.ZodOptional<z.ZodEnum<{
      system: "system";
      humanist: "humanist";
      geometric: "geometric";
      rounded: "rounded";
      serif: "serif";
      mono: "mono";
    }>>;
    letterSpacing: z.ZodOptional<z.ZodNumber>;
    lineHeight: z.ZodOptional<z.ZodNumber>;
    textAlign: z.ZodOptional<z.ZodEnum<{
      left: "left";
      center: "center";
      right: "right";
    }>>;
    borderWidth: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
    borderColor: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodTuple<[z.ZodString, z.ZodString, z.ZodString, z.ZodString], null>]>>;
    borderStyle: z.ZodOptional<z.ZodEnum<{
      solid: "solid";
      dashed: "dashed";
      dotted: "dotted";
    }>>;
    gradient: z.ZodOptional<z.ZodObject<{
      type: z.ZodEnum<{
        linear: "linear";
        radial: "radial";
      }>;
      angle: z.ZodDefault<z.ZodNumber>;
      stops: z.ZodArray<z.ZodObject<{
        color: z.ZodString;
        at: z.ZodNumber;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
    shadows: z.ZodOptional<z.ZodArray<z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      blur: z.ZodNumber;
      spread: z.ZodDefault<z.ZodNumber>;
      color: z.ZodString;
      inset: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>>;
    stroke: z.ZodOptional<z.ZodString>;
    strokeWidth: z.ZodOptional<z.ZodNumber>;
    strokeLinecap: z.ZodOptional<z.ZodEnum<{
      butt: "butt";
      round: "round";
      square: "square";
    }>>;
    fill: z.ZodOptional<z.ZodString>;
    fontStyle: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      italic: "italic";
    }>>;
    textDecoration: z.ZodOptional<z.ZodEnum<{
      underline: "underline";
      "line-through": "line-through";
    }>>;
    textTransform: z.ZodOptional<z.ZodEnum<{
      uppercase: "uppercase";
      lowercase: "lowercase";
      capitalize: "capitalize";
    }>>;
    verticalAlign: z.ZodOptional<z.ZodEnum<{
      top: "top";
      middle: "middle";
      bottom: "bottom";
    }>>;
    padding: z.ZodOptional<z.ZodNumber>;
    objectFit: z.ZodOptional<z.ZodEnum<{
      fill: "fill";
      cover: "cover";
      contain: "contain";
    }>>;
    objectPosition: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
    filter: z.ZodOptional<z.ZodObject<{
      blur: z.ZodOptional<z.ZodNumber>;
      brightness: z.ZodOptional<z.ZodNumber>;
      contrast: z.ZodOptional<z.ZodNumber>;
      saturate: z.ZodOptional<z.ZodNumber>;
      grayscale: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    backdropBlur: z.ZodOptional<z.ZodNumber>;
    blendMode: z.ZodOptional<z.ZodEnum<{
      color: "color";
      multiply: "multiply";
      screen: "screen";
      overlay: "overlay";
      darken: "darken";
      lighten: "lighten";
      "color-dodge": "color-dodge";
      "color-burn": "color-burn";
      "hard-light": "hard-light";
      "soft-light": "soft-light";
      difference: "difference";
      exclusion: "exclusion";
      hue: "hue";
      saturation: "saturation";
      luminosity: "luminosity";
    }>>;
    outline: z.ZodOptional<z.ZodObject<{
      width: z.ZodNumber;
      color: z.ZodString;
      style: z.ZodDefault<z.ZodEnum<{
        solid: "solid";
        dashed: "dashed";
        dotted: "dotted";
      }>>;
      offset: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strict>>;
  }, z.core.$strict>>;
  parentId: z.ZodOptional<z.ZodString>;
  locked: z.ZodOptional<z.ZodLiteral<true>>;
  hidden: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>], "type">;
export declare const ProjectSchema: z.ZodObject<{
  schemaVersion: z.ZodLiteral<11>;
  depth: z.ZodOptional<z.ZodObject<{
    version: z.ZodLiteral<1>;
    durationMs: z.ZodDefault<z.ZodNumber>;
    camera: z.ZodPrefault<z.ZodObject<{
      panX: z.ZodDefault<z.ZodNumber>;
      panY: z.ZodDefault<z.ZodNumber>;
      dolly: z.ZodDefault<z.ZodNumber>;
      zoom: z.ZodDefault<z.ZodNumber>;
      perspectivePx: z.ZodDefault<z.ZodNumber>;
      origin: z.ZodDefault<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
      to: z.ZodOptional<z.ZodObject<{
        panX: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
        panY: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
        dolly: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
        zoom: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
    layers: z.ZodArray<z.ZodObject<{
      translateZ: z.ZodDefault<z.ZodNumber>;
      rotateX: z.ZodDefault<z.ZodNumber>;
      rotateY: z.ZodDefault<z.ZodNumber>;
      id: z.ZodString;
      tiltDeg: z.ZodOptional<z.ZodNumber>;
      backface: z.ZodDefault<z.ZodEnum<{
        visible: "visible";
        hidden: "hidden";
      }>>;
      to: z.ZodOptional<z.ZodObject<{
        translateZ: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
        rotateX: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
        rotateY: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
  }, z.core.$strict>>;
  project: z.ZodObject<{
    name: z.ZodString;
    width: z.ZodNumber;
    height: z.ZodNumber;
  }, z.core.$strict>;
  elements: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
    type: z.ZodLiteral<"text">;
    content: z.ZodString;
    behavior: z.ZodOptional<z.ZodObject<{
      version: z.ZodLiteral<1>;
      preset: z.ZodEnum<{
        magnetic: "magnetic";
        hoverLift: "hoverLift";
        press: "press";
        dragX: "dragX";
        dragY: "dragY";
      }>;
      durationMs: z.ZodDefault<z.ZodNumber>;
      engagedScale: z.ZodDefault<z.ZodNumber>;
      pressedScale: z.ZodDefault<z.ZodNumber>;
      radiusPx: z.ZodDefault<z.ZodNumber>;
      maxTravelPx: z.ZodDefault<z.ZodNumber>;
      returnMs: z.ZodDefault<z.ZodNumber>;
      thresholdPx: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strict>>;
    id: z.ZodString;
    name: z.ZodString;
    frame: z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      width: z.ZodNumber;
      height: z.ZodNumber;
      rotation: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    style: z.ZodDefault<z.ZodObject<{
      effects: z.ZodOptional<z.ZodObject<{
        polygonMix: z.ZodOptional<z.ZodTuple<[z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>], null>>;
        gradientMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
          angle: z.ZodNumber;
          stops: z.ZodArray<z.ZodObject<{
            at: z.ZodNumber;
            color: z.ZodString;
          }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
          angle: z.ZodNumber;
          stops: z.ZodArray<z.ZodObject<{
            at: z.ZodNumber;
            color: z.ZodString;
          }, z.core.$strict>>;
        }, z.core.$strict>], null>>;
        shadowMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
          x: z.ZodNumber;
          y: z.ZodNumber;
          blur: z.ZodNumber;
          spread: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
          x: z.ZodNumber;
          y: z.ZodNumber;
          blur: z.ZodNumber;
          spread: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>], null>>;
        gradientText: z.ZodOptional<z.ZodBoolean>;
      }, z.core.$strict>>;
      backgroundColor: z.ZodOptional<z.ZodString>;
      color: z.ZodOptional<z.ZodString>;
      borderRadius: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
      opacity: z.ZodOptional<z.ZodNumber>;
      fontSize: z.ZodOptional<z.ZodNumber>;
      fontWeight: z.ZodOptional<z.ZodNumber>;
      fontFamily: z.ZodOptional<z.ZodEnum<{
        system: "system";
        humanist: "humanist";
        geometric: "geometric";
        rounded: "rounded";
        serif: "serif";
        mono: "mono";
      }>>;
      letterSpacing: z.ZodOptional<z.ZodNumber>;
      lineHeight: z.ZodOptional<z.ZodNumber>;
      textAlign: z.ZodOptional<z.ZodEnum<{
        left: "left";
        center: "center";
        right: "right";
      }>>;
      borderWidth: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
      borderColor: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodTuple<[z.ZodString, z.ZodString, z.ZodString, z.ZodString], null>]>>;
      borderStyle: z.ZodOptional<z.ZodEnum<{
        solid: "solid";
        dashed: "dashed";
        dotted: "dotted";
      }>>;
      gradient: z.ZodOptional<z.ZodObject<{
        type: z.ZodEnum<{
          linear: "linear";
          radial: "radial";
        }>;
        angle: z.ZodDefault<z.ZodNumber>;
        stops: z.ZodArray<z.ZodObject<{
          color: z.ZodString;
          at: z.ZodNumber;
        }, z.core.$strict>>;
      }, z.core.$strict>>;
      shadows: z.ZodOptional<z.ZodArray<z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodDefault<z.ZodNumber>;
        color: z.ZodString;
        inset: z.ZodOptional<z.ZodBoolean>;
      }, z.core.$strict>>>;
      stroke: z.ZodOptional<z.ZodString>;
      strokeWidth: z.ZodOptional<z.ZodNumber>;
      strokeLinecap: z.ZodOptional<z.ZodEnum<{
        butt: "butt";
        round: "round";
        square: "square";
      }>>;
      fill: z.ZodOptional<z.ZodString>;
      fontStyle: z.ZodOptional<z.ZodEnum<{
        normal: "normal";
        italic: "italic";
      }>>;
      textDecoration: z.ZodOptional<z.ZodEnum<{
        underline: "underline";
        "line-through": "line-through";
      }>>;
      textTransform: z.ZodOptional<z.ZodEnum<{
        uppercase: "uppercase";
        lowercase: "lowercase";
        capitalize: "capitalize";
      }>>;
      verticalAlign: z.ZodOptional<z.ZodEnum<{
        top: "top";
        middle: "middle";
        bottom: "bottom";
      }>>;
      padding: z.ZodOptional<z.ZodNumber>;
      objectFit: z.ZodOptional<z.ZodEnum<{
        fill: "fill";
        cover: "cover";
        contain: "contain";
      }>>;
      objectPosition: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
      filter: z.ZodOptional<z.ZodObject<{
        blur: z.ZodOptional<z.ZodNumber>;
        brightness: z.ZodOptional<z.ZodNumber>;
        contrast: z.ZodOptional<z.ZodNumber>;
        saturate: z.ZodOptional<z.ZodNumber>;
        grayscale: z.ZodOptional<z.ZodNumber>;
      }, z.core.$strict>>;
      backdropBlur: z.ZodOptional<z.ZodNumber>;
      blendMode: z.ZodOptional<z.ZodEnum<{
        color: "color";
        multiply: "multiply";
        screen: "screen";
        overlay: "overlay";
        darken: "darken";
        lighten: "lighten";
        "color-dodge": "color-dodge";
        "color-burn": "color-burn";
        "hard-light": "hard-light";
        "soft-light": "soft-light";
        difference: "difference";
        exclusion: "exclusion";
        hue: "hue";
        saturation: "saturation";
        luminosity: "luminosity";
      }>>;
      outline: z.ZodOptional<z.ZodObject<{
        width: z.ZodNumber;
        color: z.ZodString;
        style: z.ZodDefault<z.ZodEnum<{
          solid: "solid";
          dashed: "dashed";
          dotted: "dotted";
        }>>;
        offset: z.ZodDefault<z.ZodNumber>;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
    parentId: z.ZodOptional<z.ZodString>;
    locked: z.ZodOptional<z.ZodLiteral<true>>;
    hidden: z.ZodOptional<z.ZodLiteral<true>>;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"rect">;
    behavior: z.ZodOptional<z.ZodObject<{
      version: z.ZodLiteral<1>;
      preset: z.ZodEnum<{
        magnetic: "magnetic";
        hoverLift: "hoverLift";
        press: "press";
        dragX: "dragX";
        dragY: "dragY";
      }>;
      durationMs: z.ZodDefault<z.ZodNumber>;
      engagedScale: z.ZodDefault<z.ZodNumber>;
      pressedScale: z.ZodDefault<z.ZodNumber>;
      radiusPx: z.ZodDefault<z.ZodNumber>;
      maxTravelPx: z.ZodDefault<z.ZodNumber>;
      returnMs: z.ZodDefault<z.ZodNumber>;
      thresholdPx: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strict>>;
    id: z.ZodString;
    name: z.ZodString;
    frame: z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      width: z.ZodNumber;
      height: z.ZodNumber;
      rotation: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    style: z.ZodDefault<z.ZodObject<{
      effects: z.ZodOptional<z.ZodObject<{
        polygonMix: z.ZodOptional<z.ZodTuple<[z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>], null>>;
        gradientMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
          angle: z.ZodNumber;
          stops: z.ZodArray<z.ZodObject<{
            at: z.ZodNumber;
            color: z.ZodString;
          }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
          angle: z.ZodNumber;
          stops: z.ZodArray<z.ZodObject<{
            at: z.ZodNumber;
            color: z.ZodString;
          }, z.core.$strict>>;
        }, z.core.$strict>], null>>;
        shadowMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
          x: z.ZodNumber;
          y: z.ZodNumber;
          blur: z.ZodNumber;
          spread: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
          x: z.ZodNumber;
          y: z.ZodNumber;
          blur: z.ZodNumber;
          spread: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>], null>>;
        gradientText: z.ZodOptional<z.ZodBoolean>;
      }, z.core.$strict>>;
      backgroundColor: z.ZodOptional<z.ZodString>;
      color: z.ZodOptional<z.ZodString>;
      borderRadius: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
      opacity: z.ZodOptional<z.ZodNumber>;
      fontSize: z.ZodOptional<z.ZodNumber>;
      fontWeight: z.ZodOptional<z.ZodNumber>;
      fontFamily: z.ZodOptional<z.ZodEnum<{
        system: "system";
        humanist: "humanist";
        geometric: "geometric";
        rounded: "rounded";
        serif: "serif";
        mono: "mono";
      }>>;
      letterSpacing: z.ZodOptional<z.ZodNumber>;
      lineHeight: z.ZodOptional<z.ZodNumber>;
      textAlign: z.ZodOptional<z.ZodEnum<{
        left: "left";
        center: "center";
        right: "right";
      }>>;
      borderWidth: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
      borderColor: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodTuple<[z.ZodString, z.ZodString, z.ZodString, z.ZodString], null>]>>;
      borderStyle: z.ZodOptional<z.ZodEnum<{
        solid: "solid";
        dashed: "dashed";
        dotted: "dotted";
      }>>;
      gradient: z.ZodOptional<z.ZodObject<{
        type: z.ZodEnum<{
          linear: "linear";
          radial: "radial";
        }>;
        angle: z.ZodDefault<z.ZodNumber>;
        stops: z.ZodArray<z.ZodObject<{
          color: z.ZodString;
          at: z.ZodNumber;
        }, z.core.$strict>>;
      }, z.core.$strict>>;
      shadows: z.ZodOptional<z.ZodArray<z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodDefault<z.ZodNumber>;
        color: z.ZodString;
        inset: z.ZodOptional<z.ZodBoolean>;
      }, z.core.$strict>>>;
      stroke: z.ZodOptional<z.ZodString>;
      strokeWidth: z.ZodOptional<z.ZodNumber>;
      strokeLinecap: z.ZodOptional<z.ZodEnum<{
        butt: "butt";
        round: "round";
        square: "square";
      }>>;
      fill: z.ZodOptional<z.ZodString>;
      fontStyle: z.ZodOptional<z.ZodEnum<{
        normal: "normal";
        italic: "italic";
      }>>;
      textDecoration: z.ZodOptional<z.ZodEnum<{
        underline: "underline";
        "line-through": "line-through";
      }>>;
      textTransform: z.ZodOptional<z.ZodEnum<{
        uppercase: "uppercase";
        lowercase: "lowercase";
        capitalize: "capitalize";
      }>>;
      verticalAlign: z.ZodOptional<z.ZodEnum<{
        top: "top";
        middle: "middle";
        bottom: "bottom";
      }>>;
      padding: z.ZodOptional<z.ZodNumber>;
      objectFit: z.ZodOptional<z.ZodEnum<{
        fill: "fill";
        cover: "cover";
        contain: "contain";
      }>>;
      objectPosition: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
      filter: z.ZodOptional<z.ZodObject<{
        blur: z.ZodOptional<z.ZodNumber>;
        brightness: z.ZodOptional<z.ZodNumber>;
        contrast: z.ZodOptional<z.ZodNumber>;
        saturate: z.ZodOptional<z.ZodNumber>;
        grayscale: z.ZodOptional<z.ZodNumber>;
      }, z.core.$strict>>;
      backdropBlur: z.ZodOptional<z.ZodNumber>;
      blendMode: z.ZodOptional<z.ZodEnum<{
        color: "color";
        multiply: "multiply";
        screen: "screen";
        overlay: "overlay";
        darken: "darken";
        lighten: "lighten";
        "color-dodge": "color-dodge";
        "color-burn": "color-burn";
        "hard-light": "hard-light";
        "soft-light": "soft-light";
        difference: "difference";
        exclusion: "exclusion";
        hue: "hue";
        saturation: "saturation";
        luminosity: "luminosity";
      }>>;
      outline: z.ZodOptional<z.ZodObject<{
        width: z.ZodNumber;
        color: z.ZodString;
        style: z.ZodDefault<z.ZodEnum<{
          solid: "solid";
          dashed: "dashed";
          dotted: "dotted";
        }>>;
        offset: z.ZodDefault<z.ZodNumber>;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
    parentId: z.ZodOptional<z.ZodString>;
    locked: z.ZodOptional<z.ZodLiteral<true>>;
    hidden: z.ZodOptional<z.ZodLiteral<true>>;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"ellipse">;
    behavior: z.ZodOptional<z.ZodObject<{
      version: z.ZodLiteral<1>;
      preset: z.ZodEnum<{
        magnetic: "magnetic";
        hoverLift: "hoverLift";
        press: "press";
        dragX: "dragX";
        dragY: "dragY";
      }>;
      durationMs: z.ZodDefault<z.ZodNumber>;
      engagedScale: z.ZodDefault<z.ZodNumber>;
      pressedScale: z.ZodDefault<z.ZodNumber>;
      radiusPx: z.ZodDefault<z.ZodNumber>;
      maxTravelPx: z.ZodDefault<z.ZodNumber>;
      returnMs: z.ZodDefault<z.ZodNumber>;
      thresholdPx: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strict>>;
    id: z.ZodString;
    name: z.ZodString;
    frame: z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      width: z.ZodNumber;
      height: z.ZodNumber;
      rotation: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    style: z.ZodDefault<z.ZodObject<{
      effects: z.ZodOptional<z.ZodObject<{
        polygonMix: z.ZodOptional<z.ZodTuple<[z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>], null>>;
        gradientMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
          angle: z.ZodNumber;
          stops: z.ZodArray<z.ZodObject<{
            at: z.ZodNumber;
            color: z.ZodString;
          }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
          angle: z.ZodNumber;
          stops: z.ZodArray<z.ZodObject<{
            at: z.ZodNumber;
            color: z.ZodString;
          }, z.core.$strict>>;
        }, z.core.$strict>], null>>;
        shadowMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
          x: z.ZodNumber;
          y: z.ZodNumber;
          blur: z.ZodNumber;
          spread: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
          x: z.ZodNumber;
          y: z.ZodNumber;
          blur: z.ZodNumber;
          spread: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>], null>>;
        gradientText: z.ZodOptional<z.ZodBoolean>;
      }, z.core.$strict>>;
      backgroundColor: z.ZodOptional<z.ZodString>;
      color: z.ZodOptional<z.ZodString>;
      borderRadius: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
      opacity: z.ZodOptional<z.ZodNumber>;
      fontSize: z.ZodOptional<z.ZodNumber>;
      fontWeight: z.ZodOptional<z.ZodNumber>;
      fontFamily: z.ZodOptional<z.ZodEnum<{
        system: "system";
        humanist: "humanist";
        geometric: "geometric";
        rounded: "rounded";
        serif: "serif";
        mono: "mono";
      }>>;
      letterSpacing: z.ZodOptional<z.ZodNumber>;
      lineHeight: z.ZodOptional<z.ZodNumber>;
      textAlign: z.ZodOptional<z.ZodEnum<{
        left: "left";
        center: "center";
        right: "right";
      }>>;
      borderWidth: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
      borderColor: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodTuple<[z.ZodString, z.ZodString, z.ZodString, z.ZodString], null>]>>;
      borderStyle: z.ZodOptional<z.ZodEnum<{
        solid: "solid";
        dashed: "dashed";
        dotted: "dotted";
      }>>;
      gradient: z.ZodOptional<z.ZodObject<{
        type: z.ZodEnum<{
          linear: "linear";
          radial: "radial";
        }>;
        angle: z.ZodDefault<z.ZodNumber>;
        stops: z.ZodArray<z.ZodObject<{
          color: z.ZodString;
          at: z.ZodNumber;
        }, z.core.$strict>>;
      }, z.core.$strict>>;
      shadows: z.ZodOptional<z.ZodArray<z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodDefault<z.ZodNumber>;
        color: z.ZodString;
        inset: z.ZodOptional<z.ZodBoolean>;
      }, z.core.$strict>>>;
      stroke: z.ZodOptional<z.ZodString>;
      strokeWidth: z.ZodOptional<z.ZodNumber>;
      strokeLinecap: z.ZodOptional<z.ZodEnum<{
        butt: "butt";
        round: "round";
        square: "square";
      }>>;
      fill: z.ZodOptional<z.ZodString>;
      fontStyle: z.ZodOptional<z.ZodEnum<{
        normal: "normal";
        italic: "italic";
      }>>;
      textDecoration: z.ZodOptional<z.ZodEnum<{
        underline: "underline";
        "line-through": "line-through";
      }>>;
      textTransform: z.ZodOptional<z.ZodEnum<{
        uppercase: "uppercase";
        lowercase: "lowercase";
        capitalize: "capitalize";
      }>>;
      verticalAlign: z.ZodOptional<z.ZodEnum<{
        top: "top";
        middle: "middle";
        bottom: "bottom";
      }>>;
      padding: z.ZodOptional<z.ZodNumber>;
      objectFit: z.ZodOptional<z.ZodEnum<{
        fill: "fill";
        cover: "cover";
        contain: "contain";
      }>>;
      objectPosition: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
      filter: z.ZodOptional<z.ZodObject<{
        blur: z.ZodOptional<z.ZodNumber>;
        brightness: z.ZodOptional<z.ZodNumber>;
        contrast: z.ZodOptional<z.ZodNumber>;
        saturate: z.ZodOptional<z.ZodNumber>;
        grayscale: z.ZodOptional<z.ZodNumber>;
      }, z.core.$strict>>;
      backdropBlur: z.ZodOptional<z.ZodNumber>;
      blendMode: z.ZodOptional<z.ZodEnum<{
        color: "color";
        multiply: "multiply";
        screen: "screen";
        overlay: "overlay";
        darken: "darken";
        lighten: "lighten";
        "color-dodge": "color-dodge";
        "color-burn": "color-burn";
        "hard-light": "hard-light";
        "soft-light": "soft-light";
        difference: "difference";
        exclusion: "exclusion";
        hue: "hue";
        saturation: "saturation";
        luminosity: "luminosity";
      }>>;
      outline: z.ZodOptional<z.ZodObject<{
        width: z.ZodNumber;
        color: z.ZodString;
        style: z.ZodDefault<z.ZodEnum<{
          solid: "solid";
          dashed: "dashed";
          dotted: "dotted";
        }>>;
        offset: z.ZodDefault<z.ZodNumber>;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
    parentId: z.ZodOptional<z.ZodString>;
    locked: z.ZodOptional<z.ZodLiteral<true>>;
    hidden: z.ZodOptional<z.ZodLiteral<true>>;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"group">;
    behavior: z.ZodOptional<z.ZodObject<{
      version: z.ZodLiteral<1>;
      preset: z.ZodEnum<{
        magnetic: "magnetic";
        hoverLift: "hoverLift";
        press: "press";
        dragX: "dragX";
        dragY: "dragY";
      }>;
      durationMs: z.ZodDefault<z.ZodNumber>;
      engagedScale: z.ZodDefault<z.ZodNumber>;
      pressedScale: z.ZodDefault<z.ZodNumber>;
      radiusPx: z.ZodDefault<z.ZodNumber>;
      maxTravelPx: z.ZodDefault<z.ZodNumber>;
      returnMs: z.ZodDefault<z.ZodNumber>;
      thresholdPx: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strict>>;
    id: z.ZodString;
    name: z.ZodString;
    frame: z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      width: z.ZodNumber;
      height: z.ZodNumber;
      rotation: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    style: z.ZodDefault<z.ZodObject<{
      effects: z.ZodOptional<z.ZodObject<{
        polygonMix: z.ZodOptional<z.ZodTuple<[z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>], null>>;
        gradientMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
          angle: z.ZodNumber;
          stops: z.ZodArray<z.ZodObject<{
            at: z.ZodNumber;
            color: z.ZodString;
          }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
          angle: z.ZodNumber;
          stops: z.ZodArray<z.ZodObject<{
            at: z.ZodNumber;
            color: z.ZodString;
          }, z.core.$strict>>;
        }, z.core.$strict>], null>>;
        shadowMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
          x: z.ZodNumber;
          y: z.ZodNumber;
          blur: z.ZodNumber;
          spread: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
          x: z.ZodNumber;
          y: z.ZodNumber;
          blur: z.ZodNumber;
          spread: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>], null>>;
        gradientText: z.ZodOptional<z.ZodBoolean>;
      }, z.core.$strict>>;
      backgroundColor: z.ZodOptional<z.ZodString>;
      color: z.ZodOptional<z.ZodString>;
      borderRadius: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
      opacity: z.ZodOptional<z.ZodNumber>;
      fontSize: z.ZodOptional<z.ZodNumber>;
      fontWeight: z.ZodOptional<z.ZodNumber>;
      fontFamily: z.ZodOptional<z.ZodEnum<{
        system: "system";
        humanist: "humanist";
        geometric: "geometric";
        rounded: "rounded";
        serif: "serif";
        mono: "mono";
      }>>;
      letterSpacing: z.ZodOptional<z.ZodNumber>;
      lineHeight: z.ZodOptional<z.ZodNumber>;
      textAlign: z.ZodOptional<z.ZodEnum<{
        left: "left";
        center: "center";
        right: "right";
      }>>;
      borderWidth: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
      borderColor: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodTuple<[z.ZodString, z.ZodString, z.ZodString, z.ZodString], null>]>>;
      borderStyle: z.ZodOptional<z.ZodEnum<{
        solid: "solid";
        dashed: "dashed";
        dotted: "dotted";
      }>>;
      gradient: z.ZodOptional<z.ZodObject<{
        type: z.ZodEnum<{
          linear: "linear";
          radial: "radial";
        }>;
        angle: z.ZodDefault<z.ZodNumber>;
        stops: z.ZodArray<z.ZodObject<{
          color: z.ZodString;
          at: z.ZodNumber;
        }, z.core.$strict>>;
      }, z.core.$strict>>;
      shadows: z.ZodOptional<z.ZodArray<z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodDefault<z.ZodNumber>;
        color: z.ZodString;
        inset: z.ZodOptional<z.ZodBoolean>;
      }, z.core.$strict>>>;
      stroke: z.ZodOptional<z.ZodString>;
      strokeWidth: z.ZodOptional<z.ZodNumber>;
      strokeLinecap: z.ZodOptional<z.ZodEnum<{
        butt: "butt";
        round: "round";
        square: "square";
      }>>;
      fill: z.ZodOptional<z.ZodString>;
      fontStyle: z.ZodOptional<z.ZodEnum<{
        normal: "normal";
        italic: "italic";
      }>>;
      textDecoration: z.ZodOptional<z.ZodEnum<{
        underline: "underline";
        "line-through": "line-through";
      }>>;
      textTransform: z.ZodOptional<z.ZodEnum<{
        uppercase: "uppercase";
        lowercase: "lowercase";
        capitalize: "capitalize";
      }>>;
      verticalAlign: z.ZodOptional<z.ZodEnum<{
        top: "top";
        middle: "middle";
        bottom: "bottom";
      }>>;
      padding: z.ZodOptional<z.ZodNumber>;
      objectFit: z.ZodOptional<z.ZodEnum<{
        fill: "fill";
        cover: "cover";
        contain: "contain";
      }>>;
      objectPosition: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
      filter: z.ZodOptional<z.ZodObject<{
        blur: z.ZodOptional<z.ZodNumber>;
        brightness: z.ZodOptional<z.ZodNumber>;
        contrast: z.ZodOptional<z.ZodNumber>;
        saturate: z.ZodOptional<z.ZodNumber>;
        grayscale: z.ZodOptional<z.ZodNumber>;
      }, z.core.$strict>>;
      backdropBlur: z.ZodOptional<z.ZodNumber>;
      blendMode: z.ZodOptional<z.ZodEnum<{
        color: "color";
        multiply: "multiply";
        screen: "screen";
        overlay: "overlay";
        darken: "darken";
        lighten: "lighten";
        "color-dodge": "color-dodge";
        "color-burn": "color-burn";
        "hard-light": "hard-light";
        "soft-light": "soft-light";
        difference: "difference";
        exclusion: "exclusion";
        hue: "hue";
        saturation: "saturation";
        luminosity: "luminosity";
      }>>;
      outline: z.ZodOptional<z.ZodObject<{
        width: z.ZodNumber;
        color: z.ZodString;
        style: z.ZodDefault<z.ZodEnum<{
          solid: "solid";
          dashed: "dashed";
          dotted: "dotted";
        }>>;
        offset: z.ZodDefault<z.ZodNumber>;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
    parentId: z.ZodOptional<z.ZodString>;
    locked: z.ZodOptional<z.ZodLiteral<true>>;
    hidden: z.ZodOptional<z.ZodLiteral<true>>;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"path">;
    d: z.ZodString;
    viewBox: z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>;
    behavior: z.ZodOptional<z.ZodObject<{
      version: z.ZodLiteral<1>;
      preset: z.ZodEnum<{
        magnetic: "magnetic";
        hoverLift: "hoverLift";
        press: "press";
        dragX: "dragX";
        dragY: "dragY";
      }>;
      durationMs: z.ZodDefault<z.ZodNumber>;
      engagedScale: z.ZodDefault<z.ZodNumber>;
      pressedScale: z.ZodDefault<z.ZodNumber>;
      radiusPx: z.ZodDefault<z.ZodNumber>;
      maxTravelPx: z.ZodDefault<z.ZodNumber>;
      returnMs: z.ZodDefault<z.ZodNumber>;
      thresholdPx: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strict>>;
    id: z.ZodString;
    name: z.ZodString;
    frame: z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      width: z.ZodNumber;
      height: z.ZodNumber;
      rotation: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    style: z.ZodDefault<z.ZodObject<{
      effects: z.ZodOptional<z.ZodObject<{
        polygonMix: z.ZodOptional<z.ZodTuple<[z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>], null>>;
        gradientMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
          angle: z.ZodNumber;
          stops: z.ZodArray<z.ZodObject<{
            at: z.ZodNumber;
            color: z.ZodString;
          }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
          angle: z.ZodNumber;
          stops: z.ZodArray<z.ZodObject<{
            at: z.ZodNumber;
            color: z.ZodString;
          }, z.core.$strict>>;
        }, z.core.$strict>], null>>;
        shadowMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
          x: z.ZodNumber;
          y: z.ZodNumber;
          blur: z.ZodNumber;
          spread: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
          x: z.ZodNumber;
          y: z.ZodNumber;
          blur: z.ZodNumber;
          spread: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>], null>>;
        gradientText: z.ZodOptional<z.ZodBoolean>;
      }, z.core.$strict>>;
      backgroundColor: z.ZodOptional<z.ZodString>;
      color: z.ZodOptional<z.ZodString>;
      borderRadius: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
      opacity: z.ZodOptional<z.ZodNumber>;
      fontSize: z.ZodOptional<z.ZodNumber>;
      fontWeight: z.ZodOptional<z.ZodNumber>;
      fontFamily: z.ZodOptional<z.ZodEnum<{
        system: "system";
        humanist: "humanist";
        geometric: "geometric";
        rounded: "rounded";
        serif: "serif";
        mono: "mono";
      }>>;
      letterSpacing: z.ZodOptional<z.ZodNumber>;
      lineHeight: z.ZodOptional<z.ZodNumber>;
      textAlign: z.ZodOptional<z.ZodEnum<{
        left: "left";
        center: "center";
        right: "right";
      }>>;
      borderWidth: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
      borderColor: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodTuple<[z.ZodString, z.ZodString, z.ZodString, z.ZodString], null>]>>;
      borderStyle: z.ZodOptional<z.ZodEnum<{
        solid: "solid";
        dashed: "dashed";
        dotted: "dotted";
      }>>;
      gradient: z.ZodOptional<z.ZodObject<{
        type: z.ZodEnum<{
          linear: "linear";
          radial: "radial";
        }>;
        angle: z.ZodDefault<z.ZodNumber>;
        stops: z.ZodArray<z.ZodObject<{
          color: z.ZodString;
          at: z.ZodNumber;
        }, z.core.$strict>>;
      }, z.core.$strict>>;
      shadows: z.ZodOptional<z.ZodArray<z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodDefault<z.ZodNumber>;
        color: z.ZodString;
        inset: z.ZodOptional<z.ZodBoolean>;
      }, z.core.$strict>>>;
      stroke: z.ZodOptional<z.ZodString>;
      strokeWidth: z.ZodOptional<z.ZodNumber>;
      strokeLinecap: z.ZodOptional<z.ZodEnum<{
        butt: "butt";
        round: "round";
        square: "square";
      }>>;
      fill: z.ZodOptional<z.ZodString>;
      fontStyle: z.ZodOptional<z.ZodEnum<{
        normal: "normal";
        italic: "italic";
      }>>;
      textDecoration: z.ZodOptional<z.ZodEnum<{
        underline: "underline";
        "line-through": "line-through";
      }>>;
      textTransform: z.ZodOptional<z.ZodEnum<{
        uppercase: "uppercase";
        lowercase: "lowercase";
        capitalize: "capitalize";
      }>>;
      verticalAlign: z.ZodOptional<z.ZodEnum<{
        top: "top";
        middle: "middle";
        bottom: "bottom";
      }>>;
      padding: z.ZodOptional<z.ZodNumber>;
      objectFit: z.ZodOptional<z.ZodEnum<{
        fill: "fill";
        cover: "cover";
        contain: "contain";
      }>>;
      objectPosition: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
      filter: z.ZodOptional<z.ZodObject<{
        blur: z.ZodOptional<z.ZodNumber>;
        brightness: z.ZodOptional<z.ZodNumber>;
        contrast: z.ZodOptional<z.ZodNumber>;
        saturate: z.ZodOptional<z.ZodNumber>;
        grayscale: z.ZodOptional<z.ZodNumber>;
      }, z.core.$strict>>;
      backdropBlur: z.ZodOptional<z.ZodNumber>;
      blendMode: z.ZodOptional<z.ZodEnum<{
        color: "color";
        multiply: "multiply";
        screen: "screen";
        overlay: "overlay";
        darken: "darken";
        lighten: "lighten";
        "color-dodge": "color-dodge";
        "color-burn": "color-burn";
        "hard-light": "hard-light";
        "soft-light": "soft-light";
        difference: "difference";
        exclusion: "exclusion";
        hue: "hue";
        saturation: "saturation";
        luminosity: "luminosity";
      }>>;
      outline: z.ZodOptional<z.ZodObject<{
        width: z.ZodNumber;
        color: z.ZodString;
        style: z.ZodDefault<z.ZodEnum<{
          solid: "solid";
          dashed: "dashed";
          dotted: "dotted";
        }>>;
        offset: z.ZodDefault<z.ZodNumber>;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
    parentId: z.ZodOptional<z.ZodString>;
    locked: z.ZodOptional<z.ZodLiteral<true>>;
    hidden: z.ZodOptional<z.ZodLiteral<true>>;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"image">;
    src: z.ZodString;
    alt: z.ZodString;
    behavior: z.ZodOptional<z.ZodObject<{
      version: z.ZodLiteral<1>;
      preset: z.ZodEnum<{
        magnetic: "magnetic";
        hoverLift: "hoverLift";
        press: "press";
        dragX: "dragX";
        dragY: "dragY";
      }>;
      durationMs: z.ZodDefault<z.ZodNumber>;
      engagedScale: z.ZodDefault<z.ZodNumber>;
      pressedScale: z.ZodDefault<z.ZodNumber>;
      radiusPx: z.ZodDefault<z.ZodNumber>;
      maxTravelPx: z.ZodDefault<z.ZodNumber>;
      returnMs: z.ZodDefault<z.ZodNumber>;
      thresholdPx: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strict>>;
    id: z.ZodString;
    name: z.ZodString;
    frame: z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      width: z.ZodNumber;
      height: z.ZodNumber;
      rotation: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    style: z.ZodDefault<z.ZodObject<{
      effects: z.ZodOptional<z.ZodObject<{
        polygonMix: z.ZodOptional<z.ZodTuple<[z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>], null>>;
        gradientMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
          angle: z.ZodNumber;
          stops: z.ZodArray<z.ZodObject<{
            at: z.ZodNumber;
            color: z.ZodString;
          }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
          angle: z.ZodNumber;
          stops: z.ZodArray<z.ZodObject<{
            at: z.ZodNumber;
            color: z.ZodString;
          }, z.core.$strict>>;
        }, z.core.$strict>], null>>;
        shadowMix: z.ZodOptional<z.ZodTuple<[z.ZodObject<{
          x: z.ZodNumber;
          y: z.ZodNumber;
          blur: z.ZodNumber;
          spread: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
          x: z.ZodNumber;
          y: z.ZodNumber;
          blur: z.ZodNumber;
          spread: z.ZodNumber;
          color: z.ZodString;
        }, z.core.$strict>], null>>;
        gradientText: z.ZodOptional<z.ZodBoolean>;
      }, z.core.$strict>>;
      backgroundColor: z.ZodOptional<z.ZodString>;
      color: z.ZodOptional<z.ZodString>;
      borderRadius: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
      opacity: z.ZodOptional<z.ZodNumber>;
      fontSize: z.ZodOptional<z.ZodNumber>;
      fontWeight: z.ZodOptional<z.ZodNumber>;
      fontFamily: z.ZodOptional<z.ZodEnum<{
        system: "system";
        humanist: "humanist";
        geometric: "geometric";
        rounded: "rounded";
        serif: "serif";
        mono: "mono";
      }>>;
      letterSpacing: z.ZodOptional<z.ZodNumber>;
      lineHeight: z.ZodOptional<z.ZodNumber>;
      textAlign: z.ZodOptional<z.ZodEnum<{
        left: "left";
        center: "center";
        right: "right";
      }>>;
      borderWidth: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>]>>;
      borderColor: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodTuple<[z.ZodString, z.ZodString, z.ZodString, z.ZodString], null>]>>;
      borderStyle: z.ZodOptional<z.ZodEnum<{
        solid: "solid";
        dashed: "dashed";
        dotted: "dotted";
      }>>;
      gradient: z.ZodOptional<z.ZodObject<{
        type: z.ZodEnum<{
          linear: "linear";
          radial: "radial";
        }>;
        angle: z.ZodDefault<z.ZodNumber>;
        stops: z.ZodArray<z.ZodObject<{
          color: z.ZodString;
          at: z.ZodNumber;
        }, z.core.$strict>>;
      }, z.core.$strict>>;
      shadows: z.ZodOptional<z.ZodArray<z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        blur: z.ZodNumber;
        spread: z.ZodDefault<z.ZodNumber>;
        color: z.ZodString;
        inset: z.ZodOptional<z.ZodBoolean>;
      }, z.core.$strict>>>;
      stroke: z.ZodOptional<z.ZodString>;
      strokeWidth: z.ZodOptional<z.ZodNumber>;
      strokeLinecap: z.ZodOptional<z.ZodEnum<{
        butt: "butt";
        round: "round";
        square: "square";
      }>>;
      fill: z.ZodOptional<z.ZodString>;
      fontStyle: z.ZodOptional<z.ZodEnum<{
        normal: "normal";
        italic: "italic";
      }>>;
      textDecoration: z.ZodOptional<z.ZodEnum<{
        underline: "underline";
        "line-through": "line-through";
      }>>;
      textTransform: z.ZodOptional<z.ZodEnum<{
        uppercase: "uppercase";
        lowercase: "lowercase";
        capitalize: "capitalize";
      }>>;
      verticalAlign: z.ZodOptional<z.ZodEnum<{
        top: "top";
        middle: "middle";
        bottom: "bottom";
      }>>;
      padding: z.ZodOptional<z.ZodNumber>;
      objectFit: z.ZodOptional<z.ZodEnum<{
        fill: "fill";
        cover: "cover";
        contain: "contain";
      }>>;
      objectPosition: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
      filter: z.ZodOptional<z.ZodObject<{
        blur: z.ZodOptional<z.ZodNumber>;
        brightness: z.ZodOptional<z.ZodNumber>;
        contrast: z.ZodOptional<z.ZodNumber>;
        saturate: z.ZodOptional<z.ZodNumber>;
        grayscale: z.ZodOptional<z.ZodNumber>;
      }, z.core.$strict>>;
      backdropBlur: z.ZodOptional<z.ZodNumber>;
      blendMode: z.ZodOptional<z.ZodEnum<{
        color: "color";
        multiply: "multiply";
        screen: "screen";
        overlay: "overlay";
        darken: "darken";
        lighten: "lighten";
        "color-dodge": "color-dodge";
        "color-burn": "color-burn";
        "hard-light": "hard-light";
        "soft-light": "soft-light";
        difference: "difference";
        exclusion: "exclusion";
        hue: "hue";
        saturation: "saturation";
        luminosity: "luminosity";
      }>>;
      outline: z.ZodOptional<z.ZodObject<{
        width: z.ZodNumber;
        color: z.ZodString;
        style: z.ZodDefault<z.ZodEnum<{
          solid: "solid";
          dashed: "dashed";
          dotted: "dotted";
        }>>;
        offset: z.ZodDefault<z.ZodNumber>;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
    parentId: z.ZodOptional<z.ZodString>;
    locked: z.ZodOptional<z.ZodLiteral<true>>;
    hidden: z.ZodOptional<z.ZodLiteral<true>>;
  }, z.core.$strict>], "type">>;
  timelines: z.ZodArray<z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    trigger: z.ZodDiscriminatedUnion<[z.ZodObject<{
      type: z.ZodLiteral<"load">;
    }, z.core.$strict>, z.ZodObject<{
      type: z.ZodLiteral<"hover">;
      target: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
      type: z.ZodLiteral<"click">;
      target: z.ZodString;
      action: z.ZodDefault<z.ZodEnum<{
        toggle: "toggle";
        restart: "restart";
      }>>;
    }, z.core.$strict>, z.ZodObject<{
      type: z.ZodLiteral<"scroll">;
      target: z.ZodString;
      start: z.ZodDefault<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
      end: z.ZodDefault<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
    }, z.core.$strict>, z.ZodObject<{
      type: z.ZodLiteral<"view">;
      target: z.ZodString;
      inset: z.ZodDefault<z.ZodNumber>;
      once: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strict>, z.ZodObject<{
      type: z.ZodLiteral<"pin">;
      length: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strict>], "type">;
    playback: z.ZodOptional<z.ZodObject<{
      plays: z.ZodDefault<z.ZodNumber>;
      direction: z.ZodDefault<z.ZodEnum<{
        normal: "normal";
        alternate: "alternate";
      }>>;
      gapMs: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strict>>;
    tracks: z.ZodArray<z.ZodObject<{
      id: z.ZodString;
      target: z.ZodString;
      property: z.ZodEnum<{
        blur: "blur";
        x: "x";
        y: "y";
        maskRadius: "maskRadius";
        maskX: "maskX";
        maskY: "maskY";
        wipe: "wipe";
        borderRadius: "borderRadius";
        strokeWidth: "strokeWidth";
        contrast: "contrast";
        polygonMix: "polygonMix";
        gradientMix: "gradientMix";
        shadowMix: "shadowMix";
        opacity: "opacity";
        scale: "scale";
        rotate: "rotate";
        backgroundColor: "backgroundColor";
        draw: "draw";
        shape: "shape";
        brightness: "brightness";
        saturate: "saturate";
        grayscale: "grayscale";
        along: "along";
      }>;
      keyframes: z.ZodArray<z.ZodObject<{
        t: z.ZodNumber;
        v: z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodString]>;
        ease: z.ZodOptional<z.ZodUnion<readonly [z.ZodEnum<{
          easeIn: "easeIn";
          easeOut: "easeOut";
          easeInOut: "easeInOut";
          linear: "linear";
        }>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
          type: z.ZodLiteral<"spring">;
          stiffness: z.ZodNumber;
          damping: z.ZodNumber;
          mass: z.ZodNumber;
        }, z.core.$strict>]>>;
      }, z.core.$strict>>;
      stagger: z.ZodOptional<z.ZodObject<{
        each: z.ZodNumber;
        from: z.ZodEnum<{
          center: "center";
          first: "first";
          last: "last";
        }>;
        by: z.ZodOptional<z.ZodEnum<{
          letter: "letter";
          word: "word";
          line: "line";
        }>>;
      }, z.core.$strict>>;
      path: z.ZodOptional<z.ZodObject<{
        target: z.ZodString;
        orient: z.ZodDefault<z.ZodBoolean>;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
    markers: z.ZodDefault<z.ZodArray<z.ZodObject<{
      id: z.ZodString;
      t: z.ZodNumber;
      label: z.ZodString;
    }, z.core.$strict>>>;
  }, z.core.$strict>>;
  extensions: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, z.core.$strict>;
type Ease = z.infer<typeof EaseSchema>;
type SpringEase = z.infer<typeof SpringSchema>;
type Stagger = z.infer<typeof StaggerSchema>;
type Trigger = z.infer<typeof TriggerSchema>;
type Keyframe = z.infer<typeof KeyframeSchema>;
type Track = z.infer<typeof TrackSchema>;
type Timeline = z.infer<typeof TimelineSchema>;
type Marker = z.infer<typeof MarkerSchema>;
type MotionElement = z.infer<typeof ElementSchema>;
type Project = z.infer<typeof ProjectSchema>;
/** Input shape before defaults are applied (e.g. element style may be omitted). */
type ProjectInput = z.input<typeof ProjectSchema>;
declare const input: z.ZodObject<{
  atMs: z.ZodNumber;
  vx: z.ZodNumber;
  vy: z.ZodNumber;
}, z.core.$strict>;
/** Convert ordered R10 pointer recordings to bounded velocity impulses. */
export declare function recordedReleases(events: Input[]): {
  atMs: number;
  vx: number;
  vy: number;
}[];
type Release = z.infer<typeof input>;
export declare const SimulationSchema: z.ZodObject<{
  version: z.ZodLiteral<1>;
  units: z.ZodDefault<z.ZodLiteral<"css-px/s">>;
  stepHz: z.ZodDefault<z.ZodLiteral<120>>;
  kind: z.ZodEnum<{
    spring: "spring";
    bounce: "bounce";
    inertia: "inertia";
    orbit: "orbit";
    wave: "wave";
    noise: "noise";
    confetti: "confetti";
  }>;
  seed: z.ZodNumber;
  durationMs: z.ZodNumber;
  initial: z.ZodDefault<z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    vx: z.ZodNumber;
    vy: z.ZodNumber;
  }, z.core.$strict>>;
  floorY: z.ZodDefault<z.ZodNumber>;
  walls: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
  gravityY: z.ZodDefault<z.ZodNumber>;
  restitution: z.ZodDefault<z.ZodNumber>;
  damping: z.ZodOptional<z.ZodNumber>;
  force: z.ZodOptional<z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    strength: z.ZodNumber;
  }, z.core.$strict>>;
  radius: z.ZodDefault<z.ZodNumber>;
  periodMs: z.ZodDefault<z.ZodNumber>;
  count: z.ZodDefault<z.ZodNumber>;
  spread: z.ZodDefault<z.ZodNumber>;
  lifetimeMs: z.ZodDefault<z.ZodNumber>;
  spawnMs: z.ZodDefault<z.ZodNumber>;
  palette: z.ZodDefault<z.ZodArray<z.ZodString>>;
  recordedInputs: z.ZodDefault<z.ZodArray<z.ZodObject<{
    atMs: z.ZodNumber;
    vx: z.ZodNumber;
    vy: z.ZodNumber;
  }, z.core.$strict>>>;
}, z.core.$strict>;
type SimulationSpec = z.input<typeof SimulationSchema>;
type Body = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  opacity: number;
  id: string;
  color: string;
  ageMs: number;
};
export declare function createSimulation(spec: SimulationSpec): {
  sample(timeMs: number): Body[];
  replaceInputs(next: Release[]): void;
};
export declare function sampleSimulation(spec: SimulationSpec, timeMs: number, recordedInputs?: Release[]): Body[];
export declare const BakeSimulationSchema: z.ZodObject<{
  op: z.ZodLiteral<"bakeSimulation">;
  spec: z.ZodObject<{
    version: z.ZodLiteral<1>;
    units: z.ZodDefault<z.ZodLiteral<"css-px/s">>;
    stepHz: z.ZodDefault<z.ZodLiteral<120>>;
    kind: z.ZodEnum<{
      spring: "spring";
      bounce: "bounce";
      inertia: "inertia";
      orbit: "orbit";
      wave: "wave";
      noise: "noise";
      confetti: "confetti";
    }>;
    seed: z.ZodNumber;
    durationMs: z.ZodNumber;
    initial: z.ZodDefault<z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      vx: z.ZodNumber;
      vy: z.ZodNumber;
    }, z.core.$strict>>;
    floorY: z.ZodDefault<z.ZodNumber>;
    walls: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
    gravityY: z.ZodDefault<z.ZodNumber>;
    restitution: z.ZodDefault<z.ZodNumber>;
    damping: z.ZodOptional<z.ZodNumber>;
    force: z.ZodOptional<z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      strength: z.ZodNumber;
    }, z.core.$strict>>;
    radius: z.ZodDefault<z.ZodNumber>;
    periodMs: z.ZodDefault<z.ZodNumber>;
    count: z.ZodDefault<z.ZodNumber>;
    spread: z.ZodDefault<z.ZodNumber>;
    lifetimeMs: z.ZodDefault<z.ZodNumber>;
    spawnMs: z.ZodDefault<z.ZodNumber>;
    palette: z.ZodDefault<z.ZodArray<z.ZodString>>;
    recordedInputs: z.ZodDefault<z.ZodArray<z.ZodObject<{
      atMs: z.ZodNumber;
      vx: z.ZodNumber;
      vy: z.ZodNumber;
    }, z.core.$strict>>>;
  }, z.core.$strict>;
  id: z.ZodDefault<z.ZodString>;
  origin: z.ZodDefault<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
  quality: z.ZodDefault<z.ZodEnum<{
    standard: "standard";
    fine: "fine";
  }>>;
  keyBudget: z.ZodDefault<z.ZodNumber>;
}, z.core.$strict>;
export declare class SimulationError extends Error {
  readonly code: string;
  constructor(code: string, message: string);
}
export type SimulationReport = {
  layers: number;
  keys: number;
  bytes: number;
  positionError: number;
  opacityError: number;
  impacts: {
    target: string;
    timeMs: number;
    axis: "x" | "y";
  }[];
};
export declare function bakeSimulation(request: z.input<typeof BakeSimulationSchema>, signal?: {
  readonly aborted: boolean;
}): {
  elements: MotionElement[];
  timeline: Timeline;
  report: SimulationReport;
};
export declare const SequenceSchema: z.ZodObject<{
  version: z.ZodLiteral<1>;
  timelineId: z.ZodString;
  items: z.ZodArray<z.ZodUnknown>;
  playback: z.ZodOptional<z.ZodNullable<z.ZodObject<{
    plays: z.ZodDefault<z.ZodNumber>;
    direction: z.ZodDefault<z.ZodEnum<{
      normal: "normal";
      alternate: "alternate";
    }>>;
    gapMs: z.ZodDefault<z.ZodNumber>;
  }, z.core.$strict>>>;
}, z.core.$strict>;
type SequenceReport = {
  timelineId: string;
  placements: {
    id: string;
    name: string;
    startMs: number;
    endMs: number;
  }[];
  trackIds: string[];
  sourceMap: {
    itemId: string;
    trackId: string;
    fromMs: number[];
    toMs: number[];
  }[];
  durationMs: number;
};
type Failure = {
  code: string;
  message: string;
  path: string;
  suggestion: string;
  timelineId?: string;
  itemId?: string;
  trackId?: string;
  cycle?: string[];
};
type Result$1 = {
  ok: true;
  project: Project;
  sequence: SequenceReport;
  warnings: string[];
} | {
  ok: false;
  issues: Failure[];
};
/** Bake once. No rules, labels or group metadata enter the project file. */
export declare function compileSequence(input: Project, spec: unknown): Result$1;
export declare const OperationSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
  op: z.ZodLiteral<"bakeSimulation">;
  spec: z.ZodObject<{
    version: z.ZodLiteral<1>;
    units: z.ZodDefault<z.ZodLiteral<"css-px/s">>;
    stepHz: z.ZodDefault<z.ZodLiteral<120>>;
    kind: z.ZodEnum<{
      spring: "spring";
      bounce: "bounce";
      inertia: "inertia";
      orbit: "orbit";
      wave: "wave";
      noise: "noise";
      confetti: "confetti";
    }>;
    seed: z.ZodNumber;
    durationMs: z.ZodNumber;
    initial: z.ZodDefault<z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      vx: z.ZodNumber;
      vy: z.ZodNumber;
    }, z.core.$strict>>;
    floorY: z.ZodDefault<z.ZodNumber>;
    walls: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
    gravityY: z.ZodDefault<z.ZodNumber>;
    restitution: z.ZodDefault<z.ZodNumber>;
    damping: z.ZodOptional<z.ZodNumber>;
    force: z.ZodOptional<z.ZodObject<{
      x: z.ZodNumber;
      y: z.ZodNumber;
      strength: z.ZodNumber;
    }, z.core.$strict>>;
    radius: z.ZodDefault<z.ZodNumber>;
    periodMs: z.ZodDefault<z.ZodNumber>;
    count: z.ZodDefault<z.ZodNumber>;
    spread: z.ZodDefault<z.ZodNumber>;
    lifetimeMs: z.ZodDefault<z.ZodNumber>;
    spawnMs: z.ZodDefault<z.ZodNumber>;
    palette: z.ZodDefault<z.ZodArray<z.ZodString>>;
    recordedInputs: z.ZodDefault<z.ZodArray<z.ZodObject<{
      atMs: z.ZodNumber;
      vx: z.ZodNumber;
      vy: z.ZodNumber;
    }, z.core.$strict>>>;
  }, z.core.$strict>;
  id: z.ZodDefault<z.ZodString>;
  origin: z.ZodDefault<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
  quality: z.ZodDefault<z.ZodEnum<{
    standard: "standard";
    fine: "fine";
  }>>;
  keyBudget: z.ZodDefault<z.ZodNumber>;
}, z.core.$strict>, z.ZodObject<{
  op: z.ZodLiteral<"setDepth">;
  depth: z.ZodNullable<z.ZodObject<{
    version: z.ZodLiteral<1>;
    durationMs: z.ZodDefault<z.ZodNumber>;
    camera: z.ZodPrefault<z.ZodObject<{
      panX: z.ZodDefault<z.ZodNumber>;
      panY: z.ZodDefault<z.ZodNumber>;
      dolly: z.ZodDefault<z.ZodNumber>;
      zoom: z.ZodDefault<z.ZodNumber>;
      perspectivePx: z.ZodDefault<z.ZodNumber>;
      origin: z.ZodDefault<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
      to: z.ZodOptional<z.ZodObject<{
        panX: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
        panY: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
        dolly: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
        zoom: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
    layers: z.ZodArray<z.ZodObject<{
      translateZ: z.ZodDefault<z.ZodNumber>;
      rotateX: z.ZodDefault<z.ZodNumber>;
      rotateY: z.ZodDefault<z.ZodNumber>;
      id: z.ZodString;
      tiltDeg: z.ZodOptional<z.ZodNumber>;
      backface: z.ZodDefault<z.ZodEnum<{
        visible: "visible";
        hidden: "hidden";
      }>>;
      to: z.ZodOptional<z.ZodObject<{
        translateZ: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
        rotateX: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
        rotateY: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
      }, z.core.$strict>>;
    }, z.core.$strict>>;
  }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
  op: z.ZodLiteral<"setBehavior">;
  target: z.ZodString;
  behavior: z.ZodNullable<z.ZodObject<{
    version: z.ZodLiteral<1>;
    preset: z.ZodEnum<{
      magnetic: "magnetic";
      hoverLift: "hoverLift";
      press: "press";
      dragX: "dragX";
      dragY: "dragY";
    }>;
    durationMs: z.ZodDefault<z.ZodNumber>;
    engagedScale: z.ZodDefault<z.ZodNumber>;
    pressedScale: z.ZodDefault<z.ZodNumber>;
    radiusPx: z.ZodDefault<z.ZodNumber>;
    maxTravelPx: z.ZodDefault<z.ZodNumber>;
    returnMs: z.ZodDefault<z.ZodNumber>;
    thresholdPx: z.ZodDefault<z.ZodNumber>;
  }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
  op: z.ZodLiteral<"applyEffect">;
  timelineId: z.ZodString;
  target: z.ZodString;
  effect: z.ZodEnum<{
    gradientText: "gradientText";
    circleReveal: "circleReveal";
    glassReveal: "glassReveal";
    imageWipe: "imageWipe";
    spotlight: "spotlight";
    strokeDraw: "strokeDraw";
    liftShadow: "liftShadow";
    polygonReveal: "polygonReveal";
  }>;
  durationMs: z.ZodNumber;
  startMs: z.ZodDefault<z.ZodNumber>;
  ease: z.ZodDefault<z.ZodUnion<readonly [z.ZodEnum<{
    easeIn: "easeIn";
    easeOut: "easeOut";
    easeInOut: "easeInOut";
    linear: "linear";
  }>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
    type: z.ZodLiteral<"spring">;
    stiffness: z.ZodNumber;
    damping: z.ZodNumber;
    mass: z.ZodNumber;
  }, z.core.$strict>]>>;
  centerPct: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
  radiusPx: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
}, z.core.$strict>, z.ZodObject<{
  version: z.ZodLiteral<1>;
  timelineId: z.ZodString;
  items: z.ZodArray<z.ZodUnknown>;
  playback: z.ZodOptional<z.ZodNullable<z.ZodObject<{
    plays: z.ZodDefault<z.ZodNumber>;
    direction: z.ZodDefault<z.ZodEnum<{
      normal: "normal";
      alternate: "alternate";
    }>>;
    gapMs: z.ZodDefault<z.ZodNumber>;
  }, z.core.$strict>>>;
  op: z.ZodLiteral<"composeSequence">;
}, z.core.$strict>, z.ZodObject<{
  op: z.ZodLiteral<"setPlayback">;
  timelineId: z.ZodString;
  playback: z.ZodNullable<z.ZodObject<{
    plays: z.ZodDefault<z.ZodNumber>;
    direction: z.ZodDefault<z.ZodEnum<{
      normal: "normal";
      alternate: "alternate";
    }>>;
    gapMs: z.ZodDefault<z.ZodNumber>;
  }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
  op: z.ZodLiteral<"alignMarker">;
  timelineId: z.ZodString;
  trackIds: z.ZodArray<z.ZodString>;
  markerId: z.ZodString;
  edge: z.ZodEnum<{
    start: "start";
    end: "end";
  }>;
  offsetMs: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
  op: z.ZodLiteral<"scaleTime">;
  timelineId: z.ZodString;
  factor: z.ZodNumber;
  keys: z.ZodOptional<z.ZodArray<z.ZodObject<{
    trackId: z.ZodString;
    t: z.ZodNumber;
  }, z.core.$strict>>>;
  markers: z.ZodOptional<z.ZodEnum<{
    scale: "scale";
    keep: "keep";
  }>>;
  stagger: z.ZodOptional<z.ZodEnum<{
    scale: "scale";
    keep: "keep";
  }>>;
}, z.core.$strict>, z.ZodObject<{
  ease: z.ZodUnion<readonly [z.ZodEnum<{
    easeIn: "easeIn";
    easeOut: "easeOut";
    easeInOut: "easeInOut";
    linear: "linear";
  }>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
    type: z.ZodLiteral<"spring">;
    stiffness: z.ZodNumber;
    damping: z.ZodNumber;
    mass: z.ZodNumber;
  }, z.core.$strict>]>;
  trackId: z.ZodString;
  atMs: z.ZodNumber;
  op: z.ZodLiteral<"setEase">;
}, z.core.$strict>, z.ZodObject<{
  value: z.ZodNumber;
  trackId: z.ZodString;
  atMs: z.ZodNumber;
  op: z.ZodLiteral<"setTransform">;
}, z.core.$strict>, z.ZodObject<{
  op: z.ZodLiteral<"setTrigger">;
  timelineId: z.ZodString;
  trigger: z.ZodDiscriminatedUnion<[z.ZodObject<{
    type: z.ZodLiteral<"load">;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"hover">;
    target: z.ZodString;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"click">;
    target: z.ZodString;
    action: z.ZodDefault<z.ZodEnum<{
      toggle: "toggle";
      restart: "restart";
    }>>;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"scroll">;
    target: z.ZodString;
    start: z.ZodDefault<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
    end: z.ZodDefault<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"view">;
    target: z.ZodString;
    inset: z.ZodDefault<z.ZodNumber>;
    once: z.ZodDefault<z.ZodBoolean>;
  }, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"pin">;
    length: z.ZodDefault<z.ZodNumber>;
  }, z.core.$strict>], "type">;
}, z.core.$strict>], "op">;
type Operation = z.infer<typeof OperationSchema>;
type OperationChange = {
  timelineId: string;
  trackId?: string;
  path: string;
  before: unknown;
  after: unknown;
};
type OperationIssue = {
  itemId?: string;
  cycle?: string[];
  code: string;
  message: string;
  path: string;
  suggestion: string;
  timelineId?: string;
  trackId?: string;
};
type Result = {
  ok: true;
  project: Project;
  changes: OperationChange[];
  warnings: string[];
  sequences?: SequenceReport[];
  simulation?: ReturnType<typeof bakeSimulation>["report"];
} | {
  ok: false;
  issues: OperationIssue[];
};
type OperationHandler = (draft: Project, operation: Readonly<Record<string, unknown>>, changes: OperationChange[]) => OperationIssue | undefined;
/** Stable JSON for the UTF-8 SHA-256 digest used by clients. Array order is significant. */
export declare function canonicalJson(value: unknown): string;
/** Plan on an isolated copy. Extension handlers are trusted local code, never project data. */
export declare function planOperations(input: Project, operations: readonly unknown[], handlers?: ReadonlyMap<string, OperationHandler>): Result;
export declare const effectNames: readonly ["circleReveal", "glassReveal", "imageWipe", "spotlight", "gradientText", "strokeDraw", "liftShadow", "polygonReveal"];
export declare const ApplyEffectSchema: z.ZodObject<{
  op: z.ZodLiteral<"applyEffect">;
  timelineId: z.ZodString;
  target: z.ZodString;
  effect: z.ZodEnum<{
    gradientText: "gradientText";
    circleReveal: "circleReveal";
    glassReveal: "glassReveal";
    imageWipe: "imageWipe";
    spotlight: "spotlight";
    strokeDraw: "strokeDraw";
    liftShadow: "liftShadow";
    polygonReveal: "polygonReveal";
  }>;
  durationMs: z.ZodNumber;
  startMs: z.ZodDefault<z.ZodNumber>;
  ease: z.ZodDefault<z.ZodUnion<readonly [z.ZodEnum<{
    easeIn: "easeIn";
    easeOut: "easeOut";
    easeInOut: "easeInOut";
    linear: "linear";
  }>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
    type: z.ZodLiteral<"spring">;
    stiffness: z.ZodNumber;
    damping: z.ZodNumber;
    mass: z.ZodNumber;
  }, z.core.$strict>]>>;
  centerPct: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
  radiusPx: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
}, z.core.$strict>;
/**
 * Product identity in one place. "Motion Studio" is a working name until the
 * name and trademark check is done, so nothing else should hard-code it.
 */
export declare const BRAND: {
  readonly name: "Motion Studio";
  readonly projectFileExtension: ".motionstudio.json";
};
/**
 * The closed list of animatable properties in schema v0 (ADR 0001).
 * Units are fixed per property in v0, so tracks carry no unit field.
 * Transforms always compose in TRANSFORM_ORDER, whatever order tracks appear in.
 */
export declare const PROPERTIES: {
  readonly maskRadius: {
    readonly kind: "number";
    readonly unit: "px";
    readonly min: 0;
    readonly max: 100000;
    readonly default: 0;
  };
  readonly maskX: {
    readonly kind: "number";
    readonly unit: "%";
    readonly min: 0;
    readonly max: 100;
    readonly default: 50;
  };
  readonly maskY: {
    readonly kind: "number";
    readonly unit: "%";
    readonly min: 0;
    readonly max: 100;
    readonly default: 50;
  };
  readonly wipe: {
    readonly default: 0;
    readonly kind: "number";
    readonly unit: "%";
    readonly min: 0;
    readonly max: 100;
  };
  readonly borderRadius: {
    readonly kind: "number";
    readonly unit: "px";
    readonly min: 0;
    readonly max: 100000;
    readonly default: 0;
  };
  readonly strokeWidth: {
    readonly max: 200;
    readonly default: 4;
    readonly kind: "number";
    readonly unit: "px";
    readonly min: 0;
  };
  readonly contrast: {
    readonly max: 3;
    readonly default: 1;
    readonly kind: "number";
    readonly unit: "none";
    readonly min: 0;
  };
  readonly polygonMix: {
    readonly kind: "number";
    readonly unit: "none";
    readonly min: 0;
    readonly max: 1;
    readonly default: 0;
  };
  readonly gradientMix: {
    readonly kind: "number";
    readonly unit: "none";
    readonly min: 0;
    readonly max: 1;
    readonly default: 0;
  };
  readonly shadowMix: {
    readonly kind: "number";
    readonly unit: "none";
    readonly min: 0;
    readonly max: 1;
    readonly default: 0;
  };
  readonly opacity: {
    readonly kind: "number";
    readonly unit: "none";
    readonly min: 0;
    readonly max: 1;
    readonly default: 1;
  };
  readonly x: {
    readonly kind: "number";
    readonly unit: "px";
    readonly default: 0;
  };
  readonly y: {
    readonly kind: "number";
    readonly unit: "px";
    readonly default: 0;
  };
  readonly scale: {
    readonly kind: "number";
    readonly unit: "none";
    readonly min: 0;
    readonly default: 1;
  };
  readonly rotate: {
    readonly kind: "number";
    readonly unit: "deg";
    readonly default: 0;
  };
  readonly backgroundColor: {
    readonly kind: "color";
    readonly default: "#00000000";
  };
  /** How much of a path's stroke is drawn, 0 to 1 (schema v5). Paths only. */
  readonly draw: {
    readonly kind: "number";
    readonly unit: "none";
    readonly min: 0;
    readonly max: 1;
    readonly default: 1;
  };
  /**
   * A path's outline, as SVG path data (schema v5): keys morph number by number, so every key of
   * a track shares one template (the same commands and point count). Paths only.
   */
  readonly shape: {
    readonly kind: "path";
    readonly default: "";
  };
  /**
   * Filters (schema v6), for any layer. Each animates its own CSS variable, which the layer's
   * filter reads (FILTER_VARS), so the four can play on independent keys.
   */
  readonly blur: {
    readonly kind: "number";
    readonly unit: "px";
    readonly min: 0;
    readonly max: 200;
    readonly default: 0;
  };
  readonly brightness: {
    readonly kind: "number";
    readonly unit: "none";
    readonly min: 0;
    readonly max: 3;
    readonly default: 1;
  };
  readonly saturate: {
    readonly kind: "number";
    readonly unit: "none";
    readonly min: 0;
    readonly max: 3;
    readonly default: 1;
  };
  readonly grayscale: {
    readonly kind: "number";
    readonly unit: "none";
    readonly min: 0;
    readonly max: 1;
    readonly default: 0;
  };
  /**
   * Progress along a path layer (schema v6), 0 at its start to 1 at its end; the track names the
   * path. It plays as X and Y (and Rotate when the layer turns with the path): see path-follow.
   */
  readonly along: {
    readonly kind: "number";
    readonly unit: "none";
    readonly min: 0;
    readonly max: 1;
    readonly default: 0;
  };
};
type PropertySpec = {
  kind: "number";
  unit: "%" | "px" | "deg" | "none";
  min?: number;
  max?: number;
  default: number;
} | {
  kind: "color";
  default: string;
} | {
  kind: "path";
  default: string;
};
type AnimatableProperty = keyof typeof PROPERTIES;
export declare const ANIMATABLE_PROPERTIES: [AnimatableProperty, ...AnimatableProperty[]];
/** The animatable filters, and the CSS variable each one plays through. */
export declare const FILTER_VARS: {
  readonly blur: "--ms-blur";
  readonly brightness: "--ms-brightness";
  readonly saturate: "--ms-saturate";
  readonly grayscale: "--ms-grayscale";
};
type FilterProperty = keyof typeof FILTER_VARS;
export declare const isFilterProperty: (property: string) => property is FilterProperty;
/** translate → rotate → scale, fixed so every engine composes transforms identically. */
export declare const TRANSFORM_ORDER: readonly ["x", "y", "rotate", "scale"];
export declare class ProjectLoadError extends Error {
  readonly issues: readonly z.core.$ZodIssue[];
  constructor(message: string, issues?: readonly z.core.$ZodIssue[]);
}
type LoadResult = {
  ok: true;
  project: Project;
} | {
  ok: false;
  error: ProjectLoadError;
};
/** Migrate any supported older version to the current one, then validate. Never throws. */
export declare function loadProject(input: unknown): LoadResult;
type EasingFunction = (progress: number) => number;
/**
 * Presets are the CSS cubic-bezier definitions (ADR 0002). Adapters must reproduce these
 * curves exactly; an engine's own "easeOut" is not the same curve.
 */
export declare const PRESET_CURVES: {
  readonly easeIn: readonly [0.42, 0, 1, 1];
  readonly easeOut: readonly [0, 0, 0.58, 1];
  readonly easeInOut: readonly [0.42, 0, 0.58, 1];
};
/**
 * A cubic-bezier timing function, as CSS defines it: control points (0,0), (x1,y1), (x2,y2), (1,1).
 * Solves x(s) = progress for the curve parameter s (Newton, falling back to bisection), returns y(s).
 */
export declare function cubicBezier(x1: number, y1: number, x2: number, y2: number): EasingFunction;
/** A spring's parameters, without the schema's type tag. */
type SpringParams = Pick<SpringEase, "stiffness" | "damping" | "mass">;
/**
 * A damped spring's position from 0 toward 1 at `t` seconds, starting at rest: the closed-form
 * solution of m·x'' + c·x' + k·(x − 1) = 0 with x(0) = 0 and x'(0) = 0. Under-, critically and
 * over-damped springs each have their own form. The exported code carries this same function,
 * so every engine draws the same curve.
 */
export declare function springPosition({ stiffness, damping, mass }: SpringParams, t: number): number;
/**
 * The spring as an easing over a segment `durationSeconds` long. It runs in real time, so the
 * curve doesn't stretch with the segment; at the segment's end it lands on 1.
 */
export declare function springEasing(params: SpringParams, durationSeconds: number): EasingFunction;
/** Within this distance of the target (as a fraction of the travel), a spring counts as settled. */
export declare const SPRING_REST = 0.001;
/**
 * When a spring settles, in ms: the moment after which it stays within SPRING_REST of its target.
 * Scans in 1 ms steps up to 10 s; a spring still moving then reports 10 000.
 */
export declare function springSettleTime(params: SpringParams): number;
/** The most a spring overshoots its target, as a fraction of the travel (0 for no bounce). */
export declare function springOvershoot(params: SpringParams): number;
export declare const isSpring: (ease: Ease | undefined) => ease is SpringEase;
/**
 * The easing function for a keyframe's ease. A missing ease is linear. A spring needs the
 * segment's length (ms), since it runs in real time.
 */
export declare function resolveEase(ease: Ease | undefined, segmentMs?: number): EasingFunction;
type Rgba = readonly [r: number, g: number, b: number, a: number];
/** Exact at both ends: lerp(a, b, 0) === a and lerp(a, b, 1) === b. */
export declare const lerp: (from: number, to: number, progress: number) => number;
/** Parse #rgb, #rrggbb or #rrggbbaa into 0–255 channels. The schema guarantees the format. */
export declare function parseHex(hex: string): Rgba;
/** #rrggbb when fully opaque, #rrggbbaa otherwise. Lowercase. */
export declare function formatHex([r, g, b, a]: Rgba): string;
/** Channel-wise interpolation in gamma-encoded sRGB, alpha included (ADR 0001). */
export declare function mixColor(from: string, to: string, progress: number): string;
/** Path data split into its numbers and the template around them ("M # # L # #"). */
export declare function pathTemplate(d: string): {
  template: string;
  numbers: number[];
};
/**
 * Morph between two paths that share a template, number by number (schema v5), as GSAP and
 * Motion interpolate path strings. Numbers keep three decimals. Paths that don't share a
 * template hold the earlier one.
 */
export declare function mixPath(from: string, to: string, progress: number): string;
type PropertyValue = number | string;
/** The animated values of one element at one moment. Properties with no track are absent. */
type ElementValues = Partial<Record<AnimatableProperty, PropertyValue>>;
/** Element id → its animated values. Elements with no tracks are absent. */
type FrameValues = Map<string, ElementValues>;
/**
 * A track's value at time t (ms). Before the first key it holds the first value; after the last
 * key it holds the last. Between two keys, the ease on the earlier key shapes the segment.
 */
export declare function sampleTrack(track: Track, t: number): PropertyValue;
/**
 * Each child's delay in ms for a staggered track over `count` children: `each` × the child's
 * distance from the origin (the first, last or middle child). Motion's stagger uses the same rule.
 */
export declare function staggerDelays(stagger: Stagger, count: number): number[];
/**
 * Which properties play on each element, across every timeline, with a staggered track counted
 * on the layers it moves. Static styles that a track takes over (filters) read this.
 */
export declare function animatedByElement(project: Project): Map<string, Set<AnimatableProperty>>;
/**
 * The project with every staggered track replaced by one track per child of its group, each with
 * its keys delayed by that child's stagger delay. Delays can fall between milliseconds.
 */
export declare function expandStagger(project: Project): Project;
export declare const isInteractive: (timeline: Timeline) => boolean;
/**
 * The last key across a timeline's tracks, in ms, stagger delays included when the project is
 * given. An empty timeline lasts 0 ms.
 */
export declare function passDuration(timeline: Timeline, project?: Project): number;
export declare function timelineDuration(timeline: Timeline, project?: Project): number;
/** Load timelines start together on load, so the page's animation lasts as long as the longest. */
export declare function projectDuration(project: Project): number;
/** How long playback runs: the load timelines, or one interaction timeline when it is active. */
export declare function playbackDuration(project: Project, active?: string): number;
type SampleOptions = {
  /**
   * The timeline being played or edited. When it is an interaction (hover or click), it plays at
   * t and load timelines show their finished state; otherwise load timelines play at t. Other
   * interaction timelines rest at their start.
   */
  active?: string | undefined;
  /**
   * Each timeline's own time in ms, by id, as on a live page where every trigger keeps its own
   * clock (the editor's Try mode). Overrides `active`; a timeline not listed rests at its start.
   */
  times?: Readonly<Record<string, number>> | undefined;
};
/** Every animated element's values at time t (ms). */
export declare function sampleProject(project: Project, t: number, options?: SampleOptions): FrameValues;
/** Where an element sits in the window: its top (px from the window's top) and its height. */
type ViewportRect = {
  top: number;
  height: number;
};
/**
 * A scroll timeline's progress, 0 to 1, for where its target sits in a window `viewport` px tall.
 * Scrolling moves every point the same distance, so progress is linear in scroll between the
 * start and end points (ADR 0009). Exports reproduce this with GSAP ScrollTrigger and Motion.
 */
export declare function scrollProgress(points: {
  start: readonly [number, number];
  end: readonly [number, number];
}, rect: ViewportRect, viewport: number): number;
/** Is any part of the target inside the window, less `inset` of its height at top and bottom? */
export declare function isInView(inset: number, rect: ViewportRect, viewport: number): boolean;
/**
 * A pinned timeline's progress, 0 to 1: from when its section's top reaches the window's top to
 * when its bottom reaches the window's bottom. `rect` is the section (the stage's pin wrapper).
 */
export declare function pinProgress(rect: ViewportRect, viewport: number): number;
/**
 * The playback contract every engine adapter implements (plan, Module D). It exposes time and
 * transport only, never engine internals.
 */
interface AnimationPlayer {
  /** Current time in ms, 0 to duration. */
  readonly time: number;
  readonly duration: number;
  readonly playing: boolean;
  readonly speed: number;
  readonly loop: boolean;
  /** Start playing. From the end of a non-looping run, starts again at 0. */
  play(): void;
  pause(): void;
  /** Continue from the current time without rewinding. */
  resume(): void;
  /** Seek to 0 and play. */
  restart(): void;
  /** Jump to a time in ms, clamped to 0–duration. Keeps the playing state. */
  seek(ms: number): void;
  /** Playback rate; 1 is real time. Must be greater than 0. */
  setSpeed(speed: number): void;
  setLoop(loop: boolean): void;
  /** Called after every time or state change. Returns an unsubscribe function. */
  subscribe(listener: (player: AnimationPlayer) => void): () => void;
  destroy(): void;
}
/** A frame clock. The default uses requestAnimationFrame; tests pass a manual one. */
interface Ticker {
  now(): number;
  request(callback: (now: number) => void): number;
  cancel(handle: number): void;
}
/** requestAnimationFrame where it exists (browsers), a 60 Hz timeout elsewhere (Node, workers). */
export declare const animationFrameTicker: Ticker;
type ReferencePlayerOptions = {
  duration: number;
  loop?: boolean;
  speed?: number;
  ticker?: Ticker;
};
/**
 * The reference player: a headless clock over a project's duration. It owns time only; callers
 * sample the project at `player.time` (see sampleProject). Engines are checked against it.
 */
export declare function createReferencePlayer(options: ReferencePlayerOptions): AnimationPlayer;
/**
 * How an element looks where the project doesn't say. The editor canvas and every exporter use
 * these, so the preview and the exported page start from the same defaults.
 */
export declare const RENDER_DEFAULTS: {
  readonly fontFamily: "ui-sans-serif, system-ui, sans-serif";
  readonly lineHeight: 1.1;
  /** Text keeps its line breaks and wraps at its frame's width (schema v3). */
  readonly whiteSpace: "pre-wrap";
};
/**
 * Font choices in v3 are system font stacks, so exports need no font files and render well on
 * every platform. Custom web fonts come later.
 */
export declare const FONT_STACKS: {
  readonly system: {
    readonly label: "System sans";
    readonly css: "ui-sans-serif, system-ui, sans-serif";
  };
  readonly humanist: {
    readonly label: "Humanist";
    readonly css: "Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif";
  };
  readonly geometric: {
    readonly label: "Geometric";
    readonly css: "Avenir, Montserrat, Corbel, 'URW Gothic', source-sans-pro, sans-serif";
  };
  readonly rounded: {
    readonly label: "Rounded";
    readonly css: "ui-rounded, 'Hiragino Maru Gothic ProN', Quicksand, Comfortaa, Manjari, 'Arial Rounded MT', sans-serif";
  };
  readonly serif: {
    readonly label: "Serif";
    readonly css: "ui-serif, Charter, 'Bitstream Charter', 'Sitka Text', Cambria, serif";
  };
  readonly mono: {
    readonly label: "Monospace";
    readonly css: "ui-monospace, 'Cascadia Code', 'Source Code Pro', Menlo, Consolas, 'DejaVu Sans Mono', monospace";
  };
};
type FontStackId = keyof typeof FONT_STACKS;
export declare const FONT_STACK_IDS: [FontStackId, ...FontStackId[]];
type CssDeclaration = readonly [property: string, value: string];
type Style = MotionElement["style"];
/**
 * "blur(4px) brightness(1.2)": the set filters in schema order, or null when none are set. An
 * animated filter reads its CSS variable instead, falling back to the static value (or to no
 * change), so a track can play it while the others stay put: `brightness(var(--ms-brightness, 1))`.
 */
export declare function filterCss(filter: Style["filter"], animated?: ReadonlySet<string>): string | null;
/**
 * An element's static look as CSS declarations: frame, fill, gradient, border, radius, shadow and
 * typography. Animated values (opacity, transforms, fill colour over time) and static rotation are
 * applied on top by whichever engine plays the project. The editor canvas and every exporter use
 * this one function, so the preview and the export can't disagree about how an element looks.
 */
export declare function staticCss(element: MotionElement,
/** The properties some track animates on this element: animated filters read variables. */
animated?: ReadonlySet<string>): CssDeclaration[];
/** "background-color" → "backgroundColor", for React style objects. */
export declare const camelCss: (property: string) => string;
/**
 * A path's SVG presentation: stroke, width, cap and fill, as attributes for its <path>. The
 * stroke keeps its width however the frame stretches the path. `pathLength` 1 and a dash of 1 let
 * the `draw` property reveal it through `--ms-draw`.
 */
export declare function pathAttributes(element: Extract<MotionElement, {
  type: "path";
}>, animatedWidth?: boolean): [string, string][];
/** The path's revealed length follows the element's --ms-draw (1 when nothing animates it). */
export declare const PATH_DASH_OFFSET = "calc(1 - var(--ms-draw, 1))";
/**
 * Groups (schema v3). Elements stay a flat list; `parentId` builds the tree. Among siblings, array
 * order is stacking order: later draws on top. A child's frame is relative to its group.
 */
export declare function childrenOf(project: Project, parentId: string | undefined): MotionElement[];
export declare function descendantsOf(project: Project, id: string): MotionElement[];
/** Ancestors from the nearest group outward. */
export declare function ancestorsOf(project: Project, id: string): MotionElement[];
/** The element's top-left on the artboard: its frame plus every group's offset (no transforms). */
export declare function artboardOrigin(project: Project, id: string): {
  x: number;
  y: number;
};
/**
 * The project as engines play it. Static rotation (frame.rotation) folds into rotate tracks: a
 * rotate track's values gain the element's rotation, and a rotated element without one gets a
 * held track in a load timeline. Engines then own every transform, so a static rotation never
 * fights an animated one. A staggered rotate track folds its children's rotation when they all
 * share it; otherwise it becomes one track per child, each with its own.
 */
export declare function resolveForPlayback(input: Project): Project;
/**
 * Split text (Phase 9): a staggered track on a text layer animates its letters, words or lines in
 * turn, as a staggered track on a group animates its layers. The pieces are made from the text
 * when it plays, so they are not stored in the project: each piece's id is the layer's id, "__"
 * (which an id can't contain) and its number, counting only pieces, never the whitespace between.
 * Lines (schema v7) are the text's own line breaks, so every renderer agrees on them; a line too
 * long for the box still wraps inside its piece.
 */
type SplitBy = "letter" | "word" | "line";
type TextRun = {
  kind: "space";
  text: string;
} | {
  kind: "word";
  text: string;
  pieces: {
    text: string;
    index: number;
  }[];
};
export declare const pieceId: (elementId: string, index: number) => string;
/**
 * The text as runs of words and the whitespace between them. Whitespace keeps its exact
 * characters, line breaks included, so the text wraps and breaks as it did unsplit. Each word
 * holds its pieces: one per letter, or the word itself. Split by line, each line is one "word"
 * run with one piece, and only line breaks are whitespace runs.
 */
export declare function splitText(content: string, by: SplitBy): TextRun[];
/** How a text layer is split, from the staggered tracks that play on it; undefined when it isn't. */
export declare function textSplit(project: Project, elementId: string): SplitBy | undefined;
/** The ids a staggered track on `targetId` animates: a group's layers, or a text's pieces. */
export declare function staggerChildren(project: Project, targetId: string): string[];
/** Is this text layer split into pieces? */
export declare const isSplit: (project: Project, element: MotionElement) => boolean;
/**
 * SVG path geometry for following a path (Phase 9), with no DOM: path data is parsed, its first
 * outline flattened into points (curves and arcs subdivided finely), and measured, so a fraction
 * of its length gives a point and the direction of travel there.
 */
type Point = {
  x: number;
  y: number;
};
/** The path's first outline as points, in its own coordinates. */
export declare function flattenPath(d: string): Point[];
/** A polyline measured along its length. */
type MeasuredPath = {
  points: Point[];
  lengths: number[];
  total: number;
};
export declare function measure(points: Point[]): MeasuredPath;
/** The point a fraction of the way along, and the direction of travel there in degrees. */
export declare function pointAlong(path: MeasuredPath, fraction: number): {
  point: Point;
  angle: number;
};
/**
 * Following a path (Phase 9). An `along` track plays a layer's progress along a path layer, from
 * 0 at its start to 1 at its end, with ordinary keys and eases. Engines know nothing of paths: for
 * playback the track becomes X and Y tracks (and Rotate, when the layer turns with the path),
 * sampled every ALONG_STEP_MS through the track's own eases and joined by straight steps. The
 * reference player, both live previews and every export play those same tracks.
 *
 * The path may move, turn, scale or change shape while the layer follows it (schema v7), in the
 * tracks that play alongside: the same timeline, or any load timeline when it is one. Each sample
 * then places the point on the path as the path is at that moment, about its centre as CSS
 * transforms it; the path's own rotation counts too.
 */
export declare const ALONG_STEP_MS = 25;
/** The path layer's first outline, mapped from its viewBox onto its frame as it's drawn. */
export declare function pathInFrame(path: Extract<MotionElement, {
  type: "path";
}>): MeasuredPath;
/**
 * X, Y and Rotate tracks for one along track: offsets that put the layer's centre on the path.
 * `alongside` holds the tracks that play with it, so a path that moves is followed as it moves.
 */
export declare function bakeAlongTrack(project: Project, track: Track, alongside?: Track[]): Track[];
/** The project with every along track replaced by the X, Y and Rotate tracks it plays as. */
export declare function bakeAlong(project: Project): Project;
/** The canvas can't select or move this layer: it, or a group around it, is locked. */
export declare const isLocked: (project: Project, id: string) => boolean;
/** This layer isn't drawn or exported: it, or a group around it, is hidden. */
export declare const isHidden: (project: Project, id: string) => boolean;
type LeftOut = {
  /** Names of the hidden layers left out, outermost only: a hidden group stands for its layers. */
  layers: string[];
  /** Names of timelines left out because their trigger is a hidden layer. */
  timelines: string[];
};
/**
 * The project as exports and Try mode show it: hidden layers, everything inside them and their
 * tracks are left out. A timeline that a hidden layer triggers or measures is left out too, since
 * nothing on the page could start it. Two things are kept as the editor plays them:
 * - a layer following a hidden path still follows it, so a path can be an invisible guide;
 * - a group's stagger keeps every child's delay, as if the hidden ones were still there.
 * A project with nothing hidden comes back unchanged.
 */
export declare function withoutHidden(input: Project): {
  project: Project;
  leftOut: LeftOut;
};
export declare const TokenPackSchema: z.ZodObject<{
  tokens: z.ZodRecord<z.ZodString, z.ZodDiscriminatedUnion<[z.ZodObject<{
    unit: z.ZodLiteral<"ms">;
    value: z.ZodNumber;
  }, z.core.$strict>, z.ZodObject<{
    unit: z.ZodLiteral<"px">;
    value: z.ZodNumber;
  }, z.core.$strict>, z.ZodObject<{
    unit: z.ZodLiteral<"ease">;
    value: z.ZodUnion<readonly [z.ZodEnum<{
      easeIn: "easeIn";
      easeOut: "easeOut";
      easeInOut: "easeInOut";
      linear: "linear";
    }>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
      type: z.ZodLiteral<"spring">;
      stiffness: z.ZodNumber;
      damping: z.ZodNumber;
      mass: z.ZodNumber;
    }, z.core.$strict>]>;
  }, z.core.$strict>], "unit">>;
  formatVersion: z.ZodLiteral<1>;
  id: z.ZodString;
  version: z.ZodString;
}, z.core.$strict>;
export type TokenPack = z.infer<typeof TokenPackSchema>;
export declare const RecipeSchema: z.ZodObject<{
  name: z.ZodString;
  description: z.ZodString;
  category: z.ZodString;
  tags: z.ZodArray<z.ZodString>;
  owner: z.ZodString;
  license: z.ZodString;
  preview: z.ZodString;
  dependencies: z.ZodArray<z.ZodNever>;
  reducedMotion: z.ZodLiteral<"rest">;
  slots: z.ZodTuple<[z.ZodObject<{
    name: z.ZodString;
    count: z.ZodEnum<{
      one: "one";
      oneOrMore: "oneOrMore";
    }>;
    kinds: z.ZodArray<z.ZodEnum<{
      path: "path";
      rect: "rect";
      image: "image";
      text: "text";
      ellipse: "ellipse";
      group: "group";
    }>>;
  }, z.core.$strict>], null>;
  trigger: z.ZodEnum<{
    load: "load";
    hover: "hover";
    click: "click";
    scroll: "scroll";
  }>;
  split: z.ZodOptional<z.ZodEnum<{
    letter: "letter";
    word: "word";
    line: "line";
  }>>;
  parameters: z.ZodObject<{
    durationMs: z.ZodNumber;
    eachMs: z.ZodOptional<z.ZodNumber>;
    distancePx: z.ZodOptional<z.ZodNumber>;
    ease: z.ZodOptional<z.ZodUnion<readonly [z.ZodEnum<{
      easeIn: "easeIn";
      easeOut: "easeOut";
      easeInOut: "easeInOut";
      linear: "linear";
    }>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
      type: z.ZodLiteral<"spring">;
      stiffness: z.ZodNumber;
      damping: z.ZodNumber;
      mass: z.ZodNumber;
    }, z.core.$strict>]>>;
  }, z.core.$strict>;
  tracks: z.ZodArray<z.ZodObject<{
    property: z.ZodEnum<{
      blur: "blur";
      x: "x";
      y: "y";
      opacity: "opacity";
      scale: "scale";
      rotate: "rotate";
      draw: "draw";
    }>;
    keys: z.ZodArray<z.ZodObject<{
      t: z.ZodNumber;
      value: z.ZodNumber;
      distance: z.ZodOptional<z.ZodEnum<{
        add: "add";
        subtract: "subtract";
      }>>;
      ease: z.ZodOptional<z.ZodUnion<readonly [z.ZodUnion<readonly [z.ZodEnum<{
        easeIn: "easeIn";
        easeOut: "easeOut";
        easeInOut: "easeInOut";
        linear: "linear";
      }>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
        type: z.ZodLiteral<"spring">;
        stiffness: z.ZodNumber;
        damping: z.ZodNumber;
        mass: z.ZodNumber;
      }, z.core.$strict>]>, z.ZodLiteral<"parameter">]>>;
    }, z.core.$strict>>;
  }, z.core.$strict>>;
  formatVersion: z.ZodLiteral<1>;
  id: z.ZodString;
  version: z.ZodString;
}, z.core.$strict>;
export type Recipe = z.infer<typeof RecipeSchema>;
export declare const RecipeInputSchema: z.ZodObject<{
  bindings: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
  params: z.ZodOptional<z.ZodObject<{
    durationMs: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodUnion<readonly [z.ZodEnum<{
      easeIn: "easeIn";
      easeOut: "easeOut";
      easeInOut: "easeInOut";
      linear: "linear";
    }>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
      type: z.ZodLiteral<"spring">;
      stiffness: z.ZodNumber;
      damping: z.ZodNumber;
      mass: z.ZodNumber;
    }, z.core.$strict>]>, z.ZodObject<{
      token: z.ZodString;
    }, z.core.$strict>]>>;
    distancePx: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodUnion<readonly [z.ZodEnum<{
      easeIn: "easeIn";
      easeOut: "easeOut";
      easeInOut: "easeInOut";
      linear: "linear";
    }>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
      type: z.ZodLiteral<"spring">;
      stiffness: z.ZodNumber;
      damping: z.ZodNumber;
      mass: z.ZodNumber;
    }, z.core.$strict>]>, z.ZodObject<{
      token: z.ZodString;
    }, z.core.$strict>]>>;
    eachMs: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodUnion<readonly [z.ZodEnum<{
      easeIn: "easeIn";
      easeOut: "easeOut";
      easeInOut: "easeInOut";
      linear: "linear";
    }>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
      type: z.ZodLiteral<"spring">;
      stiffness: z.ZodNumber;
      damping: z.ZodNumber;
      mass: z.ZodNumber;
    }, z.core.$strict>]>, z.ZodObject<{
      token: z.ZodString;
    }, z.core.$strict>]>>;
    ease: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodUnion<readonly [z.ZodEnum<{
      easeIn: "easeIn";
      easeOut: "easeOut";
      easeInOut: "easeInOut";
      linear: "linear";
    }>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
      type: z.ZodLiteral<"spring">;
      stiffness: z.ZodNumber;
      damping: z.ZodNumber;
      mass: z.ZodNumber;
    }, z.core.$strict>]>, z.ZodObject<{
      token: z.ZodString;
    }, z.core.$strict>]>>;
  }, z.core.$strict>>;
  pack: z.ZodOptional<z.ZodObject<{
    tokens: z.ZodRecord<z.ZodString, z.ZodDiscriminatedUnion<[z.ZodObject<{
      unit: z.ZodLiteral<"ms">;
      value: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
      unit: z.ZodLiteral<"px">;
      value: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
      unit: z.ZodLiteral<"ease">;
      value: z.ZodUnion<readonly [z.ZodEnum<{
        easeIn: "easeIn";
        easeOut: "easeOut";
        easeInOut: "easeInOut";
        linear: "linear";
      }>, z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber, z.ZodNumber], null>, z.ZodObject<{
        type: z.ZodLiteral<"spring">;
        stiffness: z.ZodNumber;
        damping: z.ZodNumber;
        mass: z.ZodNumber;
      }, z.core.$strict>]>;
    }, z.core.$strict>], "unit">>;
    formatVersion: z.ZodLiteral<1>;
    id: z.ZodString;
    version: z.ZodString;
  }, z.core.$strict>>;
  conflicts: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodEnum<{
    replace: "replace";
    skip: "skip";
  }>>>;
}, z.core.$strict>;
export type RecipeInput = z.infer<typeof RecipeInputSchema>;
export declare function resolveParameters(recipe: Recipe, input: RecipeInput): {
  durationMs: number;
  eachMs?: number | undefined;
  distancePx?: number | undefined;
  ease?: "easeIn" | "easeOut" | "easeInOut" | {
    type: "spring";
    stiffness: number;
    damping: number;
    mass: number;
  } | "linear" | [number, number, number, number] | undefined;
};
export declare function recipeIssue(message: string, path: string, code?: string): OperationIssue;
type Expansion = {
  ok: false;
  issues: OperationIssue[];
} | {
  ok: true;
  project: Project;
  changes: OperationChange[];
  timelineId: string;
};
/** Expand one ordered slot into ordinary v8 tracks. No library reference survives in the project. */
export declare function expandRecipe(source: Project, definition: Recipe, input: RecipeInput): Expansion;
/** Capture one layer's load animation, keeping the delay between properties. */
export declare function extractRecipe(project: Project, target: string, name: string, slot: string): Recipe;
export type RecipeQuery = {
  intent?: string | undefined;
  family?: string | undefined;
  trigger?: Recipe["trigger"] | undefined;
  kinds?: Recipe["slots"][0]["kinds"] | undefined;
  ids?: string[] | undefined;
  text?: string | undefined;
  durationBudgetMs?: number | undefined;
  targetId?: string | undefined;
  reduced?: boolean | undefined;
  offset?: number | undefined;
  limit?: number | undefined;
};
export type RecipeInfo = {
  family: string;
  tags: string[];
  supportedOutputs: string[];
  reviewOutputs: string[];
  performance: string;
};
export declare function searchRecipes(recipes: Recipe[], info: (recipe: Recipe) => RecipeInfo, q?: RecipeQuery): {
  items: {
    id: string;
    version: string;
    name: string;
    family: string;
    trigger: "load" | "hover" | "click" | "scroll";
    matchedTags: string[];
    bindings: {
      [x: string]: string[];
    };
    durationMs: number;
    supportedOutputs: string[];
    warnings: string[];
  }[];
  total: number;
  nextOffset: number | null;
  excluded: {
    id: string;
    version: string;
    reason: string;
  }[];
  alternatives: string[];
};
export declare const PlaybackSchema: z.ZodObject<{
  plays: z.ZodDefault<z.ZodNumber>;
  direction: z.ZodDefault<z.ZodEnum<{
    normal: "normal";
    alternate: "alternate";
  }>>;
  gapMs: z.ZodDefault<z.ZodNumber>;
}, z.core.$strict>;
export type Playback = z.infer<typeof PlaybackSchema>;
export declare function sequenceDuration(d: number, p?: Playback): number;
export declare function playbackPosition(elapsed: number, d: number, p: Playback): {
  pass: number;
  reverse: boolean;
  gap: boolean;
  localMs: number;
};
export declare function markerTimes(at: number, d: number, p: Playback): number[];
export declare const sceneBriefSchema: z.ZodObject<{
  version: z.ZodLiteral<1>;
  template: z.ZodEnum<{
    hero: "hero";
    "feature-grid": "feature-grid";
    "product-showcase": "product-showcase";
    cta: "cta";
  }>;
  sizes: z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
  roles: z.ZodObject<{
    title: z.ZodString;
    body: z.ZodOptional<z.ZodString>;
    action: z.ZodString;
    visual: z.ZodOptional<z.ZodUnion<readonly [z.ZodLiteral<"dashboard">, z.ZodObject<{
      imageId: z.ZodString;
      alt: z.ZodString;
      aspect: z.ZodNumber;
    }, z.core.$strict>]>>;
    features: z.ZodOptional<z.ZodArray<z.ZodString>>;
  }, z.core.$strict>;
  brand: z.ZodPrefault<z.ZodObject<{
    accent: z.ZodDefault<z.ZodString>;
    foreground: z.ZodDefault<z.ZodString>;
    surface: z.ZodDefault<z.ZodString>;
    font: z.ZodDefault<z.ZodEnum<{
      system: "system";
      humanist: "humanist";
      geometric: "geometric";
      rounded: "rounded";
      serif: "serif";
      mono: "mono";
    }>>;
    spacing: z.ZodDefault<z.ZodNumber>;
    typeScale: z.ZodDefault<z.ZodNumber>;
  }, z.core.$strict>>;
  variants: z.ZodDefault<z.ZodNumber>;
  bindings: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
  pinned: z.ZodDefault<z.ZodArray<z.ZodString>>;
  relativeTracks: z.ZodDefault<z.ZodArray<z.ZodString>>;
  align: z.ZodDefault<z.ZodEnum<{
    left: "left";
    center: "center";
    right: "right";
  }>>;
  distribute: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strict>;
export declare const sceneOperation: z.ZodObject<{
  op: z.ZodLiteral<"composeScene">;
  mode: z.ZodEnum<{
    layout: "layout";
    fit: "fit";
    analyze: "analyze";
  }>;
  brief: z.ZodObject<{
    version: z.ZodLiteral<1>;
    template: z.ZodEnum<{
      hero: "hero";
      "feature-grid": "feature-grid";
      "product-showcase": "product-showcase";
      cta: "cta";
    }>;
    sizes: z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
    roles: z.ZodObject<{
      title: z.ZodString;
      body: z.ZodOptional<z.ZodString>;
      action: z.ZodString;
      visual: z.ZodOptional<z.ZodUnion<readonly [z.ZodLiteral<"dashboard">, z.ZodObject<{
        imageId: z.ZodString;
        alt: z.ZodString;
        aspect: z.ZodNumber;
      }, z.core.$strict>]>>;
      features: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    brand: z.ZodPrefault<z.ZodObject<{
      accent: z.ZodDefault<z.ZodString>;
      foreground: z.ZodDefault<z.ZodString>;
      surface: z.ZodDefault<z.ZodString>;
      font: z.ZodDefault<z.ZodEnum<{
        system: "system";
        humanist: "humanist";
        geometric: "geometric";
        rounded: "rounded";
        serif: "serif";
        mono: "mono";
      }>>;
      spacing: z.ZodDefault<z.ZodNumber>;
      typeScale: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strict>>;
    variants: z.ZodDefault<z.ZodNumber>;
    bindings: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    pinned: z.ZodDefault<z.ZodArray<z.ZodString>>;
    relativeTracks: z.ZodDefault<z.ZodArray<z.ZodString>>;
    align: z.ZodDefault<z.ZodEnum<{
      left: "left";
      center: "center";
      right: "right";
    }>>;
    distribute: z.ZodDefault<z.ZodBoolean>;
  }, z.core.$strict>;
  choice: z.ZodDefault<z.ZodNumber>;
  replace: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strict>;
export type SceneBrief = z.input<typeof sceneBriefSchema>;
export type SceneRequest = z.input<typeof sceneOperation>;
export type TextSpec = {
  text: string;
  width: number;
  fontSize: number;
  fontWeight: number;
  lineHeight: number;
  fontFamily: (typeof FONT_STACK_IDS)[number];
};
export type SceneMetrics = {
  version: string;
  measure: (spec: TextSpec) => {
    height: number;
    width: number;
  };
};
export declare const estimatedMetrics: SceneMetrics;
type SceneFinding = {
  code: string;
  role: string;
  elementId: string;
  path: string;
  suggestion: string;
};
declare function checkScene(project: Project, roleMap: Record<string, string>, metrics: SceneMetrics, gutter: number): {
  bounds: Record<string, {
    x: number;
    y: number;
    width: number;
    height: number;
    measuredWidth?: number;
    measuredHeight?: number;
  }>;
  findings: SceneFinding[];
  focalHeuristic: {
    role: string;
    score: number;
  }[];
  review: string;
};
export declare function composeScenes(source: Project, request: SceneRequest, metrics?: SceneMetrics): SceneCandidate[];
export type SceneCandidate = {
  project: Project;
  roleMap: Record<string, string>;
  rules: {
    gutter: number;
    column: number;
    columns: number;
    gap: number;
    spans: number;
    spacing: number;
    align: "left" | "center" | "right";
  };
  variant: number;
  metricVersion: string;
  brand: ReturnType<typeof sceneOperation.parse>["brief"]["brand"];
  fingerprint: string;
  resets: SceneFinding[];
} & ReturnType<typeof checkScene>;
export declare function scenePlanner(metrics?: SceneMetrics, review?: (family: SceneCandidate[]) => void): OperationHandler;
export declare function planScene(source: Project, request: SceneRequest, metrics?: SceneMetrics): ReturnType<typeof planOperations>;
type DepthMatrix = number[];
type Point3 = [number, number, number];
export declare function projectPoint(m: DepthMatrix, [x, y, z]: Point3): {
  x: number;
  y: number;
  z: number;
  w: number;
};
export declare function corners(m: DepthMatrix, width: number, height: number): {
  x: number;
  y: number;
  z: number;
  w: number;
}[];
/** Invert the planar homography at local z=0. An edge-on face has no hit area. */
export declare function localPoint(m: DepthMatrix, x: number, y: number): {
  x: number;
  y: number;
};
export declare const DepthSchema: z.ZodObject<{
  version: z.ZodLiteral<1>;
  durationMs: z.ZodDefault<z.ZodNumber>;
  camera: z.ZodPrefault<z.ZodObject<{
    panX: z.ZodDefault<z.ZodNumber>;
    panY: z.ZodDefault<z.ZodNumber>;
    dolly: z.ZodDefault<z.ZodNumber>;
    zoom: z.ZodDefault<z.ZodNumber>;
    perspectivePx: z.ZodDefault<z.ZodNumber>;
    origin: z.ZodDefault<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
    to: z.ZodOptional<z.ZodObject<{
      panX: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
      panY: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
      dolly: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
      zoom: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
    }, z.core.$strict>>;
  }, z.core.$strict>>;
  layers: z.ZodArray<z.ZodObject<{
    translateZ: z.ZodDefault<z.ZodNumber>;
    rotateX: z.ZodDefault<z.ZodNumber>;
    rotateY: z.ZodDefault<z.ZodNumber>;
    id: z.ZodString;
    tiltDeg: z.ZodOptional<z.ZodNumber>;
    backface: z.ZodDefault<z.ZodEnum<{
      visible: "visible";
      hidden: "hidden";
    }>>;
    to: z.ZodOptional<z.ZodObject<{
      translateZ: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
      rotateX: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
      rotateY: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
    }, z.core.$strict>>;
  }, z.core.$strict>>;
}, z.core.$strict>;
export type DepthScene = z.output<typeof DepthSchema>;
export type DepthLayer = DepthScene["layers"][number];
export declare function depthPose(scene: DepthScene, id: string, time: number): {
  translateZ: number;
  rotateX: number;
  rotateY: number;
  hidden: boolean;
  transform: string;
};
export declare function cameraPose(scene: DepthScene, time: number): {
  panX: number;
  panY: number;
  dolly: number;
  zoom: number;
  transformOrigin: string;
  transform: string;
};
export declare function projectDepth(project: Project, time: number): {
  id: string;
  matrix: DepthMatrix;
  points: {
    x: number;
    y: number;
    z: number;
    w: number;
  }[];
  planeDistance: number;
  hidden: boolean;
}[];
export declare function depthIssues(doc: Project): {
  id: string;
  message: string;
}[];
export type { AnimatableProperty, AnimationPlayer, Body, CssDeclaration, DepthMatrix, Ease, EasingFunction, ElementValues, FilterProperty, FontStackId, FrameValues, Keyframe, LeftOut, LoadResult, Marker, MeasuredPath, MotionElement, Operation, OperationChange, OperationHandler, OperationIssue, Point, Project, ProjectInput, PropertySpec, PropertyValue, ReferencePlayerOptions, Release, Rgba, SampleOptions, SceneFinding, SequenceReport, SimulationSpec, SplitBy, SpringEase, SpringParams, Stagger, TextRun, Ticker, Timeline, Track, Trigger, ViewportRect };