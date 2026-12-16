import {
  coverRadius,
  effectNames,
  planOperations,
  type MotionElement,
  type Project,
} from "@motion-studio/core";
import { analyzeExport } from "@motion-studio/exporters";
import { useMemo, useState, useRef } from "react";
import { documentStore } from "../../state/document-store";
import { timelineIn } from "../../state/edits";
import { loadExportOptions } from "../../lib/export-options";
import { NumberField, SelectField } from "../fields";
import { PreviewFrame } from "../TryCanvas";
import { action } from "../recipes/Review";

const labels = {
  circleReveal: "Circle reveal",
  spotlight: "Spotlight",
  glassReveal: "Glass reveal",
  imageWipe: "Image wipe",
  strokeDraw: "Stroke draw",
  gradientText: "Gradient text",
  liftShadow: "Lift shadow",
  polygonReveal: "Polygon reveal",
};
export function EffectPreview({
  project,
  element,
  timelineId,
}: {
  project: Project;
  element: MotionElement;
  timelineId: string | undefined;
}) {
  const toggle = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [effect, choose] = useState<(typeof effectNames)[number]>("circleReveal");
  const [x, setX] = useState(50),
    [y, setY] = useState(50);
  const [durationMs, duration] = useState(800);
  const [position, seek] = useState(() => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) return 50;
    const trigger = project.timelines.find((t) => t.id === timelineId)?.trigger.type;
    return trigger === "click" || trigger === "hover" ? 0 : 100;
  });
  const circle = ["circleReveal", "glassReveal", "spotlight"].includes(effect);
  const radius = coverRadius(element.frame.width, element.frame.height, [x, y]);
  const plan = useMemo(() => {
    if (!open) return null;
    const draft = structuredClone(project);
    const timeline = timelineIn(draft, timelineId);
    return planOperations(draft, [
      {
        op: "applyEffect",
        effect,
        timelineId: timeline.id,
        target: element.id,
        durationMs,
        ...(circle && { centerPct: [x, y] }),
      },
    ]);
  }, [project, element.id, timelineId, effect, circle, x, y, durationMs, open]);
  const report = useMemo(
    () => (plan?.ok ? analyzeExport(plan.project, loadExportOptions()) : null),
    [plan],
  );
  function commit() {
    const doc = documentStore.getState();
    if (!plan?.ok || doc.project !== project) return;
    doc.change("Apply " + labels[effect], (draft) => {
      draft.timelines = plan.project.timelines;
      draft.elements = plan.project.elements;
    });
    setOpen(false);
    toggle.current?.focus();
  }
  return (
    <details className="mt-3" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary ref={toggle} className="cursor-pointer font-semibold">
        Visual effects
      </summary>
      <div className="mt-2 grid gap-2">
        <SelectField label="Effect" value={effect} onChange={(v) => choose(v as typeof effect)}>
          {effectNames.map((name) => (
            <option key={name} value={name}>
              {labels[name]}
            </option>
          ))}
        </SelectField>
        <NumberField
          wide
          label="Effect duration"
          suffix="ms"
          value={durationMs}
          min={1}
          max={60000}
          onCommit={duration}
        />
        {circle && (
          <>
            {(
              [
                ["Center X", x, setX],
                ["Center Y", y, setY],
              ] as const
            ).map(([label, v, set]) => (
              <label key={label} className="flex items-center gap-2 text-label">
                {label}
                <input
                  className="min-w-0 flex-1 accent-current"
                  type="range"
                  min={0}
                  max={100}
                  value={v}
                  onChange={(e) => set(Number(e.target.value))}
                />
                {v}%
              </label>
            ))}
          </>
        )}
        {plan?.ok ? (
          <>
            <div className="h-32 overflow-hidden rounded-control">
              <PreviewFrame
                project={plan.project}
                active={plan.changes[0]!.timelineId}
                time={(durationMs * position) / 100}
              />
            </div>
            <input
              aria-label="Effect playhead"
              type="range"
              min={0}
              max={100}
              value={position}
              onChange={(e) => seek(Number(e.target.value))}
            />
            <output>
              {Math.round((durationMs * position) / 100)} ms
              {circle &&
                " · " +
                  Number((radius * (effect === "spotlight" ? 0.35 : position / 100)).toFixed(2)) +
                  " px radius"}
            </output>
            <p className="text-label text-ink-soft">
              {report?.targetId} · {report?.decision}.{" "}
              {
                plan.project.timelines
                  .flatMap((t) => t.tracks)
                  .find((k) => k.id === plan.changes[0]?.trackId)?.property
              }{" "}
              needs standalone export. {report?.issues[0]?.message} {plan.warnings[0]}
            </p>
            <button className={action} onClick={commit}>
              Apply effect
            </button>
          </>
        ) : (
          <p role="alert">{plan?.issues[0]?.message}</p>
        )}
      </div>
    </details>
  );
}
