import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Project } from "@motion-studio/core";
import { launch, styles, briefSchema, timelineId, type Brief } from "@motion-studio/core/direction";
import { review, digest } from "@motion-studio/exporters/direction";
import { documentStore } from "../../state/document-store";
import { playback } from "../../state/playback-store";
import { PreviewFrame } from "../TryCanvas";
import { SelectField } from "../fields";
import { action } from "../recipes/Review";

export function Direction({ project }: { project: Project }) {
  const [opened, open] = useState(false);
  return (
    <>
      <button
        className={action + " shrink-0"}
        onClick={() => {
          playback.pause();
          open(true);
        }}
      >
        Creative direction
      </button>
      {opened && <Compare project={project} close={() => open(false)} />}
    </>
  );
}
type Result = Awaited<ReturnType<typeof review>>;
function Compare({ project, close }: { project: Project; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [source, setSource] = useState(project);
  const [brief, set] = useState(launch);
  const [phone, setPhone] = useState(false);
  const [roles, edit] = useState(launch.roles.join(", "));
  const [result, show] = useState<Result>();
  const [time, seek] = useState(1800);
  const [error, warn] = useState("");
  const [busy, pending] = useState(false);
  const [attempt, retry] = useState(0);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const parsed = briefSchema.safeParse({
      ...brief,
      sizes: [[source.project.width, source.project.height], ...(phone ? [[375, 812]] : [])],
      roles: roles.split(",").map((s) => s.trim()),
    });
    const timer = setTimeout(() => {
      warn("");
      if (!parsed.success) {
        warn(
          "Use a stage 160–8192 px on each side, an intent and 1–8 distinct lowercase role IDs.",
        );
        return;
      }
      review(source, parsed.data, 0, controller.signal)
        .then((r) => {
          if (!controller.signal.aborted) show(r);
        })
        .catch(() => {
          if (!controller.signal.aborted) warn("Unable to prepare the preview.");
        });
    }, 160);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [brief, roles, source, attempt, phone]);
  const stale = project !== source;
  async function apply(candidate: Extract<Result, { ok: true }>["candidates"][number]) {
    if (busy) return;
    pending(true);
    try {
      const hash = await digest(candidate.project);
      const doc = documentStore.getState();
      if (!dialog.current?.open || doc.project !== source || hash !== candidate.digest) {
        warn("The source changed. Replan before applying.");
        return;
      }
      doc.change("Apply " + candidate.variant + " direction", (draft) => {
        draft.elements = candidate.project.elements;
        draft.timelines = candidate.project.timelines;
      });
      close();
    } finally {
      pending(false);
    }
  }
  const change = (next: Partial<Brief>) => {
    show(undefined);
    set({ ...brief, ...next });
  };
  return (
    <dialog
      ref={dialog}
      aria-labelledby="direction-title"
      onCancel={close}
      onKeyDown={(e) => e.stopPropagation()}
      className="m-auto w-[min(64rem,94vw)] max-h-[92vh] overflow-auto rounded-lg border border-rule bg-surface text-ink shadow-2xl backdrop:bg-black/60"
    >
      <header className="flex items-center gap-3 border-b border-rule px-5 py-3">
        <h2 id="direction-title" className="mr-auto font-semibold">
          Creative direction
        </h2>
        <span className="text-label text-ink-soft">
          12 s · {project.project.width} × {project.project.height}
        </span>
        <label className="text-label">
          <input
            type="checkbox"
            disabled={busy}
            checked={phone}
            onChange={(e) => {
              show(undefined);
              setPhone(e.target.checked);
            }}
          />{" "}
          Also fit 375 × 812
        </label>
        <button className={action} onClick={close}>
          Keep original
        </button>
      </header>
      <div className="grid gap-3 p-4 text-label">
        <fieldset
          disabled={busy}
          className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_1.4fr_1fr_auto]"
        >
          <label>
            Intent
            <input
              className="mt-1 block h-8 w-full rounded-control border border-rule bg-raised px-2"
              value={brief.intent}
              maxLength={240}
              onChange={(e) => change({ intent: e.target.value })}
            />
          </label>
          <label>
            Layer IDs in reading order
            <input
              className="mt-1 block h-8 w-full rounded-control border border-rule bg-raised px-2"
              value={roles}
              maxLength={247}
              onChange={(e) => {
                show(undefined);
                edit(e.target.value);
              }}
            />
          </label>
          <SelectField
            label="Style"
            wide
            value={brief.style}
            onChange={(s) => change({ style: s as Brief["style"] })}
          >
            {Object.keys(styles).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </SelectField>
          <label className="py-2">
            <input
              type="checkbox"
              checked={!!brief.maxRevisions}
              onChange={(e) => change({ maxRevisions: e.target.checked ? 2 : 0 })}
            />{" "}
            Fit clipping
          </label>
        </fieldset>
        {stale && (
          <div role="alert">
            The source changed.{" "}
            <button
              className={action}
              onClick={() => {
                show(undefined);
                setSource(project);
                retry((n) => n + 1);
              }}
            >
              Replan
            </button>
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        {result && !result.ok && (
          <p role="alert">
            {result.issues[0]?.message} {result.issues[0]?.suggestion}
          </p>
        )}
        {!result && !error && <p role="status">Preparing alternatives…</p>}
        {result?.ok && (
          <>
            {phone && (
              <p>
                One shared layout will use the smaller bounds. Clear the phone option for a
                full-stage composition.
              </p>
            )}
            <div className="flex gap-2">
              {result.scenes.map((r) => (
                <button
                  key={r.role}
                  style={{ flex: r.end - r.start }}
                  className="min-w-0 truncate rounded-control bg-raised px-2 py-2 text-left hover:bg-row-hover"
                  onClick={() => seek(r.start + 250)}
                >
                  {r.role} · {r.start / 1000}–{r.end / 1000}s
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {result.candidates.map((c) => (
                <section
                  key={c.variant}
                  className="grid min-w-0 gap-2 rounded-lg border border-rule p-3"
                >
                  <div className="flex items-center gap-3">
                    <strong className="capitalize">{c.variant}</strong>
                    {result.recommendation === c.variant && (
                      <span className="text-ink-soft">Suggested</span>
                    )}
                    <code className="ml-auto">{c.digest.slice(0, 10)}</code>
                  </div>
                  <div className="h-[clamp(9rem,26vh,17rem)]">
                    <PreviewFrame project={c.project} time={time} active={timelineId} />
                  </div>
                  <p>
                    {c.variant === "rise"
                      ? "Vertical · " + result.profile.min + " ms"
                      : "Horizontal · " + result.profile.max + " ms"}{" "}
                    · {(c.score.dwellMs / 1000).toFixed(2)} s settled · {c.score.failures} issues
                  </p>
                  <p>
                    {c.score.outputs
                      .map(
                        (o) =>
                          o.id +
                          " " +
                          o.status +
                          ("sourceBytes" in o && o.sourceBytes ? " (" + o.sourceBytes + " B)" : ""),
                      )
                      .join(" · ")}
                  </p>
                  {c.operation.fits.length > 0 && (
                    <p>
                      Adjusted {c.operation.fits.join(", ")}. Clear Fit clipping to inspect the
                      original bounds.
                    </p>
                  )}
                  {c.score.observations.map((o) => (
                    <button
                      className="text-left underline"
                      key={o.code + o.itemId}
                      onClick={() => seek(o.time)}
                    >
                      {o.itemId} · {o.time} ms · {o.suggestion}
                    </button>
                  ))}
                  <button className={action} disabled={busy || stale} onClick={() => void apply(c)}>
                    Apply {c.variant}
                  </button>
                </section>
              ))}
            </div>
            <label className="flex items-center gap-4">
              Preview both
              <input
                className="flex-1 accent-accent"
                type="range"
                min={0}
                max={12000}
                step={1}
                value={time}
                onChange={(e) => seek(Number(e.target.value))}
              />
              <output className="w-20 text-right tabular-nums">{time} ms</output>
            </label>
            <div className="space-y-1 text-ink-soft">
              {!!result.missing.length && (
                <p>Editable placeholders · {result.missing.join(", ")}</p>
              )}
              <p>
                Reference previews only. Compare hierarchy, pacing and fit before applying. Saving
                and exporting are separate.
              </p>
              <details>
                <summary>Review assumptions and scores</summary>
                {result.assumptions.map((a) => (
                  <p key={a}>{a}</p>
                ))}
                <p>{result.reason}</p>
                {result.candidates.map((c) => (
                  <p key={c.digest}>
                    {c.variant} · {c.score.samples} sampled times · {c.history.length - 1} fit
                    attempts · {c.stop}
                  </p>
                ))}
                <p>
                  Entrance range {result.profile.min}–{result.profile.max} ms ·{" "}
                  {result.profile.ease} · {Math.round(result.profile.distance * 1000) / 10}% travel
                </p>
                <p>
                  Intent guides human review. Style and role order determine the motion. Reduced
                  playback needs verification.
                </p>
              </details>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
