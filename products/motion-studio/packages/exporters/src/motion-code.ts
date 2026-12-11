import type { Project } from "@motion-studio/core";
import {
  MOTION_ENGINE,
  planMotionSequence,
  type MotionPlan,
  type MotionTimelinePlan,
  type MotionTrack,
} from "@motion-studio/engines";
import { percent, springCall, type InteractionRuntime } from "./interactions";
import { literal, objectKey } from "./naming";

export const MOTION_VERSION = MOTION_ENGINE.packages[0]!.version;
export const MOTION_CDN = `https://cdn.jsdelivr.net/npm/motion@${MOTION_VERSION}/+esm`;

export const motionPlan = (project: Project) => planMotionSequence(project);

export const motionUsesStagger = (plan: MotionPlan) =>
  [plan.load, ...plan.interactions].some((timeline) => timeline.tracks.some((t) => t.stagger));

/** Which stagger lookups the code needs: a group's layers (kids), or a split text's pieces. */
export const motionStaggerUse = (plan: MotionPlan) => {
  const staggers = [plan.load, ...plan.interactions].flatMap((timeline) =>
    timeline.tracks.flatMap((t) => (t.stagger ? [t.stagger] : [])),
  );
  return {
    kids: staggers.some((stagger) => !stagger.pieces),
    pieces: staggers.some((stagger) => stagger.pieces),
  };
};

const easeLiteral = (ease: MotionTrack["ease"][number]) =>
  ease === "linear"
    ? `"linear"`
    : "spring" in ease
      ? springCall(ease.spring, ease.duration)
      : `[${ease.join(", ")}]`;

function segmentLine(track: MotionTrack): string {
  const target = track.stagger
    ? `${track.stagger.pieces ? "pieces" : "kids"}("${track.target}")`
    : track.property === "d"
      ? `shape("${track.target}")`
      : `el("${track.target}")`;
  const keyframes = `{ ${objectKey(track.property)}: [${track.values.map(literal).join(", ")}] }`;
  const timing =
    track.values.length === 2
      ? `ease: ${easeLiteral(track.ease[0]!)}`
      : `times: [${track.times.join(", ")}], ease: [${track.ease.map(easeLiteral).join(", ")}]`;
  const mixer = track.color ? ", mixer: mixSrgb" : "";
  const delay = track.stagger
    ? `, delay: stagger(${track.stagger.each}${track.stagger.from === "first" ? "" : `, { from: "${track.stagger.from}" }`})`
    : "";
  return `[${target}, ${keyframes}, { at: 0, duration: ${track.duration}, ${timing}${mixer}${delay} }],`;
}

/** The sRGB colour mixer, emitted only when the project animates a colour. */
export function motionMixerLines(plan: MotionPlan, ts = false): string[] {
  if (!plan.usesColor) return [];
  const t = (annotation: string) => (ts ? annotation : "");
  return [
    `// Blend colours in sRGB, as the editor previews them. Motion's default blends in linear light.`,
    `function mixSrgb(from${t(": string")}, to${t(": string")}) {`,
    `  const parse = (color${t(": string")})${t(": number[]")} => {`,
    `    if (color.startsWith("#")) {`,
    `      const hex = color.length === 4 ? [...color.slice(1)].map((d) => d + d).join("") : color.slice(1);`,
    `      const at = (i${t(": number")}) => parseInt(hex.slice(i * 2, i * 2 + 2), 16);`,
    `      return [at(0), at(1), at(2), hex.length === 8 ? at(3) / 255 : 1];`,
    `    }`,
    `    const [r = 0, g = 0, b = 0, a = 1] = color.match(/[\\d.]+/g)${t("!")}.map(Number);`,
    `    return [r, g, b, a];`,
    `  };`,
    `  const a = parse(from);`,
    `  const b = parse(to);`,
    `  return (p${t(": number")}) => {`,
    `    const [r, g, bl, al] = a.map((value, i) => value + (b[i] - value) * p);`,
    `    return \`rgba(\${Math.round(r)}, \${Math.round(g)}, \${Math.round(bl)}, \${al})\`;`,
    `  };`,
    `}`,
    ``,
  ];
}

/** One timeline's sequence array: one segment per track, all starting at 0. */
export function motionSequenceLines(timeline: MotionTimelinePlan, indent: string): string[] {
  const labels = timeline.labels.map(
    (label) => `${indent}  { name: ${JSON.stringify(label.name)}, at: ${label.at} }, // Marker`,
  );
  return [
    `${indent}[`,
    ...timeline.tracks.map((track) => `${indent}  ${segmentLine(track)}`),
    ...labels,
    `${indent}]`,
  ];
}

/** Does the plan morph any path (so the module needs its shape() lookup)? */
export const motionUsesShape = (plan: MotionPlan) =>
  [plan.load, ...plan.interactions].some((timeline) =>
    timeline.tracks.some((t) => t.property === "d"),
  );

/** Motion's scroll offset for a scroll point: "0 1" puts the target's top at the window's bottom. */
const motionPoint = ([target, viewport]: readonly [number, number]) => `"${target} ${viewport}"`;

/**
 * How Motion exports play interactions: an animation plays at speed 1 or −1 and its time is set
 * directly; scroll() and inView() play scroll, in-view and pinned timelines, each returning a
 * stop that cleanup calls.
 */
export const MOTION_INTERACTIONS: InteractionRuntime = {
  timelineType: "AnimationPlaybackControls",
  replayUsesForward: true,
  helpers: (needs, t) => [
    ...(needs.forward
      ? [
          `const forward = (animation${t}) => {`,
          `  if (reduced) return animation.complete();`,
          `  animation.speed = 1;`,
          `  animation.play();`,
          `};`,
        ]
      : []),
    ...(needs.back
      ? [
          `const back = (animation${t}) => {`,
          `  if (reduced) {`,
          `    animation.time = 0;`,
          `    return animation.pause();`,
          `  }`,
          `  animation.speed = -1;`,
          `  animation.play();`,
          `};`,
        ]
      : []),
    ...(needs.toggle
      ? [
          `const toggle = (animation${t}) =>`,
          `  animation.speed > 0 && animation.time > 0 ? back(animation) : forward(animation);`,
        ]
      : []),
    ...(needs.restart
      ? [
          `const replay = (animation${t}) => {`,
          `  animation.time = 0;`,
          `  forward(animation);`,
          `};`,
        ]
      : []),
  ],
  scrolling(wiring, { ts, lookup, section }) {
    const lines = [
      `// Motion's scroll() and inView() play these as the page scrolls; each returns a stop.`,
      ts ? `const stops: (() => void)[] = [];` : `const stops = [];`,
    ];
    for (const { trigger, name } of wiring) {
      if (trigger.type === "pin") {
        lines.push(
          `if (reduced) ${name}.complete();`,
          `else stops.push(scroll(${name}, { target: ${section}, offset: ["start start", "end end"] }));`,
        );
        continue;
      }
      if (trigger.type !== "scroll" && trigger.type !== "view") continue;
      const target = `${lookup}("${trigger.target}")`;
      if (trigger.type === "scroll") {
        lines.push(
          `if (reduced) ${name}.complete();`,
          `else stops.push(scroll(${name}, { target: ${target}, offset: [${motionPoint(trigger.start)}, ${motionPoint(trigger.end)}] }));`,
        );
      } else {
        const margin = `{ margin: "-${percent(trigger.inset)} 0px -${percent(trigger.inset)} 0px" }`;
        if (trigger.once) {
          const stop = `stop${name[0]!.toUpperCase()}${name.slice(1)}`;
          lines.push(
            `const ${stop} = inView(`,
            `  ${target},`,
            `  () => {`,
            `    forward(${name});`,
            `    ${stop}();`,
            `  },`,
            `  ${margin},`,
            `);`,
            `stops.push(${stop});`,
          );
        } else {
          lines.push(
            `stops.push(`,
            `  inView(`,
            `    ${target},`,
            `    () => {`,
            `      forward(${name});`,
            `      return () => back(${name});`,
            `    },`,
            `    ${margin},`,
            `  ),`,
            `);`,
          );
        }
      }
    }
    return { lines, cleanup: [`stops.forEach((stop) => stop());`] };
  },
};
