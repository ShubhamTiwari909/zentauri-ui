import { ChevronDown } from "lucide-react";
import { type ComponentProps, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  composeScenes,
  planScene,
  sceneBriefSchema,
  FONT_STACKS,
  type Project,
  type SceneCandidate,
  type SceneRequest,
} from "@motion-studio/core";
import { heroBrief } from "@motion-studio/fixtures";
import { analyzeExport, zipBundle, targetId } from "@motion-studio/exporters";
import { documentStore } from "../../state/document-store";
import { playback } from "../../state/playback-store";
import { useSessionStore } from "../../state/session-store";
import { loadExportOptions } from "../../lib/export-options";
import { PreviewFrame } from "../TryCanvas";
import { action, control } from "../recipes/Review";
import { withBrowserMetrics } from "./measure";

function Menu(props: ComponentProps<"select">) {
  return (
    <span className="relative block">
      <select {...props} className={control + " appearance-none forced-colors:appearance-auto"} />
      <ChevronDown
        aria-hidden
        size={14}
        className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 forced-colors:hidden"
      />
    </span>
  );
}
export function Composer({ project }: { project: Project }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <div className="shrink-0 border-b border-rule p-2">
      <button
        ref={trigger}
        className={action + " w-full"}
        onClick={() => {
          playback.pause();
          setOpen(true);
        }}
      >
        Compose scene
      </button>
      {open && (
        <Review
          project={project}
          close={() => {
            setOpen(false);
            trigger.current?.focus();
          }}
        />
      )}
    </div>
  );
}
const filename = (project: Project) =>
  project.project.name.replaceAll(" · ", "-").replace(" × ", "x") + ".motionstudio.json";
function save(name: string, data: Blob) {
  const link = document.createElement("a");
  const url = URL.createObjectURL(data);
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function archive(family: SceneCandidate[]) {
  const options = loadExportOptions();
  const main = "review.json";
  const summary = family.map(({ project, ...review }) => ({
    ...review,
    file: filename(project),
    export: analyzeExport(project, options),
  }));
  const files = [
    { path: main, contents: JSON.stringify(summary, null, 2), language: "json" as const },
    ...family.map(({ project }) => ({
      path: filename(project),
      contents: JSON.stringify(project, null, 2),
      language: "json" as const,
    })),
  ];
  const bytes = zipBundle({
    name: "artboards",
    files,
    options,
    main,
    issues: [],
    install: [],
    leftOut: { layers: [], timelines: [] },
    buildFree: true,
  });
  save("artboards.zip", new Blob([bytes], { type: "application/zip" }));
}
function initial(project: Project) {
  const brief = sceneBriefSchema.parse(heroBrief);
  const title = project.elements.find((el) => el.id === "scene-title");
  if (title?.type !== "text") return brief;
  for (const role of ["title", "body", "action"] as const) {
    const el = project.elements.find((e) => e.id === "scene-" + role);
    if (el?.type === "text") brief.roles[role] = el.content;
    else if (role === "body") delete brief.roles.body;
  }
  const features = project.elements
    .filter((el) => el.id.startsWith("scene-feature-"))
    .map((el) => (el.type === "text" ? el.content : ""));
  if (features.length) {
    brief.template = "feature-grid";
    brief.roles.features = features;
  } else if (project.project.name.startsWith("product-showcase"))
    brief.template = "product-showcase";
  else if (project.project.name.startsWith("cta")) brief.template = "cta";
  const visual = project.elements.find((e) => e.id === "scene-visual");
  if (!visual) delete brief.roles.visual;
  if (visual?.type === "image")
    brief.roles.visual = {
      imageId: visual.id,
      alt: visual.alt,
      aspect: visual.frame.width / visual.frame.height,
    };
  const bg = (id: string) => project.elements.find((el) => el.id === id)?.style.backgroundColor;
  brief.brand.accent = bg("scene-action") ?? brief.brand.accent;
  brief.brand.surface = bg("scene-surface") ?? brief.brand.surface;
  brief.brand.foreground = title.style.color ?? brief.brand.foreground;
  brief.brand.font = title.style.fontFamily ?? brief.brand.font;
  brief.align = title.style.textAlign ?? "left";
  return brief;
}
function Review({ project, close }: { project: Project; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [original] = useState(project);
  const [brief, set] = useState(() => initial(project));
  const { roles, brand, template } = brief;
  const [choice, choose] = useState(0);
  const [replace, allow] = useState(false);
  const [error, fail] = useState("");
  const [family, show] = useState<SceneCandidate[]>([]);
  const [fit, setFit] = useState(() => original.elements.some((e) => e.id === "scene-title"));
  const needsConsent = !fit && !!(original.elements.length || original.timelines.length);
  const locked = original.elements.some((e) => e.locked);
  const mode = fit ? "fit" : "layout";
  useLayoutEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  useEffect(() => {
    let active = true;
    void document.fonts.ready.then(() => {
      if (!active) return;
      try {
        const candidates = withBrowserMetrics((metrics) =>
          composeScenes(original, { op: "composeScene", brief, mode }, metrics),
        );
        show(candidates);
        fail("");
      } catch (e) {
        show([]);
        const validation = sceneBriefSchema.safeParse(brief);
        const issue = validation.error?.issues[0];
        fail(
          issue
            ? issue.path.join(" · ") + " · " + issue.message
            : e instanceof Error
              ? e.message
              : "Check the brief.",
        );
      }
    });
    return () => {
      active = false;
    };
  }, [brief, original, mode]);
  const selected = family[choice];
  const options = loadExportOptions();
  const report = selected && analyzeExport(selected.project, options);
  function apply() {
    const doc = documentStore.getState();
    if (!selected || doc.project !== original)
      return fail("The document changed. Reopen Compose scene to review it.");
    const request: SceneRequest = { op: "composeScene", mode, brief, choice, replace };
    const plan = withBrowserMetrics((metrics) => planScene(original, request, metrics));
    if (!plan.ok) return fail(plan.issues[0]!.message);
    if (JSON.stringify(plan.project) !== JSON.stringify(selected.project))
      return fail("Measurements changed. Review the preview again.");
    doc.change("Apply scene", (draft) => {
      if (!plan.project.depth) delete draft.depth;
      Object.assign(draft, plan.project);
    });
    useSessionStore.getState().select(null);
    close();
  }
  function input(label: string, value: string, change: (v: string) => void, type = "text") {
    return (
      <label key={label} className="grid min-w-0 gap-1">
        {label}
        <input
          type={type}
          className={
            type === "color"
              ? "h-8 w-full cursor-pointer rounded-control border border-rule bg-raised p-1"
              : control
          }
          value={value}
          onChange={(e) => change(e.target.value)}
        />
      </label>
    );
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="compose-heading"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      className="m-auto max-h-[92dvh] w-[min(61rem,94vw)] overflow-auto rounded-lg border border-rule bg-surface text-body text-ink shadow-2xl backdrop:bg-black/60"
    >
      <header className="flex items-center justify-between border-b border-rule px-5 py-3">
        <h2 className="font-semibold" id="compose-heading">
          Compose scene
        </h2>
        <button className={action} onClick={close}>
          Close
        </button>
      </header>
      <div className="grid sm:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="grid min-w-0 content-start gap-3 border-rule p-4 sm:border-r">
          {original.elements.some((el) => el.id === "scene-title") && (
            <label>
              <input
                type="checkbox"
                checked={fit}
                onChange={(e) => {
                  setFit(e.target.checked);
                  allow(false);
                  set({ ...brief, pinned: [] });
                }}
              />{" "}
              Fit existing layers
            </label>
          )}
          <label>
            Template
            <Menu
              value={template}
              onChange={(e) => {
                const next = e.target.value as typeof template;
                const copy = { ...roles };
                if (next === "hero" || next === "product-showcase") copy.visual ??= "dashboard";
                else delete copy.visual;
                if (next === "feature-grid") copy.features ??= ["Design", "Animate", "Publish"];
                else delete copy.features;
                set({ ...brief, roles: copy, template: next });
              }}
            >
              {["hero", "feature-grid", "product-showcase", "cta"].map((t) => (
                <option key={t} value={t}>
                  {
                    {
                      hero: "Hero",
                      "feature-grid": "Feature grid",
                      "product-showcase": "Product showcase",
                      cta: "Call to action",
                    }[t]
                  }
                </option>
              ))}
            </Menu>
          </label>
          {roles.visual &&
            original.elements.some(
              (e) => e.type === "image" && e.src.startsWith("data:image/"),
            ) && (
              <label>
                Visual
                <Menu
                  value={typeof roles.visual === "object" ? roles.visual.imageId : ""}
                  onChange={(e) => {
                    const image = original.elements.find((el) => el.id === e.target.value);
                    set({
                      ...brief,
                      roles: {
                        ...roles,
                        visual:
                          image?.type === "image"
                            ? {
                                imageId: image.id,
                                alt: image.alt,
                                aspect: image.frame.width / image.frame.height,
                              }
                            : "dashboard",
                      },
                    });
                  }}
                >
                  <option value="">Dashboard</option>
                  {original.elements
                    .filter((el) => el.type === "image" && el.src.startsWith("data:image/"))
                    .map((el) => (
                      <option key={el.id} value={el.id}>
                        {el.name}
                      </option>
                    ))}
                </Menu>
              </label>
            )}
          {typeof roles.visual === "object" &&
            input("Image description", roles.visual.alt, (alt) => {
              if (typeof roles.visual === "object")
                set({ ...brief, roles: { ...roles, visual: { ...roles.visual, alt } } });
            })}
          {input("Headline", roles.title, (title) => set({ ...brief, roles: { ...roles, title } }))}
          {input("Body copy", roles.body ?? "", (body) =>
            set({ ...brief, roles: { ...roles, body: body || undefined } }),
          )}
          {input("Action label", roles.action, (action) =>
            set({ ...brief, roles: { ...roles, action } }),
          )}
          {roles.features?.map((v, i) =>
            input("Feature " + (i + 1), v, (value) =>
              set({
                ...brief,
                roles: { ...roles, features: roles.features!.map((s, j) => (i === j ? value : s)) },
              }),
            ),
          )}
          <div className="grid grid-cols-3 gap-2">
            {(["accent", "surface", "foreground"] as const).map((key) =>
              input(
                key === "foreground" ? "Text" : key === "accent" ? "Accent" : "Surface",
                brand[key],
                (value) => set({ ...brief, brand: { ...brand, [key]: value } }),
                "color",
              ),
            )}
          </div>
          <label>
            Font
            <Menu
              value={brand.font}
              onChange={(e) =>
                set({ ...brief, brand: { ...brand, font: e.target.value as typeof brand.font } })
              }
            >
              {Object.entries(FONT_STACKS).map(([id, font]) => (
                <option key={id} value={id}>
                  {font.label}
                </option>
              ))}
            </Menu>
          </label>
          <label>
            Type scale · {brand.typeScale}×
            <input
              className="block w-full"
              type="range"
              min=".75"
              max="2"
              step=".05"
              value={brand.typeScale}
              onChange={(e) =>
                set({ ...brief, brand: { ...brand, typeScale: Number(e.target.value) } })
              }
            />
          </label>
          <label>
            Spacing · {brand.spacing} px
            <input
              className="block w-full"
              type="range"
              min="4"
              max="20"
              value={brand.spacing}
              onChange={(e) =>
                set({ ...brief, brand: { ...brand, spacing: Number(e.target.value) } })
              }
            />
          </label>
          <div className="flex gap-1">
            {(["left", "center", "right"] as const).map((align) => (
              <button
                key={align}
                className={
                  action + " capitalize aria-pressed:border-accent aria-pressed:text-accent"
                }
                aria-pressed={brief.align === align}
                onClick={() => set({ ...brief, align })}
              >
                {align}
              </button>
            ))}
          </div>
          <label>
            <input
              type="checkbox"
              checked={brief.distribute}
              onChange={(e) => set({ ...brief, distribute: e.target.checked })}
            />{" "}
            Distribute vertically
          </label>
          {fit && roles.visual && (
            <label>
              <input
                type="checkbox"
                checked={brief.pinned.includes("scene-visual")}
                onChange={(e) =>
                  set({ ...brief, pinned: e.target.checked ? ["scene-visual"] : [] })
                }
              />{" "}
              Pin visual
            </label>
          )}
        </aside>
        <section className="grid min-w-0 content-start gap-3 p-4">
          <div role="group" aria-label="Artboard variants" className="flex flex-wrap gap-1">
            {family.map(({ project, variant }, i) => (
              <button
                key={i}
                aria-pressed={choice === i}
                className={action + " aria-pressed:border-accent aria-pressed:text-accent"}
                onClick={() => choose(i)}
              >
                {project.project.width} px · {variant ? "B" : "A"}
              </button>
            ))}
          </div>
          {error && <p role="alert">{error}</p>}
          {selected && (
            <>
              <div className="h-[min(38vh,23rem)] overflow-hidden rounded-control border border-rule">
                <PreviewFrame project={selected.project} time={0} active="" />
              </div>
              <p>
                {selected.rules.column} px column · {selected.rules.gutter} px margin ·{" "}
                {targetId(options)} ·{" "}
                {report?.decision === "allow"
                  ? "Ready to export"
                  : report?.decision === "review"
                    ? "Review export"
                    : "Export blocked"}
                {report?.issues[0] && <span className="block">{report.issues[0].suggestion}</span>}
              </p>
              <h3 className="font-semibold">Findings</h3>
              <div className="max-h-28 overflow-auto" aria-live="polite">
                {[...selected.resets, ...selected.findings].map((f, i) => (
                  <p key={i}>
                    {f.role} · {f.code} · {f.suggestion}
                  </p>
                ))}
                <p className="text-label text-ink-soft">
                  Likely focal point · {selected.focalHeuristic[0]?.role}. Review hierarchy
                  manually. Each size is a separate project.
                </p>
              </div>
              {needsConsent &&
                (locked ? (
                  <p>Locked layers prevent replacement. Save a separate copy.</p>
                ) : (
                  <label>
                    <input
                      type="checkbox"
                      checked={replace}
                      onChange={(e) => allow(e.target.checked)}
                    />{" "}
                    Replace current layers and timelines
                  </label>
                ))}
              <div className="flex gap-2">
                <button
                  className={action}
                  disabled={!!selected.resets.length}
                  onClick={() =>
                    save(
                      filename(selected.project),
                      new Blob([JSON.stringify(selected.project, null, 2)], {
                        type: "application/json",
                      }),
                    )
                  }
                >
                  Save a copy
                </button>
                <button
                  className={action}
                  disabled={family.some((item) => item.resets.length > 0)}
                  onClick={() => archive(family)}
                >
                  Save all sizes
                </button>
                <button
                  className={action}
                  disabled={!!selected.resets.length || (needsConsent && (!replace || locked))}
                  onClick={apply}
                >
                  Apply scene
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </dialog>
  );
}
