import { useRef, type KeyboardEvent, type PointerEvent } from "react";

export type Curve = [number, number, number, number];

/** The unit square is SIZE px; PAD_Y leaves room above and below for overshoot and anticipation. */
const SIZE = 160;
const PAD_X = 24;
const PAD_Y = 48;
const WIDTH = SIZE + PAD_X * 2;
const HEIGHT = SIZE + PAD_Y * 2;
const Y_MIN = -PAD_Y / SIZE;
const Y_MAX = 1 + PAD_Y / SIZE;

const toX = (x: number) => PAD_X + x * SIZE;
const toY = (y: number) => PAD_Y + (1 - y) * SIZE;
const round = (value: number) => Math.round(value * 100) / 100;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

let dragCount = 0;

/**
 * The bezier graph editor: drag either control point to shape the segment's ease. x is time
 * (0–1), y is progress, and y may leave 0–1 for overshoot. Each handle is also a keyboard
 * control: arrows nudge by 0.01, Shift+arrows by 0.1. Each drag or nudge burst is one undo step.
 */
export function CurveEditor({
  curve,
  onChange,
  label,
}: {
  curve: readonly number[];
  onChange: (curve: Curve, coalesceKey: string) => void;
  label: string;
}) {
  const [x1, y1, x2, y2] = curve as Curve;
  const svgRef = useRef<SVGSVGElement>(null);
  const dragKey = useRef<string | null>(null);
  const nudgeKey = useRef(`nudge-${++dragCount}`);

  const update = (handle: 0 | 1, x: number, y: number, coalesceKey: string) => {
    const next: Curve = [x1, y1, x2, y2];
    next[handle * 2] = round(clamp(x, 0, 1));
    next[handle * 2 + 1] = round(clamp(y, Y_MIN, Y_MAX));
    onChange(next, coalesceKey);
  };

  const pointToCurve = (event: PointerEvent<SVGElement>) => {
    const rect = svgRef.current!.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * WIDTH;
    const py = ((event.clientY - rect.top) / rect.height) * HEIGHT;
    return { x: (px - PAD_X) / SIZE, y: 1 - (py - PAD_Y) / SIZE };
  };

  const handleProps = (handle: 0 | 1) => {
    const x = handle === 0 ? x1 : x2;
    const y = handle === 0 ? y1 : y2;
    return {
      onPointerDown(event: PointerEvent<SVGGElement>) {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        dragKey.current = `curve-drag-${++dragCount}`;
      },
      onPointerMove(event: PointerEvent<SVGGElement>) {
        if (!dragKey.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const point = pointToCurve(event);
        update(handle, point.x, point.y, dragKey.current);
      },
      onPointerUp() {
        dragKey.current = null;
      },
      onFocus() {
        nudgeKey.current = `curve-nudge-${++dragCount}`;
      },
      onKeyDown(event: KeyboardEvent<SVGGElement>) {
        const step = event.shiftKey ? 0.1 : 0.01;
        const moves: Record<string, [number, number]> = {
          ArrowLeft: [-step, 0],
          ArrowRight: [step, 0],
          ArrowUp: [0, step],
          ArrowDown: [0, -step],
        };
        const move = moves[event.key];
        if (!move) return;
        event.preventDefault();
        update(handle, x + move[0], y + move[1], nudgeKey.current);
      },
    };
  };

  const quarters = [0.25, 0.5, 0.75];
  const p0 = { x: toX(0), y: toY(0) };
  const p3 = { x: toX(1), y: toY(1) };
  const p1 = { x: toX(x1), y: toY(y1) };
  const p2 = { x: toX(x2), y: toY(y2) };

  return (
    <figure className="rounded-control border border-rule bg-raised">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="block w-full touch-none select-none"
        role="group"
        aria-label={label}
      >
        {/* The unit square, ruled in quarters like the timeline's frames. */}
        <rect
          x={toX(0)}
          y={toY(1)}
          width={SIZE}
          height={SIZE}
          fill="none"
          stroke="var(--color-rule)"
        />
        {quarters.map((q) => (
          <g key={q} stroke="var(--color-rule-faint)">
            <line x1={toX(q)} x2={toX(q)} y1={toY(Y_MIN)} y2={toY(Y_MAX)} />
            <line x1={toX(0)} x2={toX(1)} y1={toY(q)} y2={toY(q)} />
          </g>
        ))}
        <line
          x1={p0.x}
          y1={p0.y}
          x2={p3.x}
          y2={p3.y}
          stroke="var(--color-rule-strong)"
          strokeDasharray="3 3"
        />
        <g stroke="var(--color-ink-soft)" strokeWidth={1}>
          <line x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} />
          <line x1={p3.x} y1={p3.y} x2={p2.x} y2={p2.y} />
        </g>
        <path
          d={`M${p0.x} ${p0.y} C${p1.x} ${p1.y} ${p2.x} ${p2.y} ${p3.x} ${p3.y}`}
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth={2}
        />
        {[p0, p3].map((point, i) => (
          <circle key={i} cx={point.x} cy={point.y} r={3} fill="var(--color-ink)" />
        ))}
        {([0, 1] as const).map((handle) => {
          const point = handle === 0 ? p1 : p2;
          const [hx, hy] = handle === 0 ? [x1, y1] : [x2, y2];
          return (
            <g
              key={handle}
              tabIndex={0}
              role="button"
              aria-label={`Control point ${handle + 1}: x ${hx}, y ${hy}. Drag, or use the arrow keys.`}
              className="cursor-grab outline-none active:cursor-grabbing [&:focus-visible>circle:last-child]:stroke-[3px]"
              {...handleProps(handle)}
            >
              {/* A larger invisible target than the drawn handle. */}
              <circle cx={point.x} cy={point.y} r={12} fill="transparent" />
              <circle
                cx={point.x}
                cy={point.y}
                r={6}
                fill="var(--color-raised)"
                stroke="var(--color-accent)"
                strokeWidth={1.5}
              />
            </g>
          );
        })}
      </svg>
      <figcaption className="flex justify-between border-t border-rule px-2 py-1 font-mono text-label text-ink-soft">
        <span>cubic-bezier</span>
        <span className="text-ink">
          {x1}, {y1}, {x2}, {y2}
        </span>
      </figcaption>
    </figure>
  );
}
