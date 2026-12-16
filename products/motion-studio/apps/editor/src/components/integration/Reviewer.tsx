import type { Project } from "@motion-studio/core";
import { referenceFrames, REVIEW_WIDTHS, type Manifest } from "@motion-studio/exporters";
import { useMemo, useState } from "react";

const action =
  "rounded-control border border-rule px-2 py-1.5 font-semibold hover:bg-row-hover aria-pressed:bg-ink aria-pressed:text-surface";
type Issue = { width: number; time: number; message: string };
type Evidence = { status: string; browser: string; reduced: boolean; issues: Issue[] };
function readReport(text: string, digest: string): Evidence {
  const data = JSON.parse(text);
  if (
    data?.artifactDigest !== digest ||
    JSON.stringify(data.widths) !== JSON.stringify(REVIEW_WIDTHS) ||
    data.scenario !== "button-rows-v1" ||
    typeof data.browser !== "string" ||
    typeof data.reduced !== "boolean" ||
    !Array.isArray(data.issues) ||
    !["failed", "incomplete", "passed"].includes(data.status) ||
    data.issues.length > 96
  )
    throw Error("Choose a matching inspection report for these exact files.");
  const issues: Issue[] = [];
  for (const item of data.issues) {
    if (
      !REVIEW_WIDTHS.some((w) => w === item.width) ||
      !Number.isFinite(item.time) ||
      typeof item.message !== "string"
    )
      throw Error("Choose a report for the standard review widths.");
    issues.push({
      width: item.width,
      time: item.time,
      message: [
        item.slot,
        item.property,
        item.message,
        typeof item.deviation === "number" ? "Deviation " + item.deviation.toFixed(3) : "",
      ]
        .filter((v) => typeof v === "string" && v)
        .join(" · "),
    });
  }
  return { status: data.status, browser: data.browser, reduced: data.reduced, issues };
}

/** This CSP-safe preview draws reference values. Browser results come from the local runner. */
export function Reviewer({ manifest, project }: { manifest: Manifest; project: Project }) {
  const [width, setWidth] = useState(375);
  const [reduced, setReduced] = useState(false);
  const [index, setIndex] = useState(0);
  const [report, setReport] = useState<Evidence>();
  const [error, setError] = useState("");
  const reference = useMemo(() => {
    try {
      return referenceFrames(project, manifest, reduced);
    } catch (e) {
      return String(e);
    }
  }, [project, manifest, reduced]);
  if (typeof reference === "string") return <p>{reference}</p>;
  const { frames, wrappers } = reference;
  const frame = frames[index] ?? frames[0]!;
  const issues: Issue[] = [];
  for (const w of REVIEW_WIDTHS) {
    let top = 24;
    for (const slot of wrappers) {
      const at = frames.find((f) => {
        const x = f.values.find((v) => v.slot === slot.name && v.property === "x")?.expected ?? 0;
        const y = f.values.find((v) => v.slot === slot.name && v.property === "y")?.expected ?? 0;
        return 24 + x < 0 || 24 + x + slot.width > w || top + y < 0 || top + y + slot.height > 900;
      });
      if (at)
        issues.push({
          width: w,
          time: at.time,
          message: slot.name + " may clip. Check whether this is intentional.",
        });
      top += slot.height + 12;
    }
  }
  const scale = Math.min(1, 520 / width);
  return (
    <details className="mt-2 rounded-control border border-rule p-2 text-ink">
      <summary className="cursor-pointer font-semibold">
        Responsive review · {wrappers.length} slots
      </summary>
      <p className="my-2 text-ink-soft">
        Reference offsets on test buttons. Use inspect_export to measure the delivered runtime.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {REVIEW_WIDTHS.map((w) => (
          <button key={w} className={action} aria-pressed={w === width} onClick={() => setWidth(w)}>
            {w} px
          </button>
        ))}
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} />{" "}
          Reduced motion
        </label>
      </div>
      <div className="my-2 max-h-52 overflow-auto">
        <div className="overflow-hidden rounded-control bg-raised" style={{ width: width * scale }}>
          <div style={{ width, zoom: scale, padding: 24 }} aria-hidden>
            {wrappers.map((slot) => {
              const value = (prop: string) =>
                frame.values.find((v) => v.slot === slot.name && v.property === prop)?.expected;
              return (
                <div
                  key={slot.name}
                  className="mb-3 grid place-items-center rounded-control bg-accent text-surface"
                  style={{
                    width: slot.width,
                    height: slot.height,
                    opacity: value("opacity") ?? 1,
                    transform: "translate(" + (value("x") ?? 0) + "px," + (value("y") ?? 0) + "px)",
                  }}
                >
                  {slot.name}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <label className="flex items-center gap-2">
        Sample time
        <input
          className="flex-1"
          type="range"
          min={0}
          max={frames.length - 1}
          value={index}
          onChange={(e) => setIndex(Number(e.target.value))}
        />
        {frame.time.toFixed(1)} ms
      </label>
      <label className="my-2 flex flex-wrap items-center gap-2">
        Load inspection report
        <input
          type="file"
          accept=".json"
          className="min-w-0"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            setReport(undefined);
            setError("");
            if (!file) return;
            try {
              if (file.size > 1048576) throw Error("Report exceeds 1 MiB.");
              setReport(readReport(await file.text(), manifest.artifactDigest));
            } catch (err) {
              setError(String(err));
            }
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {report && (
        <p>
          Recorded result · {report.status} in {report.browser} ·{" "}
          {report.reduced ? "reduced motion" : "full motion"} · {report.issues.length} findings
        </p>
      )}
      {[...issues, ...(report?.issues ?? [])].map((issue, i) => (
        <button
          key={i}
          className={action + " block text-left"}
          onClick={() => {
            setWidth(issue.width);
            if (report && i >= issues.length) setReduced(report.reduced);
            setIndex(
              Math.max(
                0,
                frames.findIndex((f) => f.time === issue.time),
              ),
            );
          }}
        >
          {issue.width} px · {issue.time.toFixed(1)} ms · {issue.message}
        </button>
      ))}
    </details>
  );
}
