import {
  createSimulation,
  type SimulationSpec,
  type Project,
  type planOperations,
} from "@motion-studio/core";
import { useLayoutEffect, useRef, useState, useMemo } from "react";
import { documentStore } from "../../state/document-store";
import { useSessionStore } from "../../state/session-store";
import { playback } from "../../state/playback-store";
import { NumberField, SelectField } from "../fields";
import { action } from "../recipes/Review";

const defaults = {
  kind: "bounce" as SimulationSpec["kind"],
  seed: 42,
  durationMs: 1500,
  gravityY: 800,
  count: 1,
  quality: "standard",
  keyBudget: 20000,
};
const kinds = {
  bounce: "Bounce",
  orbit: "Orbit",
  confetti: "Confetti",
  spring: "Spring return",
  wave: "Wave",
  noise: "Seeded noise",
  inertia: "Inertia",
};
function availableId(project: Project) {
  const used = new Set(
    [...project.elements, ...project.timelines, ...project.timelines.flatMap((t) => t.tracks)].map(
      (e) => e.id,
    ),
  );
  let n = 1;
  while ([...used].some((k) => k === "motion" + n || k.startsWith("motion" + n + "-"))) n++;
  return "motion" + n;
}
export function SimulationPanel({ project }: { project: Project }) {
  const [open, toggle] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        className={action + " mx-2 my-1 shrink-0"}
        ref={trigger}
        onClick={() => {
          playback.pause();
          toggle(true);
        }}
      >
        Procedural motion
      </button>
      {open && (
        <Panel
          project={project}
          close={() => {
            toggle(false);
            trigger.current?.focus();
          }}
        />
      )}
    </>
  );
}
function Panel({ project, close }: { project: Project; close: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  const worker = useRef<Worker | null>(null);
  useLayoutEffect(() => {
    const d = modal.current!;
    d.showModal();
    return () => {
      worker.current?.terminate();
      d.close();
    };
  }, []);
  const [source] = useState(project);
  const [initial] = useState(() => ({
    ...defaults,
    radius: Math.min(80, Math.max(1, Math.min(source.project.width, source.project.height) * 0.36)),
  }));
  const [settings, set] = useState(initial);
  const [time, seek] = useState(0);
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const [candidate, review] = useState<ReturnType<typeof planOperations>>();
  const { kind, count, durationMs, seed, gravityY, radius, quality, keyBudget } = settings;
  const { width, height } = source.project;
  const origin = [
    width * (kind === "bounce" || kind === "wave" ? 0.3 : 0.5),
    height * (kind === "bounce" ? 0.2 : kind === "confetti" ? 0.7 : 0.5),
  ];
  const spec = useMemo(
    (): SimulationSpec => ({
      version: 1,
      kind,
      seed,
      count,
      durationMs,
      gravityY,
      floorY: Math.min(200, height * 0.6),
      radius,
      initial: {
        x: 0,
        y: 0,
        vx: kind === "confetti" ? 0 : kind === "spring" ? 600 : 100,
        vy: kind === "confetti" ? -160 : 0,
      },
      lifetimeMs: durationMs,
      spawnMs: kind === "confetti" ? Math.min(durationMs - 100, 120) : 0,
    }),
    [kind, count, durationMs, gravityY, seed, radius, height],
  );
  const simulation = useMemo(() => createSimulation(spec), [spec]);
  const particles = simulation.sample(time);
  const [started, start] = useState<number | null>(null);
  useLayoutEffect(() => {
    if (started === null) return;
    let frame = 0;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    function stop() {
      cancelAnimationFrame(frame);
      start(null);
      seek(durationMs);
    }
    const tick = (now: number) => {
      const elapsed = Math.max(0, now - started!);
      if (elapsed >= durationMs) return stop();
      seek(elapsed);
      frame = requestAnimationFrame(tick);
    };
    media.addEventListener("change", stop);
    frame = requestAnimationFrame(tick);
    return () => {
      media.removeEventListener("change", stop);
      cancelAnimationFrame(frame);
    };
  }, [started, durationMs]);
  function cancel() {
    worker.current?.terminate();
    worker.current = null;
    wait(false);
  }
  function update(next: Partial<typeof settings>) {
    start(null);
    cancel();
    fail("");
    review(undefined);
    set({ ...settings, ...next });
    seek(Math.min(time, next.durationMs ?? durationMs));
  }
  function prepare() {
    start(null);
    cancel();
    wait(true);
    fail("");
    review(undefined);
    const job = new Worker(new URL("./bake.worker.ts", import.meta.url), { type: "module" });
    worker.current = job;
    job.onmessage = ({ data }: MessageEvent<ReturnType<typeof planOperations>>) => {
      if (worker.current === job) {
        review(data);
        cancel();
      }
    };
    job.onerror = () => {
      if (worker.current === job) {
        fail("Unable to prepare the bake. Retry or reduce the particle count.");
        cancel();
      }
    };
    job.postMessage({
      project: source,
      operation: {
        op: "bakeSimulation",
        spec,
        id: availableId(source),
        quality,
        keyBudget,
        origin,
      },
    });
  }
  function commit() {
    if (!candidate?.ok) return;
    const doc = documentStore.getState();
    if (doc.project !== source) return fail("The project changed. Reopen the preview.");
    doc.change("Bake procedural motion", (draft) => {
      draft.elements.push(...candidate.project.elements.slice(source.elements.length));
      draft.timelines.push(...candidate.project.timelines.slice(source.timelines.length));
    });
    useSessionStore.getState().setActiveTimeline(candidate.project.timelines.at(-1)!.id);
    playback.seek(matchMedia("(prefers-reduced-motion: reduce)").matches ? durationMs : time);
    close();
  }
  const report = candidate?.ok ? candidate.simulation : undefined;
  return (
    <dialog
      ref={modal}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-labelledby="simulation-title"
      className="m-auto max-h-[92dvh] w-[min(54rem,94vw)] overflow-auto rounded-lg border border-rule bg-surface text-body text-ink shadow-2xl backdrop:bg-black/60"
    >
      <header className="flex items-center justify-between border-b border-rule px-4 py-3">
        <h2 id="simulation-title" className="font-semibold">
          Procedural motion
        </h2>
        <button className={action} onClick={close}>
          Close
        </button>
      </header>
      <div className="grid sm:grid-cols-[16rem_1fr]">
        <div className="grid content-start gap-2 border-rule p-4 sm:border-r">
          <SelectField
            wide
            label="Motion"
            value={kind}
            onChange={(v) => {
              update({ kind: v as typeof kind, count: v === "orbit" || v === "confetti" ? 30 : 1 });
              seek(0);
            }}
          >
            {Object.entries(kinds).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </SelectField>
          <NumberField
            label="Seed"
            wide
            min={0}
            max={4294967295}
            value={seed}
            onCommit={(v) => update({ seed: Math.round(v) })}
          />
          <div className="flex gap-2">
            <button className={action} onClick={() => update({ seed: (seed + 1) >>> 0 })}>
              Reroll
            </button>
            <button
              className={action}
              onClick={() => {
                update(initial);
                seek(0);
              }}
            >
              Reset
            </button>
          </div>
          <NumberField
            label="Duration"
            wide
            suffix="ms"
            min={100}
            max={10000}
            value={durationMs}
            onCommit={(v) => update({ durationMs: Math.round(v) })}
          />
          {["orbit", "noise", "wave"].includes(kind) && (
            <NumberField
              label={kind === "orbit" ? "Radius" : "Amplitude"}
              wide
              suffix="px"
              min={1}
              max={500}
              value={radius}
              onCommit={(v) => update({ radius: v })}
            />
          )}
          {["bounce", "confetti"].includes(kind) && (
            <NumberField
              label="Gravity"
              wide
              suffix="px/s²"
              min={0}
              max={4000}
              value={gravityY}
              onCommit={(v) => update({ gravityY: v })}
            />
          )}
          {["confetti", "orbit", "noise", "wave"].includes(kind) && (
            <NumberField
              label="Particles"
              wide
              min={1}
              max={200}
              value={count}
              onCommit={(v) => update({ count: Math.round(v) })}
            />
          )}
          <SelectField
            label="Quality"
            wide
            value={quality}
            onChange={(v) => update({ quality: v })}
          >
            <option value="standard">Standard</option>
            <option value="fine">Fine</option>
          </SelectField>
          <NumberField
            label="Key budget"
            wide
            min={1}
            max={20000}
            value={keyBudget}
            onCommit={(v) => update({ keyBudget: Math.round(v) })}
          />
        </div>
        <div className="grid min-w-0 content-start gap-3 p-4">
          <svg
            aria-label="Simulation preview"
            viewBox={"0 0 " + width + " " + height}
            className="h-[min(34vh,18rem)] w-full rounded-control border border-rule bg-raised"
          >
            <g transform={"translate(" + origin.join(" ") + ")"}>
              {particles.map((p) =>
                kind === "confetti" ? (
                  <rect
                    key={p.id}
                    x={p.x - (count === 1 ? 12 : 5)}
                    y={p.y - (count === 1 ? 12 : 5)}
                    width={count === 1 ? 24 : 10}
                    height={count === 1 ? 24 : 10}
                    fill={p.color}
                    opacity={p.opacity}
                  />
                ) : (
                  <circle
                    key={p.id}
                    cx={p.x}
                    cy={p.y}
                    r={count === 1 ? 12 : 5}
                    fill={p.color}
                    opacity={p.opacity}
                  />
                ),
              )}
            </g>
          </svg>
          <button
            className={action}
            onClick={() =>
              start(started === null ? performance.now() - (time >= durationMs ? 0 : time) : null)
            }
          >
            {started === null ? "Play preview" : "Pause preview"}
          </button>
          <label className="flex items-center gap-3">
            Scrub
            <input
              type="range"
              aria-label="Simulation time"
              className="min-w-0 flex-1 accent-accent"
              min={0}
              max={durationMs}
              value={time}
              onChange={(e) => {
                start(null);
                seek(e.target.valueAsNumber);
              }}
            />
            {Math.round(time)} ms
          </label>
          <p className="font-mono text-label">
            X {particles[0]!.x.toFixed(2)} · Y {particles[0]!.y.toFixed(2)}
          </p>
          <div aria-live="polite">
            {report ? (
              <p>
                {report.layers} layers · {report.keys} keys · {(report.bytes / 1024).toFixed(1)} KiB
                added
                <br />
                Max error {report.positionError.toFixed(3)} px · opacity{" "}
                {report.opacityError.toFixed(4)}
              </p>
            ) : (
              <p>Previewing {count} new layers. Review to calculate key count and file size.</p>
            )}
          </div>
          {(error || candidate?.ok === false) && (
            <p role="alert">{error || (!candidate?.ok && candidate?.issues[0]?.message)}</p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <button className={action} onClick={busy ? cancel : prepare}>
              {busy ? "Cancel bake" : "Review bake"}
            </button>
            <button className={action} disabled={!report} onClick={commit}>
              Apply bake
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
