import {
  BehaviorSchema,
  behaviorMachine,
  presets,
  planOperations,
  type MotionElement,
  type Project,
  type Behavior,
} from "@motion-studio/core";
import { useState, useRef, useMemo } from "react";
import { documentStore } from "../../state/document-store";
import { NumberField, SelectField } from "../fields";
import { action } from "../recipes/Review";

const labels = {
  magnetic: "Magnetic",
  hoverLift: "Hover lift",
  press: "Press",
  dragX: "Horizontal swipe",
  dragY: "Vertical swipe",
};
export function BehaviorFields({ project, element }: { project: Project; element: MotionElement }) {
  const summary = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, set] = useState(
    () => element.behavior ?? BehaviorSchema.parse({ version: 1, preset: "magnetic" }),
  );
  const machine = behaviorMachine(draft);
  const [state, simulate] = useState(machine.initial);
  const plan = useMemo(
    () =>
      open
        ? planOperations(project, [{ op: "setBehavior", target: element.id, behavior: draft }])
        : null,
    [open, project, element.id, draft],
  );
  function commit(remove = false) {
    const doc = documentStore.getState();
    const next = remove
      ? planOperations(project, [{ op: "setBehavior", target: element.id, behavior: null }])
      : plan;
    if (!next?.ok || doc.project !== project) return;
    doc.change(remove ? "Remove behavior" : "Apply behavior", (d) => {
      d.elements = next.project.elements;
    });
    setOpen(false);
    summary.current?.focus();
  }
  function field(
    key: Exclude<keyof Behavior, "version" | "preset">,
    label: string,
    min: number,
    max: number,
  ) {
    return (
      <NumberField
        wide
        label={label}
        min={min}
        max={max}
        value={draft[key]}
        onCommit={(v) => {
          set({ ...draft, [key]: v });
          simulate(machine.initial);
        }}
      />
    );
  }
  return (
    <details
      className="mt-3"
      open={open}
      onToggle={(e) => {
        if (e.currentTarget.open) {
          set(element.behavior ?? BehaviorSchema.parse({ version: 1, preset: "magnetic" }));
          simulate(machine.initial);
        }
        setOpen(e.currentTarget.open);
      }}
    >
      <summary ref={summary} className="cursor-pointer font-semibold">
        Button behavior{element.behavior ? " · " + labels[element.behavior.preset] : ""}
      </summary>
      {open && (
        <div className="mt-2 grid gap-2">
          <SelectField
            label="Behavior"
            value={draft.preset}
            onChange={(preset) => {
              set({ ...draft, preset: preset as Behavior["preset"] });
              simulate(machine.initial);
            }}
          >
            {presets.map((p) => (
              <option value={p} key={p}>
                {labels[p]}
              </option>
            ))}
          </SelectField>
          {field("durationMs", "Transition (ms)", 0, 2000)}
          {field("engagedScale", "Engaged scale", 0.8, 1.2)}
          {field("pressedScale", "Pressed scale", 0.8, 1.2)}
          {draft.preset === "magnetic" && field("radiusPx", "Radius (px)", 1, 1000)}
          {(machine.axis || draft.preset === "magnetic") && (
            <>
              {field("maxTravelPx", "Travel (px)", 0, 12)}
              {field("returnMs", "Return (ms)", 0, 2000)}
            </>
          )}
          {machine.axis && field("thresholdPx", "Swipe threshold (px)", 4, 500)}
          <output
            className="my-2 justify-self-center rounded-control border px-3 py-1 motion-safe:transition-transform"
            style={{
              transform: "translateY(" + state.to.lift + "px) scale(" + state.to.scale + ")",
              transitionDuration: draft.durationMs + "ms",
            }}
          >
            {state.name} · {state.to.scale}×
          </output>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Simulate input">
            {(["enter", "focus", "leave", "press", "release", "blur", "reset"] as const).map(
              (type) => (
                <button
                  key={type}
                  className={action}
                  onClick={() =>
                    simulate(
                      machine.reduce(
                        state,
                        type === "press" || type === "release"
                          ? { type, key: " ", at: performance.now() }
                          : { type, at: performance.now() },
                      ),
                    )
                  }
                >
                  {type}
                </button>
              ),
            )}
          </div>
          <p className="text-label text-ink-soft">
            Use Try to test the button. Export with Vanilla CSS WAAPI JS or React CSS WAAPI TS.
            Touch and reduced motion disable travel.
            {machine.axis ? " Use arrow keys to swipe." : ""}
          </p>
          {plan?.ok ? (
            <button className={action} onClick={() => commit()}>
              Apply behavior
            </button>
          ) : (
            <p role="alert">{plan?.issues[0]?.message}</p>
          )}
          {element.behavior && (
            <button className={action} onClick={() => commit(true)}>
              Remove behavior
            </button>
          )}
        </div>
      )}
    </details>
  );
}
