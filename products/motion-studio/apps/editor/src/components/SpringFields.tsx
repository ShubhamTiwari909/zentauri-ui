import {
  springOvershoot,
  springPosition,
  springSettleTime,
  type SpringEase,
} from "@motion-studio/core";
import { msToFrame } from "../lib/time";
import { NumberField } from "./fields";
import { textAction } from "./Section";

const WIDTH = 208;
const HEIGHT = 132;
const PAD_X = 12;
const PAD_Y = 16;
const seconds = (ms: number) => `${(ms / 1000).toFixed(2)} s`;

/**
 * The spring's motion drawn in real time: from rest at 0 to its target at 1, over whichever is
 * longer, its settle time or the segment. A dashed line marks where the segment ends; if that
 * comes first, the curve is cut there and jumps to its target.
 */
function SpringPlot({ spring, segmentMs }: { spring: SpringEase; segmentMs?: number | undefined }) {
  const settle = springSettleTime(spring);
  const span = Math.max(settle, segmentMs ?? 0) * 1.05;
  const samples = Array.from({ length: 121 }, (_, i) => (i / 120) * span);
  const values = samples.map((ms) => springPosition(spring, ms / 1000));
  const low = Math.min(0, ...values);
  const high = Math.max(1, ...values);
  const toX = (ms: number) => PAD_X + (ms / span) * (WIDTH - PAD_X * 2);
  const toY = (v: number) => PAD_Y + ((high - v) / (high - low)) * (HEIGHT - PAD_Y * 2);
  const cut = segmentMs !== undefined && segmentMs < settle;
  const path = samples
    .map((ms, i) => {
      const v = segmentMs !== undefined && ms >= segmentMs ? 1 : values[i]!;
      return `${i === 0 ? "M" : "L"}${toX(ms).toFixed(1)},${toY(v).toFixed(1)}`;
    })
    .join(" ");

  return (
    <figure className="rounded-control border border-rule bg-raised">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="block w-full"
        role="img"
        aria-label={`Spring curve: settles in ${seconds(settle)}${segmentMs === undefined ? "" : `, segment ends at ${seconds(segmentMs)}`}`}
      >
        <line x1={toX(0)} x2={toX(span)} y1={toY(0)} y2={toY(0)} stroke="var(--color-rule-faint)" />
        <line
          x1={toX(0)}
          x2={toX(span)}
          y1={toY(1)}
          y2={toY(1)}
          stroke="var(--color-rule-strong)"
          strokeDasharray="4 3"
        />
        <line
          x1={toX(settle)}
          x2={toX(settle)}
          y1={PAD_Y / 2}
          y2={HEIGHT - PAD_Y / 2}
          stroke="var(--color-rule-strong)"
          strokeDasharray="2 3"
        />
        {segmentMs !== undefined && (
          <line
            x1={toX(segmentMs)}
            x2={toX(segmentMs)}
            y1={PAD_Y / 2}
            y2={HEIGHT - PAD_Y / 2}
            stroke="var(--color-accent)"
            strokeDasharray="4 3"
          />
        )}
        <path d={path} fill="none" stroke="var(--color-ink)" strokeWidth={2} />
      </svg>
      <figcaption className="flex justify-between border-t border-rule px-2 py-1 font-mono text-label text-ink-soft">
        <span>settles {seconds(settle)}</span>
        {segmentMs !== undefined && (
          <span className={cut ? "text-error" : "text-accent"}>ends {seconds(segmentMs)}</span>
        )}
      </figcaption>
    </figure>
  );
}

/** Ready-made spring settings, from no bounce to a long wobble. */
const FEELS = [
  { name: "Gentle", hint: "Eases in with no bounce", stiffness: 120, damping: 20, mass: 1 },
  { name: "Snappy", hint: "Quick, with a hint of overshoot", stiffness: 500, damping: 32, mass: 1 },
  {
    name: "Bouncy",
    hint: "Bounces about a third past its target",
    stiffness: 300,
    damping: 12,
    mass: 1,
  },
  {
    name: "Wobbly",
    hint: "Overshoots by half and wobbles to rest",
    stiffness: 180,
    damping: 6,
    mass: 1,
  },
];

/**
 * A spring ease's fields: stiffness, damping and mass (Motion's terms), the curve, how long it
 * takes to settle and how far it bounces. `segmentMs` is the segment it shapes, when there is
 * one; `onFit` moves the segment's end key to the settle time.
 */
export function SpringFields({
  spring,
  segmentMs,
  onChange,
  onFit,
}: {
  spring: SpringEase;
  segmentMs?: number | undefined;
  onChange: (spring: SpringEase, coalesceKey: string) => void;
  onFit?: (() => void) | undefined;
}) {
  const settle = springSettleTime(spring);
  const bounce = Math.round(springOvershoot(spring) * 100);
  const cut = segmentMs !== undefined && segmentMs < settle;
  const set = (field: "stiffness" | "damping" | "mass") => (value: number, key: string) =>
    onChange({ ...spring, [field]: value }, `spring-${field}:${key}`);
  const feel = FEELS.find(
    (f) =>
      f.stiffness === spring.stiffness && f.damping === spring.damping && f.mass === spring.mass,
  );

  return (
    <div className="grid gap-2">
      <SpringPlot spring={spring} segmentMs={segmentMs} />
      <div className="grid grid-cols-4 gap-1" role="group" aria-label="Spring feel">
        {FEELS.map(({ name, hint, ...values }) => (
          <button
            key={name}
            type="button"
            aria-pressed={feel?.name === name}
            title={hint}
            onClick={() => onChange({ type: "spring", ...values }, `spring-feel:${name}`)}
            className="h-7 rounded-control border border-rule bg-raised text-label font-semibold text-ink transition-colors hover:bg-row-hover aria-pressed:text-accent aria-pressed:ring-1 aria-pressed:ring-accent aria-pressed:ring-inset"
          >
            {name}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <NumberField
          label="Stiffness"
          value={spring.stiffness}
          min={1}
          max={1000}
          onCommit={set("stiffness")}
        />
        <NumberField
          label="Damping"
          value={spring.damping}
          min={1}
          max={200}
          onCommit={set("damping")}
        />
        <NumberField
          label="Mass"
          value={spring.mass}
          min={0.1}
          max={20}
          step={0.1}
          onCommit={set("mass")}
        />
      </div>
      <p className="text-label text-ink-soft">
        Settles in <span className="font-mono text-ink">{seconds(settle)}</span>
        {bounce > 0 ? (
          <>
            , bounces <span className="font-mono text-ink">{bounce}%</span> past its target.
          </>
        ) : (
          ", with no bounce."
        )}{" "}
        {cut &&
          `The segment ends at frame ${msToFrame(segmentMs)}, before it settles, so its last motion is cut.`}
      </p>
      {onFit && segmentMs !== undefined && Math.abs(segmentMs - settle) > 1 && (
        <button type="button" onClick={onFit} className={`${textAction} justify-self-start`}>
          Fit the segment to its settle time ({msToFrame(settle)} frames)
        </button>
      )}
    </div>
  );
}
