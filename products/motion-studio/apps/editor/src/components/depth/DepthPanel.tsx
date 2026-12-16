import {
  DepthSchema,
  planOperations,
  projectDepth,
  ProjectSchema,
  type Project,
  type DepthScene,
} from "@motion-studio/core";
import { useRef, useState, useLayoutEffect } from "react";
import { documentStore } from "../../state/document-store";
import { useSessionStore } from "../../state/session-store";
import { playback } from "../../state/playback-store";
import { action } from "../recipes/Review";
import { NumberField, SelectField } from "../fields";
import { PreviewFrame } from "../TryCanvas";
import flip from "../../../../../examples/depth/card-flip.motionstudio.json";
import stack from "../../../../../examples/depth/depth-stack.motionstudio.json";
import iso from "../../../../../examples/depth/isometric.motionstudio.json";
import parallax from "../../../../../examples/depth/parallax.motionstudio.json";

const demos = [flip, stack, iso, parallax];
export function DepthPanel({ project }: { project: Project }) {
  const [open, toggle] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        className={action + " mx-2 my-1 shrink-0"}
        ref={ref}
        onClick={() => {
          playback.pause();
          toggle(true);
        }}
      >
        Depth & camera
      </button>
      {open && (
        <Panel
          original={project}
          close={() => {
            toggle(false);
            ref.current?.focus();
          }}
        />
      )}
    </>
  );
}
function Panel({ original, close }: { original: Project; close: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = modal.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const [source] = useState(original);
  const [base, setBase] = useState(source);
  const [depth, setDepth] = useState<DepthScene>(
    () => source.depth ?? DepthSchema.parse({ version: 1, layers: [] }),
  );
  const [id, select] = useState(
    () => useSessionStore.getState().selectedId ?? source.elements[0]?.id ?? "",
  );
  const [end, setEnd] = useState(false);
  const [time, seek] = useState(0);
  const [view, viewAs] = useState("Camera");
  const [confirm, allow] = useState(false);
  const [error, fail] = useState("");
  const demo = base !== source;
  const plan = planOperations(base, [{ op: "setDepth", depth }]);
  const camera = depth.camera;
  const layer = depth.layers.find((l) => l.id === id) ?? {
    id,
    tiltDeg: undefined,
    translateZ: 0,
    rotateX: 0,
    rotateY: 0,
    backface: "visible" as const,
    to: undefined,
  };
  const change = (next: typeof layer) =>
    setDepth({ ...depth, layers: [...depth.layers.filter((l) => l.id !== id), next] });
  function commit(reset = false) {
    const doc = documentStore.getState();
    if (doc.project !== source) return fail("The project changed. Reopen the camera to review it.");
    const candidate = reset ? planOperations(source, [{ op: "setDepth", depth: null }]) : plan;
    if (!candidate.ok) return fail(candidate.issues[0]!.message);
    if (demo && !reset && (!confirm || source.elements.some((el) => el.locked))) return;
    doc.change(reset ? "Remove depth" : "Apply depth", (draft) => {
      if (demo && !reset) {
        draft.elements = candidate.project.elements;
        draft.project = candidate.project.project;
        draft.timelines = candidate.project.timelines;
        delete draft.extensions;
      }
      if (candidate.project.depth) draft.depth = candidate.project.depth;
      else delete draft.depth;
    });
    if (!reset) playback.seek(time);
    if (demo) useSessionStore.getState().select(null);
    close();
  }
  function load(next: Project) {
    setBase(next);
    setDepth(next.depth ?? DepthSchema.parse({ version: 1, layers: [] }));
    select(next.depth?.layers[0]?.id ?? next.elements[0]?.id ?? "");
    seek(0);
    setEnd(false);
    allow(false);
    fail("");
  }
  const probes = plan.ok ? projectDepth(plan.project, time) : [];
  const probe = probes.find((p) => p.id === id);
  const span = (axis: "x" | "y") =>
    probe
      ? Math.max(...probe.points.map((p) => p[axis])) -
        Math.min(...probe.points.map((p) => p[axis]))
      : 0;
  return (
    <dialog
      aria-labelledby="depth-title"
      ref={modal}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      className="m-auto max-h-[92dvh] w-[min(58rem,94vw)] overflow-auto rounded-lg border border-rule bg-surface text-body text-ink shadow-2xl backdrop:bg-black/60"
    >
      <header className="flex items-center justify-between border-b border-rule px-4 py-3">
        <h2 className="font-semibold" id="depth-title">
          Depth & camera
        </h2>
        <button className={action} onClick={close}>
          Close
        </button>
      </header>
      <div className="grid sm:grid-cols-[16rem_minmax(0,1fr)]">
        <div className="grid content-start gap-2 border-rule p-4 sm:border-r">
          <SelectField
            wide
            label="Scene"
            value={demo ? base.project.name : ""}
            onChange={(name) =>
              load(name ? ProjectSchema.parse(demos.find((d) => d.project.name === name)) : source)
            }
          >
            <option value="">Current</option>
            {demos.map((d) => (
              <option key={d.project.name}>{d.project.name}</option>
            ))}
          </SelectField>
          <NumberField
            wide
            label="Duration"
            suffix="ms"
            min={0}
            max={5000}
            value={depth.durationMs}
            onCommit={(v) => {
              setDepth({ ...depth, durationMs: Math.round(v) });
              seek(0);
              setEnd(false);
            }}
          />
          <div className="flex gap-1">
            {["Start", "End"].map((label, i) => (
              <button
                key={label}
                className={action + " flex-1 aria-pressed:border-accent aria-pressed:text-accent"}
                aria-pressed={end === !!i}
                disabled={!!i && !depth.durationMs}
                onClick={() => {
                  setEnd(!!i);
                  seek(i ? depth.durationMs : 0);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <h3 className="mt-1 font-semibold">Camera</h3>
          <NumberField
            wide
            label="Perspective"
            suffix="px"
            value={camera.perspectivePx}
            min={100}
            max={10000}
            onCommit={(v) => setDepth({ ...depth, camera: { ...camera, perspectivePx: v } })}
          />
          {(["panX", "panY", "dolly", "zoom"] as const).map((key) => (
            <NumberField
              key={key}
              wide
              label={{ panX: "Pan X", panY: "Pan Y", dolly: "Dolly", zoom: "Zoom" }[key]}
              suffix={key === "zoom" ? "×" : "px"}
              min={key === "zoom" ? 0.1 : -4000}
              max={key === "zoom" ? 5 : 4000}
              step={key === "zoom" ? 0.05 : 1}
              value={end ? (camera.to?.[key] ?? camera[key]) : camera[key]}
              onCommit={(v) =>
                setDepth({
                  ...depth,
                  camera: end
                    ? { ...camera, to: { ...camera.to, [key]: v } }
                    : { ...camera, [key]: v },
                })
              }
            />
          ))}
          {id && (
            <>
              <SelectField wide label="Layer" value={id} onChange={select}>
                {base.elements.map((el) => (
                  <option key={el.id} value={el.id}>
                    {el.name}
                  </option>
                ))}
              </SelectField>
              {(["translateZ", "rotateX", "rotateY"] as const).map((key) => (
                <NumberField
                  key={key}
                  wide
                  label={{ translateZ: "Depth Z", rotateX: "Rotate X", rotateY: "Rotate Y" }[key]}
                  suffix={key === "translateZ" ? "px" : "°"}
                  min={key === "translateZ" ? -4000 : -360}
                  max={key === "translateZ" ? 4000 : 360}
                  value={end ? (layer.to?.[key] ?? layer[key]) : layer[key]}
                  onCommit={(v) =>
                    change(
                      end ? { ...layer, to: { ...layer.to, [key]: v } } : { ...layer, [key]: v },
                    )
                  }
                />
              ))}
              {base.elements.find((el) => el.id === id)?.behavior?.preset === "magnetic" && (
                <NumberField
                  wide
                  label="Pointer tilt"
                  min={0}
                  max={12}
                  suffix="°"
                  value={layer.tiltDeg ?? 0}
                  onCommit={(v) => change({ ...layer, tiltDeg: v })}
                />
              )}
              <label>
                <input
                  type="checkbox"
                  checked={layer.backface === "hidden"}
                  onChange={(e) =>
                    change({ ...layer, backface: e.target.checked ? "hidden" : "visible" })
                  }
                />{" "}
                Hide backface
              </label>
              <button
                className={action}
                onClick={() =>
                  setDepth({ ...depth, layers: depth.layers.filter((l) => l.id !== id) })
                }
              >
                Reset layer
              </button>
            </>
          )}
        </div>
        <div className="grid min-w-0 content-start gap-3 p-4">
          <div className="flex gap-1">
            {["Camera", "Front", "Side"].map((label) => (
              <button
                key={label}
                className={action + " aria-pressed:border-accent aria-pressed:text-accent"}
                aria-pressed={label === view}
                onClick={() => viewAs(label)}
              >
                {label}
              </button>
            ))}
          </div>
          {plan.ok ? (
            <>
              <div className="h-[min(38vh,21rem)] overflow-hidden rounded-control border border-rule bg-raised">
                {view === "Side" ? (
                  <svg
                    viewBox="0 0 500 240"
                    className="size-full"
                    aria-label="Side view of camera distance"
                  >
                    <path d="M460 0 V240" stroke="currentColor" strokeDasharray="4 4" />
                    {probes.map((p, i) => (
                      <g
                        key={p.id}
                        transform={
                          "translate(0 " + (18 + (i * 210) / Math.max(1, probes.length)) + ")"
                        }
                      >
                        <text fill="currentColor" x="4" fontSize="10">
                          {p.id.slice(0, 20)}
                        </text>
                        <line
                          x1={460 - Math.min(320, (p.planeDistance * 280) / camera.perspectivePx)}
                          x2="460"
                          stroke={p.id === id ? "var(--color-accent)" : "currentColor"}
                          strokeWidth="3"
                        />
                      </g>
                    ))}
                  </svg>
                ) : (
                  <PreviewFrame
                    project={
                      view === "Front" ? { ...plan.project, depth: undefined } : plan.project
                    }
                    active=""
                    time={time}
                  />
                )}
              </div>
              {probe && (
                <output>
                  Projected {span("x").toFixed(2)} × {span("y").toFixed(2)} px ·{" "}
                  {probe.planeDistance.toFixed(1)} px to camera{probe.hidden ? " · hidden" : ""}
                </output>
              )}
            </>
          ) : (
            <p role="alert">
              {plan.issues[0]?.path} · {plan.issues[0]?.message}
            </p>
          )}
          {!!depth.durationMs && (
            <label>
              Preview time · {time} ms
              <input
                className="block w-full"
                type="range"
                min={0}
                max={depth.durationMs}
                value={time}
                onChange={(e) => seek(Number(e.target.value))}
              />
            </label>
          )}
          <p className="text-label text-ink-soft">
            Use Reference or Try. Export with Vanilla CSS WAAPI JS. Motion follows a linear path
            between Start and End.
          </p>
          {demo &&
            (source.elements.some((el) => el.locked) ? (
              <p>Unlock layers to replace this scene.</p>
            ) : (
              <label>
                <input
                  type="checkbox"
                  checked={confirm}
                  onChange={(e) => allow(e.target.checked)}
                />{" "}
                Replace current layers and timelines
              </label>
            ))}
          {error && <p role="alert">{error}</p>}
          <div className="flex gap-2">
            <button
              className={action}
              disabled={!plan.ok || (demo && !confirm)}
              onClick={() => commit()}
            >
              Apply depth
            </button>
            <button className={action} onClick={() => load(base)}>
              Revert preview
            </button>
            {source.depth && (
              <button className={action} onClick={() => commit(true)}>
                Remove depth
              </button>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
