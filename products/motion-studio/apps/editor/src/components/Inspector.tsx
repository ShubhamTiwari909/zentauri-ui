import { SimulationPanel } from "./simulation/SimulationPanel";
import { DepthPanel } from "./depth/DepthPanel";
import { Composer } from "./composition/Composer";
import { BehaviorFields } from "./behavior/BehaviorFields";
import { EffectPreview } from "./effects/EffectPreview";
import { RecipeLibrary } from "./recipes/Library";
import {
  EFFECT_PROPERTIES,
  isEffect,
  supportsEffect,
  clipOwner,
  ANIMATABLE_PROPERTIES,
  isSpring,
  PRESET_CURVES,
  type AnimatableProperty,
  type Ease,
  type MotionElement,
  type Project,
  type PropertyValue,
  type SplitBy,
  type Stagger,
  type Track,
} from "@motion-studio/core";
import { Trash2 } from "lucide-react";
import {
  activeTimeline,
  animatedProperties,
  DEFAULT_SPRING,
  ELEMENT_KIND,
  elementById,
  formatValue,
  lastKeyMs,
  propertyLabel,
  timelineLabel,
  tracksIn,
} from "../lib/project";
import { frameToMs, msToFrame } from "../lib/time";
import { documentStore } from "../state/document-store";
import {
  addTrack,
  clampKeyTime,
  deleteKeyframe,
  deleteKeyframes,
  deleteTrack,
  fitSpringSegment,
  moveKeyframe,
  setKeysEase,
  setTrackPath,
  setTrackStagger,
  siblingPaths,
  updateKeyframe,
} from "../state/edits";
import { usePlaybackStore } from "../state/playback-store";
import { useSessionStore, type KeySelection } from "../state/session-store";
import { ElementIcon } from "./ElementIcon";
import { CurveEditor } from "./CurveEditor";
import { ElementFields } from "./ElementFields";
import { ColorField, NumberField, SelectField, TextField } from "./fields";
import { MultiLayerFields } from "./MultiLayerFields";
import { PresetList } from "./PresetList";
import { ParallaxFields } from "./ParallaxFields";
import { Section, iconAction } from "./Section";
import { SpringFields } from "./SpringFields";

const change = (...args: Parameters<ReturnType<typeof documentStore.getState>["change"]>) =>
  documentStore.getState().change(...args);

/** Opacity reads as a percentage; other numbers in their schema units. */
function numberSpec(property: AnimatableProperty) {
  if (isEffect(property)) {
    const { min, max, unit } = EFFECT_PROPERTIES[property];
    return {
      scale: 1,
      step: unit === "none" ? 0.01 : 0.1,
      min,
      max,
      suffix: unit === "none" ? "×" : unit,
    };
  }
  switch (property) {
    case "opacity":
    case "draw":
    case "along":
    case "grayscale":
      return { scale: 100, step: 1, min: 0, max: 100, suffix: "%" };
    case "brightness":
    case "saturate":
      return { scale: 100, step: 1, min: 0, max: 300, suffix: "%" };
    case "blur":
      return { scale: 1, step: 1, min: 0, max: 200, suffix: "px" };
    case "scale":
      return { scale: 1, step: 0.01, min: 0, suffix: "×" };
    case "rotate":
      return { scale: 1, step: 1, suffix: "°" };
    default:
      return { scale: 1, step: 1, suffix: "px" };
  }
}

function ValueField({
  property,
  value,
  onCommit,
  label = "Value",
}: {
  property: AnimatableProperty;
  value: PropertyValue;
  onCommit: (value: PropertyValue, coalesceKey: string) => void;
  label?: string;
}) {
  // A shape key is an outline: set it with "Morph to an SVG shape…" on the path.
  if (property === "shape")
    return (
      <p className="flex h-8 items-center text-label text-ink-soft">
        Shape · {formatValue("shape", value)}. Use Morph to an SVG shape on the path to set it.
      </p>
    );
  if (typeof value === "string")
    return <ColorField label={label} value={value} onCommit={onCommit} />;
  const spec = numberSpec(property);
  return (
    <NumberField
      label={label}
      value={value * spec.scale}
      step={spec.step}
      suffix={spec.suffix}
      {...(spec.min !== undefined && { min: spec.min })}
      {...(spec.max !== undefined && { max: spec.max })}
      onCommit={(next, key) => onCommit(next / spec.scale, key)}
    />
  );
}

const STAGGER_FROM: { id: Stagger["from"]; label: string }[] = [
  { id: "first", label: "First" },
  { id: "last", label: "Last" },
  { id: "center", label: "Middle" },
];

/** An along track's path, from the path layers beside the layer, and whether it turns with it. */
function AlongFields({ project, track }: { project: Project; track: Track }) {
  const path = track.path;
  if (!path) return null;
  const apply = (next: { target: string; orient: boolean }, label: string) => {
    const recipe = setTrackPath(project, track.id, next);
    if (recipe) change(label, recipe);
  };
  return (
    <div className="grid gap-2 pb-2">
      <SelectField
        label="Path"
        value={path.target}
        onChange={(target) => apply({ ...path, target }, "Follow another path")}
      >
        {siblingPaths(project, track.target).map((candidate) => (
          <option key={candidate.id} value={candidate.id}>
            {candidate.name}
          </option>
        ))}
      </SelectField>
      <label className="flex items-center gap-2 text-label text-ink">
        <input
          type="checkbox"
          checked={path.orient}
          onChange={(event) =>
            apply({ ...path, orient: event.target.checked }, "Turn with the path")
          }
          className="accent-accent"
        />
        Turn with the path
      </label>
      <p className="text-label text-ink-soft">
        The layer's centre travels its path's first outline: 0% at its start, 100% at its end.
      </p>
    </div>
  );
}

/**
 * A text's track can split it (schema v6): its letters or words play in turn, from the first,
 * the last or the middle, `each` ms apart, instead of the text moving as one.
 */
function SplitFields({ project, track }: { project: Project; track: Track }) {
  const stagger = track.stagger;
  const apply = (next: Stagger | undefined, key?: string) => {
    const recipe = setTrackStagger(project, track.id, next);
    if (!recipe) return;
    change(
      next ? "Split text" : "Stop splitting text",
      recipe,
      key ? { coalesceKey: key } : undefined,
    );
  };
  const can = (by: "letter" | "word" | "line") =>
    stagger?.by === by ||
    setTrackStagger(project, track.id, { each: 40, from: "first", ...stagger, by }) !== null;
  return (
    <div className="grid gap-2 pb-2">
      <SelectField
        label="Split"
        value={stagger?.by ?? "off"}
        onChange={(value) =>
          apply(
            value === "off"
              ? undefined
              : {
                  each: stagger?.each ?? { letter: 40, word: 120, line: 200 }[value as SplitBy],
                  from: stagger?.from ?? "first",
                  by: value as SplitBy,
                },
          )
        }
      >
        <option value="off">Off: the text as one</option>
        <option value="letter" disabled={!can("letter")}>
          Letters, in turn
        </option>
        <option value="word" disabled={!can("word")}>
          Words, in turn
        </option>
        <option value="line" disabled={!can("line")}>
          Lines, in turn
        </option>
      </SelectField>
      {stagger ? (
        <div className="grid grid-cols-2 gap-2">
          <SelectField
            label="From"
            value={stagger.from}
            onChange={(value) => apply({ ...stagger, from: value as Stagger["from"] })}
          >
            {STAGGER_FROM.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </SelectField>
          <NumberField
            label="Each"
            value={stagger.each}
            min={1}
            max={5000}
            suffix="ms"
            onCommit={(each, key) =>
              apply({ ...stagger, each: Math.round(each) }, `split:${track.id}:${key}`)
            }
          />
        </div>
      ) : (
        !can("letter") &&
        !can("word") && (
          <p className="text-label text-ink-soft">
            This property plays on the whole text; letters and words take opacity, movement, scale,
            rotation and filters.
          </p>
        )
      )}
    </div>
  );
}

/** A group's track can stagger over the group's layers instead of moving the group. */
function StaggerFields({ project, track }: { project: Project; track: Track }) {
  const stagger = track.stagger;
  const apply = (next: Stagger | undefined, key?: string) => {
    const recipe = setTrackStagger(project, track.id, next);
    if (!recipe) return;
    change(
      next ? "Stagger layers" : "Stop staggering",
      recipe,
      key ? { coalesceKey: key } : undefined,
    );
  };
  const blocked =
    !stagger && setTrackStagger(project, track.id, { each: 80, from: "first" }) === null;
  return (
    <div className="grid grid-cols-2 gap-2 pb-2">
      <SelectField
        label="Stagger"
        value={stagger?.from ?? "off"}
        onChange={(value) =>
          apply(
            value === "off"
              ? undefined
              : { each: stagger?.each ?? 80, from: value as Stagger["from"] },
          )
        }
      >
        <option value="off">Off</option>
        {STAGGER_FROM.map((option) => (
          <option key={option.id} value={option.id} disabled={blocked}>
            {option.label}
          </option>
        ))}
      </SelectField>
      {stagger ? (
        <NumberField
          label="Each"
          value={stagger.each}
          min={1}
          max={5000}
          suffix="ms"
          onCommit={(each, key) =>
            apply({ ...stagger, each: Math.round(each) }, `stagger:${track.id}:${key}`)
          }
        />
      ) : (
        <p className="self-center text-label text-ink-soft">
          {blocked ? "A layer in it animates this itself." : "Moves the group as one."}
        </p>
      )}
    </div>
  );
}

function AnimationList({ project, element }: { project: Project; element: MotionElement }) {
  const activeId = useSessionStore((state) => state.activeTimelineId);
  const setActiveTimeline = useSessionStore((state) => state.setActiveTimeline);
  const timeline = activeTimeline(project, activeId);
  const tracks = tracksIn(timeline, element.id);
  const taken = animatedProperties(project, element.id);
  // Draw reveals a path's stroke; a path has no box to fill.
  const available = ANIMATABLE_PROPERTIES.filter(
    (property) =>
      (!element.behavior || property === "opacity") &&
      !taken.has(property) &&
      (!isEffect(property) ||
        (supportsEffect(element.type, property, element.style.effects) &&
          (!clipOwner(property) ||
            ![...taken].some((k) => clipOwner(k) && clipOwner(k) !== clipOwner(property))))) &&
      (property === "draw" || property === "shape"
        ? element.type === "path"
        : property === "along"
          ? siblingPaths(project, element.id).length > 0 && !taken.has("x") && !taken.has("y")
          : !(property === "backgroundColor" && element.type === "path")),
  );
  // Tracks on this layer in the project's other timelines, to jump to.
  const elsewhere = project.timelines
    .filter((other) => other.id !== timeline?.id)
    .flatMap((other) => tracksIn(other, element.id).map((track) => ({ other, track })));
  const selectKey = useSessionStore((state) => state.selectKey);

  const animate = (property: AnimatableProperty) => {
    const result = addTrack(
      project,
      element.id,
      property,
      usePlaybackStore.getState().time,
      timeline?.id,
    );
    if (!result) return;
    change(`Animate ${propertyLabel(property)}`, result.recipe);
    const t =
      Math.max(0, Math.round(usePlaybackStore.getState().time)) +
      (property === "draw" ? 1000 : 500);
    selectKey(element.id, { trackId: result.id, t });
  };

  return (
    <Section
      title={`Animation · ${tracks.length} ${tracks.length === 1 ? "track" : "tracks"}`}
      action={
        <span
          className="truncate text-label text-ink-soft"
          title="The timeline being edited: switch timelines under the canvas"
        >
          {timeline ? timelineLabel(project, timeline) : "On load"}
        </span>
      }
    >
      {tracks.length === 0 && (
        <p className="mb-3 text-ink-soft">
          {timeline && timeline.trigger.type !== "load"
            ? "Nothing on this layer plays in this timeline yet."
            : "No tracks. This element stays still."}
        </p>
      )}
      <ul className="mb-3">
        {tracks.map((track) => (
          <li key={track.id} className="border-t border-rule-faint first:border-t-0">
            <div className="flex h-8 items-center gap-2">
              <span className="font-medium">{propertyLabel(track.property)}</span>
              <span className="ml-auto font-mono text-label text-accent">
                {track.keyframes.length} keys · f{msToFrame(track.keyframes[0]!.t)}–
                {msToFrame(track.keyframes.at(-1)!.t)}
              </span>
              <button
                type="button"
                aria-label={`Remove ${propertyLabel(track.property)} animation`}
                title="Remove this track"
                onClick={() =>
                  change(`Remove ${propertyLabel(track.property)} track`, deleteTrack(track.id))
                }
                className={iconAction}
              >
                <Trash2 size={13} strokeWidth={1.75} aria-hidden />
              </button>
            </div>
            {element.type === "group" && !isEffect(track.property) && (
              <StaggerFields project={project} track={track} />
            )}
            {element.type === "text" && !isEffect(track.property) && (
              <SplitFields project={project} track={track} />
            )}
            {track.property === "along" && <AlongFields project={project} track={track} />}
          </li>
        ))}
      </ul>
      {elsewhere.length > 0 && (
        <ul className="mb-3 grid gap-1" aria-label="In other timelines">
          {elsewhere.map(({ other, track }) => (
            <li key={track.id} className="flex items-center gap-2 text-label text-ink-soft">
              <span>
                {propertyLabel(track.property)} plays in {timelineLabel(project, other)}
              </span>
              <button
                type="button"
                className="ml-auto font-semibold text-accent hover:underline"
                onClick={() => setActiveTimeline(other.id)}
              >
                Show
              </button>
            </li>
          ))}
        </ul>
      )}
      {(element.type === "rect" || element.type === "text") && (
        <BehaviorFields key={"behavior-" + element.id} project={project} element={element} />
      )}
      <EffectPreview
        key={element.id}
        project={project}
        element={element}
        timelineId={timeline?.id}
      />
      {available.length > 0 && (
        <SelectField
          label="Animate"
          value=""
          onChange={(value) => animate(value as AnimatableProperty)}
        >
          <option value="" disabled>
            Add a property…
          </option>
          {available.map((property) => (
            <option key={property} value={property}>
              {propertyLabel(property)}
            </option>
          ))}
        </SelectField>
      )}
    </Section>
  );
}

const EASE_OPTIONS = ["linear", "easeIn", "easeOut", "easeInOut", "custom", "spring"] as const;
const EASE_NAMES: Record<(typeof EASE_OPTIONS)[number], string> = {
  linear: "Linear",
  easeIn: "Ease in",
  easeOut: "Ease out",
  easeInOut: "Ease in-out",
  custom: "Cubic-bezier",
  spring: "Spring",
};

/** The control points an ease draws as: a preset's curve, a custom curve, or the diagonal. */
function easeCurve(ease: Ease | undefined): readonly number[] {
  if (ease === undefined || ease === "linear" || isSpring(ease)) return [0, 0, 1, 1];
  return typeof ease === "string" ? PRESET_CURVES[ease] : ease;
}

const easeKindOf = (ease: Ease | undefined) =>
  ease === undefined
    ? "linear"
    : typeof ease === "string"
      ? ease
      : isSpring(ease)
        ? "spring"
        : "custom";

/** The ease a choice in the Ease menu stands for, starting from the current one. */
function easeFor(choice: string, current: Ease | undefined): Ease {
  if (choice === "spring") return isSpring(current) ? current : DEFAULT_SPRING;
  if (choice === "custom") {
    const curve = easeCurve(current);
    return [curve[0]!, curve[1]!, curve[2]!, curve[3]!];
  }
  return choice as Ease;
}

/** One ease for several selected keys; shows the first segment key's curve. */
function MultiKeyFields({ project, keys }: { project: Project; keys: KeySelection[] }) {
  const selectKeys = useSessionStore((state) => state.selectKeys);
  const tracks = new Map(project.timelines.flatMap((t) => t.tracks).map((t) => [t.id, t]));
  const first = keys
    .map((key) => {
      const track = tracks.get(key.trackId);
      const index = track?.keyframes.findIndex((k) => k.t === key.t) ?? -1;
      return track && index > -1 && index < track.keyframes.length - 1
        ? track.keyframes[index]
        : undefined;
    })
    .find(Boolean);
  const setEase = (ease: Ease, coalesceKey?: string) =>
    change("Set ease", setKeysEase(keys, ease), coalesceKey ? { coalesceKey } : undefined);

  return (
    <Section
      title={`Keyframes · ${keys.length} selected`}
      action={
        <button
          type="button"
          aria-label="Delete selected keyframes"
          title="Delete selected keyframes (Delete)"
          onClick={() => {
            change("Delete keyframes", deleteKeyframes(keys));
            selectKeys(null, []);
          }}
          className={iconAction}
        >
          <Trash2 size={13} strokeWidth={1.75} aria-hidden />
        </button>
      }
    >
      {first ? (
        <div className="grid gap-2">
          <SelectField
            label="Ease"
            value={easeKindOf(first.ease)}
            onChange={(value) => setEase(easeFor(value, first.ease))}
          >
            {EASE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {EASE_NAMES[option]}
              </option>
            ))}
          </SelectField>
          {isSpring(first.ease) ? (
            <SpringFields
              spring={first.ease}
              onChange={(next, coalesceKey) => setEase(next, `ease-many:${coalesceKey}`)}
            />
          ) : (
            <CurveEditor
              label="Ease curve for every selected segment"
              curve={easeCurve(first.ease)}
              onChange={(next, coalesceKey) => setEase(next, `ease-many:${coalesceKey}`)}
            />
          )}
          <p className="text-label text-ink-soft">
            Applies to every selected key that starts a segment. Copy with ⌘C, paste at the playhead
            with ⌘V.
          </p>
        </div>
      ) : (
        <p className="text-ink-soft">
          These keys all end their tracks, so they have no ease. Copy with ⌘C, delete with Delete.
        </p>
      )}
    </Section>
  );
}

function KeyframeFields({
  track,
  selection,
  elementId,
}: {
  track: Track;
  selection: KeySelection;
  elementId: string;
}) {
  const selectKey = useSessionStore((state) => state.selectKey);
  const index = track.keyframes.findIndex((key) => key.t === selection.t);
  const key = track.keyframes[index];
  if (!key) return null;
  const last = index === track.keyframes.length - 1;
  const easeKind = easeKindOf(key.ease);
  const curve = easeCurve(key.ease);

  const setEase = (ease: Ease, coalesceKey?: string) =>
    change(
      "Set ease",
      updateKeyframe(track.id, key.t, { ease }),
      coalesceKey ? { coalesceKey } : undefined,
    );

  return (
    <Section
      title={`Keyframe · ${propertyLabel(track.property)}`}
      action={
        <button
          type="button"
          aria-label="Delete keyframe"
          title="Delete keyframe (Delete)"
          onClick={() => {
            change("Delete keyframe", deleteKeyframe(track.id, key.t));
            selectKey(elementId, null);
          }}
          className={iconAction}
        >
          <Trash2 size={13} strokeWidth={1.75} aria-hidden />
        </button>
      }
    >
      <div className="grid gap-2">
        <NumberField
          label="Frame"
          value={msToFrame(key.t)}
          min={0}
          onCommit={(frame, coalesceKey) => {
            const landed = clampKeyTime(track, key.t, frameToMs(frame));
            change("Move keyframe", moveKeyframe(track.id, key.t, landed), {
              coalesceKey: `key:${coalesceKey}`,
            });
            selectKey(elementId, { trackId: track.id, t: landed });
          }}
        />
        <ValueField
          property={track.property}
          value={key.v}
          onCommit={(v, coalesceKey) =>
            change("Set keyframe value", updateKeyframe(track.id, key.t, { v }), {
              coalesceKey: `${track.id}@${key.t}:${coalesceKey}`,
            })
          }
        />
        {last ? (
          <p className="text-label text-ink-soft">
            The last key ends the track, so it has no ease.
          </p>
        ) : (
          <>
            <SelectField
              label="Ease"
              value={easeKind}
              onChange={(value) => setEase(easeFor(value, key.ease))}
            >
              {EASE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {EASE_NAMES[option]}
                </option>
              ))}
            </SelectField>
            {isSpring(key.ease) ? (
              <SpringFields
                spring={key.ease}
                segmentMs={track.keyframes[index + 1]!.t - key.t}
                onChange={(next, coalesceKey) =>
                  setEase(next, `ease:${track.id}@${key.t}:${coalesceKey}`)
                }
                onFit={() => {
                  const fit = fitSpringSegment(documentStore.getState().project!, track.id, key.t);
                  if (fit) change("Fit segment to spring", fit.recipe);
                }}
              />
            ) : (
              <CurveEditor
                label={`Ease curve for the segment starting at frame ${msToFrame(key.t)}`}
                curve={curve}
                onChange={(next, coalesceKey) =>
                  setEase(next, `ease:${track.id}@${key.t}:${coalesceKey}`)
                }
              />
            )}
            {easeKind === "custom" && (
              <div className="grid grid-cols-2 gap-2">
                {(["x1", "y1", "x2", "y2"] as const).map((name, i) => (
                  <NumberField
                    key={name}
                    label={name}
                    value={curve[i]!}
                    step={0.01}
                    {...(i % 2 === 0 && { min: 0, max: 1 })}
                    onCommit={(value, coalesceKey) => {
                      const next = [...curve] as [number, number, number, number];
                      next[i] = value;
                      setEase(next, `ease:${track.id}@${key.t}:${coalesceKey}`);
                    }}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </Section>
  );
}

function ProjectFields({ project }: { project: Project }) {
  const trackCount = project.timelines.reduce((sum, timeline) => sum + timeline.tracks.length, 0);
  return (
    <>
      <div className="flex h-10 shrink-0 items-center border-b border-rule px-4">
        <h2 className="truncate font-semibold">{project.project.name}</h2>
        <span className="ml-auto label-caps">Project</span>
      </div>
      <Section title="Project">
        <div className="grid gap-2">
          <TextField
            label="Name"
            value={project.project.name}
            required
            onCommit={(value, key) =>
              change("Rename project", (draft) => void (draft.project.name = value), {
                coalesceKey: `project:${key}`,
              })
            }
          />
          <div className="grid grid-cols-2 gap-2">
            {(["width", "height"] as const).map((field) => (
              <NumberField
                key={field}
                label={field === "width" ? "W" : "H"}
                value={project.project[field]}
                min={1}
                onCommit={(value, key) =>
                  change(
                    "Resize artboard",
                    (draft) => void (draft.project[field] = Math.round(value)),
                    {
                      coalesceKey: `project:${key}`,
                    },
                  )
                }
              />
            ))}
          </div>
        </div>
        <p className="mt-3 text-ink-soft">
          {project.elements.length} layers, {trackCount} tracks, runs{" "}
          {(lastKeyMs(project) / 1000).toFixed(2)} s. Select a layer to edit it.
        </p>
      </Section>
    </>
  );
}

export function Inspector({ project }: { project: Project }) {
  const selectedId = useSessionStore((state) => state.selectedId);
  const selectedIds = useSessionStore((state) => state.selectedIds);
  const selectedKeys = useSessionStore((state) => state.selectedKeys);
  const selectedKey = selectedKeys.length === 1 ? selectedKeys[0] : undefined;
  const element = selectedId ? elementById(project, selectedId) : undefined;
  const keyTrack = selectedKey
    ? project.timelines
        .flatMap((timeline) => timeline.tracks)
        .find((track) => track.id === selectedKey.trackId)
    : undefined;

  return (
    // Relative, so screen-reader-only labels and file inputs (positioned absolutely) are placed,
    // scrolled and clipped here, not against the whole page, which they would make scroll.
    <aside
      aria-label="Inspector"
      className="relative flex min-h-0 flex-col overflow-y-auto border-l border-rule bg-surface"
    >
      <DepthPanel project={project} />
      {!selectedKey && <SimulationPanel project={project} />}
      <Composer project={project} />
      {selectedIds.length > 1 ? (
        <>
          <div className="flex h-10 shrink-0 items-center gap-2 border-b border-rule px-4">
            <h2 className="truncate font-semibold">{selectedIds.length} layers</h2>
            <span className="ml-auto label-caps">Selection</span>
          </div>
          {selectedKeys.length > 1 && <MultiKeyFields project={project} keys={selectedKeys} />}
          <MultiLayerFields elements={project.elements.filter((e) => selectedIds.includes(e.id))} />
          <RecipeLibrary project={project} />
        </>
      ) : element ? (
        <>
          <div className="flex h-10 shrink-0 items-center gap-2 border-b border-rule px-4">
            <ElementIcon type={element.type} />
            <h2 className="truncate font-semibold">{element.name}</h2>
            <span className="ml-auto label-caps">{ELEMENT_KIND[element.type]}</span>
          </div>
          {keyTrack && selectedKey && (
            <KeyframeFields track={keyTrack} selection={selectedKey} elementId={element.id} />
          )}
          {selectedKeys.length > 1 && <MultiKeyFields project={project} keys={selectedKeys} />}
          {selectedKey && <SimulationPanel project={project} />}
          <AnimationList project={project} element={element} />
          <PresetList project={project} element={element} />
          <ParallaxFields key={element.id} project={project} element={element} />
          <ElementFields element={element} />
        </>
      ) : (
        <ProjectFields project={project} />
      )}
    </aside>
  );
}
