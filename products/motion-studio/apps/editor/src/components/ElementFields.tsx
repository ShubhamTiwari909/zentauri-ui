import { FONT_STACKS, type FontStackId, type MotionElement } from "@motion-studio/core";
import { AlignCenter, AlignLeft, AlignRight, Trash2 } from "lucide-react";
import { documentStore } from "../state/document-store";
import { useRef } from "react";
import { morphShapes } from "../lib/morph";
import { activeTimeline } from "../lib/project";
import { readSvg } from "../lib/svg-import";
import { morphTo, updateElement } from "../state/edits";
import { useSaveStatus } from "../state/persistence";
import { usePlaybackStore } from "../state/playback-store";
import { useSessionStore } from "../state/session-store";
import { setFrame } from "../state/layout-edits";
import { alignSelection } from "../state/actions";
import { ALIGN, alignButton } from "../lib/align-options";
import {
  ColorField,
  NumberField,
  SegmentedField,
  SelectField,
  TextAreaField,
  TextField,
} from "./fields";
import { Section, iconAction, textAction } from "./Section";
import { EffectsFields, ImageFields, TextStyleFields } from "./StyleFields";

type Style = MotionElement["style"];
type Gradient = NonNullable<Style["gradient"]>;
type Shadow = NonNullable<Style["shadows"]>[number];

const change = (...args: Parameters<ReturnType<typeof documentStore.getState>["change"]>) =>
  documentStore.getState().change(...args);

const NEW_SHADOW: Shadow = { x: 0, y: 8, blur: 24, spread: 0, color: "#16130f33" };
const MAX_SHADOWS = 4;
const MAX_STOPS = 8;
/** Sides in CSS order: top, right, bottom, left. */
const SIDES = ["Top", "Right", "Bottom", "Left"] as const;
const CORNERS = ["TL", "TR", "BR", "BL"] as const;

/**
 * The selected layer's own fields: name and content, frame and rotation, then its static look.
 * Every field edit is one undo step per focus (see fields.tsx).
 */
export function ElementFields({ element }: { element: MotionElement }) {
  /** Edit the element; `key` merges the edits made during one focus of a field. */
  const edit = (label: string, update: (target: MotionElement) => void, key?: string) =>
    change(
      label,
      updateElement(element.id, update),
      key ? { coalesceKey: `${element.id}:${key}` } : undefined,
    );
  const editStyle = (label: string, update: (style: Style) => void, key?: string) =>
    edit(label, (target) => update(target.style), key);
  const { frame, style } = element;

  return (
    <>
      <Section title="Element">
        <div className="grid gap-2">
          <TextField
            label="Name"
            value={element.name}
            required
            onCommit={(value, key) => edit("Rename", (e) => void (e.name = value), key)}
          />
          {element.type === "image" && (
            <>
              <TextField
                label="Alt"
                value={element.alt}
                onCommit={(value, key) =>
                  edit(
                    "Edit alt text",
                    (e) => {
                      if (e.type === "image") e.alt = value;
                    },
                    key,
                  )
                }
              />
              <p className="text-label text-ink-soft">
                {element.src.startsWith("data:")
                  ? `Embedded in the project file, ${Math.round((element.src.length * 3) / 4 / 1024)} KB.`
                  : element.src}
              </p>
            </>
          )}
          {element.type === "group" && (
            <p className="text-label text-ink-soft">
              Moves, scales and rotates its layers together. Double-click on the canvas to pick a
              layer inside it.
            </p>
          )}
        </div>
      </Section>

      <Section title="Frame">
        <div className="grid grid-cols-2 gap-2">
          {(["x", "y", "width", "height"] as const).map((field) => (
            <NumberField
              key={field}
              label={{ x: "X", y: "Y", width: "W", height: "H" }[field]}
              value={frame[field]}
              {...((field === "width" || field === "height") && { min: 1 })}
              onCommit={(value, key) =>
                edit(`Set ${field}`, (e) => void (e.frame[field] = value), key)
              }
            />
          ))}
          <NumberField
            label="Rotate"
            value={frame.rotation ?? 0}
            min={-180}
            max={180}
            suffix="°"
            onCommit={(value, key) =>
              change("Rotate", setFrame(element.id, { rotation: value }), {
                coalesceKey: `${element.id}:${key}`,
              })
            }
          />
        </div>
        {/* One layer aligns to its container: the artboard, or the group it sits in. */}
        <div
          className="mt-3 grid grid-cols-6 gap-1"
          role="group"
          aria-label={element.parentId ? "Align in its group" : "Align to the artboard"}
        >
          {ALIGN.map(({ edge, Icon }) => {
            const where = element.parentId ? "its group" : "the artboard";
            const name = {
              left: `Align to the left of ${where}`,
              hcenter: `Centre across ${where}`,
              right: `Align to the right of ${where}`,
              top: `Align to the top of ${where}`,
              vcenter: `Centre down ${where}`,
              bottom: `Align to the bottom of ${where}`,
            }[edge];
            return (
              <button
                key={edge}
                type="button"
                onClick={() => alignSelection(edge)}
                aria-label={name}
                title={name}
                className={alignButton}
              >
                <Icon size={14} strokeWidth={1.75} aria-hidden />
              </button>
            );
          })}
        </div>
      </Section>

      {element.type === "text" && (
        <TypographyFields element={element} style={style} editStyle={editStyle} edit={edit} />
      )}
      {element.type === "path" && (
        <PathFields element={element} style={style} editStyle={editStyle} />
      )}
      {element.type !== "group" && element.type !== "path" && (
        <>
          {element.type === "image" && <ImageFields style={style} editStyle={editStyle} />}
          <FillFields style={style} editStyle={editStyle} />
          <BorderFields element={element} style={style} editStyle={editStyle} />
          <ShadowFields element={element} style={style} editStyle={editStyle} />
        </>
      )}
      <EffectsFields style={style} editStyle={editStyle} />
    </>
  );
}

type EditStyle = (label: string, update: (style: Style) => void, key?: string) => void;

function TypographyFields({
  element,
  style,
  editStyle,
  edit,
}: {
  element: Extract<MotionElement, { type: "text" }>;
  style: Style;
  editStyle: EditStyle;
  edit: (label: string, update: (target: MotionElement) => void, key?: string) => void;
}) {
  return (
    <Section title="Text">
      <div className="grid gap-2">
        <TextAreaField
          label="Content"
          value={element.content}
          onCommit={(value, key) =>
            edit(
              "Edit text",
              (e) => {
                if (e.type === "text") e.content = value;
              },
              key,
            )
          }
        />
        <SelectField
          label="Font"
          value={style.fontFamily ?? "system"}
          onChange={(value) =>
            editStyle("Set font", (s) => void (s.fontFamily = value as FontStackId))
          }
        >
          {Object.entries(FONT_STACKS).map(([id, stack]) => (
            <option key={id} value={id}>
              {stack.label}
            </option>
          ))}
        </SelectField>
        <div className="grid grid-cols-2 gap-2">
          <NumberField
            label="Size"
            value={style.fontSize ?? 16}
            min={1}
            suffix="px"
            onCommit={(value, key) =>
              editStyle("Set font size", (s) => void (s.fontSize = value), key)
            }
          />
          <SelectField
            label="Weight"
            value={String(style.fontWeight ?? 400)}
            onChange={(value) =>
              editStyle("Set weight", (s) => void (s.fontWeight = Number(value)))
            }
          >
            {[300, 400, 500, 600, 700, 800, 900].map((weight) => (
              <option key={weight} value={weight}>
                {weight}
              </option>
            ))}
          </SelectField>
          <NumberField
            label="Line"
            value={style.lineHeight ?? 1.1}
            min={0.5}
            max={4}
            step={0.05}
            suffix="×"
            onCommit={(value, key) =>
              editStyle("Set line height", (s) => void (s.lineHeight = value), key)
            }
          />
          <NumberField
            label="Track"
            value={style.letterSpacing ?? 0}
            min={-0.2}
            max={1}
            step={0.01}
            suffix="em"
            onCommit={(value, key) =>
              editStyle(
                "Set letter spacing",
                (s) => {
                  if (value === 0) delete s.letterSpacing;
                  else s.letterSpacing = value;
                },
                key,
              )
            }
          />
        </div>
        <SegmentedField
          label="Align"
          value={style.textAlign ?? "left"}
          options={[
            { id: "left", label: "Align left", icon: <AlignLeft size={14} aria-hidden /> },
            { id: "center", label: "Align centre", icon: <AlignCenter size={14} aria-hidden /> },
            { id: "right", label: "Align right", icon: <AlignRight size={14} aria-hidden /> },
          ]}
          onChange={(value) => editStyle("Align text", (s) => void (s.textAlign = value))}
        />
        <TextStyleFields style={style} editStyle={editStyle} />
        <ColorField
          label="Colour"
          value={style.color ?? "#16130f"}
          onCommit={(value, key) =>
            editStyle("Set text colour", (s) => void (s.color = value), key)
          }
        />
      </div>
    </Section>
  );
}

/**
 * A path's stroke and fill (schema v5). The stroke keeps its width however the frame stretches
 * the path; the Draw property, under Animate, reveals the stroke.
 */
function PathFields({
  element,
  style,
  editStyle,
}: {
  element: Extract<MotionElement, { type: "path" }>;
  style: Style;
  editStyle: EditStyle;
}) {
  return (
    <Section
      title="Stroke"
      action={
        <button
          type="button"
          className={textAction}
          onClick={() =>
            editStyle(style.fill ? "Remove fill" : "Add fill", (s) => {
              if (s.fill) delete s.fill;
              else s.fill = s.stroke ?? "#16130f";
            })
          }
        >
          {style.fill ? "Remove fill" : "Add fill"}
        </button>
      }
    >
      <div className="grid gap-2">
        <ColorField
          label="Colour"
          value={style.stroke ?? "#16130f"}
          onCommit={(value, key) => editStyle("Set stroke", (s) => void (s.stroke = value), key)}
        />
        <div className="grid grid-cols-2 gap-2">
          <NumberField
            label="Width"
            value={style.strokeWidth ?? 4}
            min={0}
            max={200}
            step={0.5}
            suffix="px"
            onCommit={(value, key) =>
              editStyle("Set stroke width", (s) => void (s.strokeWidth = value), key)
            }
          />
          <SelectField
            label="Cap"
            value={style.strokeLinecap ?? "round"}
            onChange={(value) =>
              editStyle(
                "Set line cap",
                (s) => void (s.strokeLinecap = value as NonNullable<Style["strokeLinecap"]>),
              )
            }
          >
            <option value="round">Round</option>
            <option value="butt">Flat</option>
            <option value="square">Square</option>
          </SelectField>
        </div>
        {style.fill && (
          <ColorField
            label="Fill"
            value={style.fill}
            onCommit={(value, key) => editStyle("Set fill", (s) => void (s.fill = value), key)}
          />
        )}
        <NumberField
          label="Opacity"
          value={(style.opacity ?? 1) * 100}
          min={0}
          max={100}
          suffix="%"
          onCommit={(value, key) =>
            editStyle("Set opacity", (s) => void (s.opacity = value / 100), key)
          }
        />
        <MorphAction element={element} />
        <p className="text-label text-ink-soft">
          Animate <span className="font-semibold text-ink">Draw</span> to reveal the stroke, from 0%
          to 100% of its length. Its shape is {element.d.length.toLocaleString()} characters of SVG
          path data.
        </p>
      </div>
    </Section>
  );
}

/**
 * Morph to the first shape in an SVG file, keyed at the playhead in the timeline being edited.
 * Both outlines are resampled to matching points first (lib/morph), so any two shapes morph.
 */
function MorphAction({ element }: { element: Extract<MotionElement, { type: "path" }> }) {
  const input = useRef<HTMLInputElement>(null);
  const morph = async (file: File) => {
    const project = documentStore.getState().project;
    if (!project) return;
    let svg: ReturnType<typeof readSvg>;
    try {
      svg = readSvg(await file.text());
    } catch (error) {
      useSaveStatus.setState({ message: `${file.name} ${(error as Error).message}.` });
      return;
    }
    const shape = svg.shapes[0]!;
    const result = morphTo(
      project,
      element.id,
      activeTimeline(project, useSessionStore.getState().activeTimelineId)?.id ?? null,
      usePlaybackStore.getState().time,
      (existing) => morphShapes(existing, element.viewBox, { d: shape.d, viewBox: svg.viewBox }),
    );
    if ("error" in result) {
      useSaveStatus.setState({ message: result.error });
      return;
    }
    change("Morph shape", result.recipe);
    useSessionStore.getState().selectKey(element.id, { trackId: result.trackId, t: result.t });
  };
  return (
    <>
      <button
        type="button"
        onClick={() => input.current?.click()}
        title="Pick an SVG: its first shape becomes a key this path morphs to, at the playhead"
        className={`${textAction} justify-self-start`}
      >
        Morph to an SVG shape…
      </button>
      <input
        ref={input}
        type="file"
        accept=".svg,image/svg+xml"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        aria-label="SVG shape to morph to"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void morph(file);
          event.target.value = "";
        }}
      />
    </>
  );
}

function FillFields({ style, editStyle }: { style: Style; editStyle: EditStyle }) {
  const gradient = style.gradient;
  const setGradient = (label: string, update: (g: Gradient) => void, key?: string) =>
    editStyle(
      label,
      (s) => {
        if (s.gradient) update(s.gradient);
      },
      key,
    );

  return (
    <Section
      title="Fill"
      action={
        <button
          type="button"
          className={textAction}
          onClick={() =>
            editStyle(gradient ? "Remove gradient" : "Add gradient", (s) => {
              if (s.gradient) delete s.gradient;
              else {
                // Start as a fade of the current fill, so the new gradient is visible at once.
                const fill = s.backgroundColor?.slice(0, 7) ?? "#16130f";
                s.gradient = {
                  type: "linear",
                  angle: 180,
                  stops: [
                    { color: fill, at: 0 },
                    { color: `${fill}00`, at: 1 },
                  ],
                };
              }
            })
          }
        >
          {gradient ? "Remove gradient" : "Add gradient"}
        </button>
      }
    >
      <div className="grid gap-2">
        <ColorField
          label="Fill"
          value={style.backgroundColor ?? "#00000000"}
          onCommit={(value, key) =>
            editStyle("Set fill", (s) => void (s.backgroundColor = value), key)
          }
        />
        {gradient && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <SelectField
                label="Type"
                value={gradient.type}
                onChange={(value) =>
                  setGradient("Set gradient type", (g) => void (g.type = value as Gradient["type"]))
                }
              >
                <option value="linear">Linear</option>
                <option value="radial">Radial</option>
              </SelectField>
              {gradient.type === "linear" && (
                <NumberField
                  label="Angle"
                  value={gradient.angle}
                  min={0}
                  max={360}
                  suffix="°"
                  onCommit={(value, key) =>
                    setGradient("Set gradient angle", (g) => void (g.angle = value), key)
                  }
                />
              )}
            </div>
            <p className="text-label text-ink-soft">
              The gradient draws over the fill colour, so it hides any fill animation.
            </p>
            <ul className="grid gap-2" aria-label="Gradient stops">
              {gradient.stops.map((stop, index) => (
                <li
                  key={index}
                  className="grid grid-cols-[minmax(0,1fr)_5.5rem_auto] items-center gap-2"
                >
                  <ColorField
                    label={`Stop ${index + 1}`}
                    value={stop.color}
                    onCommit={(value, key) =>
                      setGradient(
                        "Set stop colour",
                        (g) => void (g.stops[index]!.color = value),
                        key,
                      )
                    }
                  />
                  <NumberField
                    label="At"
                    value={Math.round(stop.at * 100)}
                    min={0}
                    max={100}
                    suffix="%"
                    onCommit={(value, key) =>
                      setGradient("Move stop", (g) => void (g.stops[index]!.at = value / 100), key)
                    }
                  />
                  <button
                    type="button"
                    disabled={gradient.stops.length <= 2}
                    aria-label={`Remove stop ${index + 1}`}
                    title={
                      gradient.stops.length <= 2 ? "A gradient needs two stops" : "Remove stop"
                    }
                    onClick={() => setGradient("Remove stop", (g) => void g.stops.splice(index, 1))}
                    className={`${iconAction} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink-soft`}
                  >
                    <Trash2 size={13} strokeWidth={1.75} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className={`${textAction} justify-self-start`}
              disabled={gradient.stops.length >= MAX_STOPS}
              onClick={() =>
                setGradient("Add stop", (g) => {
                  const last = g.stops.at(-1)!;
                  g.stops.push({ color: last.color, at: 1 });
                })
              }
            >
              Add stop
            </button>
          </>
        )}
        <NumberField
          label="Opacity"
          value={(style.opacity ?? 1) * 100}
          min={0}
          max={100}
          suffix="%"
          onCommit={(value, key) =>
            editStyle("Set opacity", (s) => void (s.opacity = value / 100), key)
          }
        />
      </div>
    </Section>
  );
}

function BorderFields({
  element,
  style,
  editStyle,
}: {
  element: MotionElement;
  style: Style;
  editStyle: EditStyle;
}) {
  const radius = style.borderRadius;
  const perCorner = Array.isArray(radius);
  const hasRadius = element.type === "rect" || element.type === "image" || element.type === "text";
  const width = style.borderWidth;
  const color = style.borderColor;
  const perSide = Array.isArray(width);
  const colourPerSide = Array.isArray(color);
  const widthOf = (side: number) => (Array.isArray(width) ? width[side]! : (width ?? 0));
  const colourOf = (side: number) => (Array.isArray(color) ? color[side]! : (color ?? "#16130f"));
  const outline = style.outline;

  return (
    <Section
      title="Border"
      action={
        <div className="flex gap-1">
          <button
            type="button"
            className={textAction}
            aria-pressed={perSide}
            onClick={() =>
              editStyle(perSide ? "Use one border width" : "Set border per side", (s) => {
                const w = s.borderWidth;
                if (Array.isArray(w)) {
                  if (w[0]) s.borderWidth = w[0];
                  else delete s.borderWidth;
                } else s.borderWidth = [w ?? 0, w ?? 0, w ?? 0, w ?? 0];
              })
            }
          >
            {perSide ? "One width" : "Per side"}
          </button>
          {hasRadius && (
            <button
              type="button"
              className={textAction}
              aria-pressed={perCorner}
              onClick={() =>
                editStyle(perCorner ? "Use one radius" : "Set radius per corner", (s) => {
                  const r = s.borderRadius;
                  s.borderRadius = Array.isArray(r) ? r[0] : [r ?? 0, r ?? 0, r ?? 0, r ?? 0];
                })
              }
            >
              {perCorner ? "One radius" : "Per corner"}
            </button>
          )}
        </div>
      }
    >
      <div className="grid gap-2">
        {perSide ? (
          <div className="grid grid-cols-2 gap-2">
            {SIDES.map((side, index) => (
              <NumberField
                key={side}
                label={side}
                value={widthOf(index)}
                min={0}
                max={64}
                suffix="px"
                onCommit={(value, key) =>
                  editStyle(
                    "Set border width",
                    (s) => {
                      if (Array.isArray(s.borderWidth)) s.borderWidth[index] = value;
                    },
                    key,
                  )
                }
              />
            ))}
          </div>
        ) : (
          <NumberField
            label="Width"
            value={widthOf(0)}
            min={0}
            max={64}
            suffix="px"
            onCommit={(value, key) =>
              editStyle(
                "Set border width",
                (s) => {
                  if (value === 0) delete s.borderWidth;
                  else s.borderWidth = value;
                },
                key,
              )
            }
          />
        )}
        <SelectField
          label="Style"
          value={style.borderStyle ?? "solid"}
          onChange={(value) =>
            editStyle(
              "Set border style",
              (s) => void (s.borderStyle = value as NonNullable<Style["borderStyle"]>),
            )
          }
        >
          <option value="solid">Solid</option>
          <option value="dashed">Dashed</option>
          <option value="dotted">Dotted</option>
        </SelectField>
        {colourPerSide ? (
          SIDES.map((side, index) => (
            <ColorField
              key={side}
              label={side}
              value={colourOf(index)}
              onCommit={(value, key) =>
                editStyle(
                  "Set border colour",
                  (s) => {
                    if (Array.isArray(s.borderColor)) s.borderColor[index] = value;
                  },
                  key,
                )
              }
            />
          ))
        ) : (
          <ColorField
            label="Colour"
            value={colourOf(0)}
            onCommit={(value, key) =>
              editStyle("Set border colour", (s) => void (s.borderColor = value), key)
            }
          />
        )}
        <button
          type="button"
          className={`${textAction} justify-self-start`}
          aria-pressed={colourPerSide}
          onClick={() =>
            editStyle(
              colourPerSide ? "Use one border colour" : "Set border colour per side",
              (s) => {
                const c = s.borderColor;
                if (Array.isArray(c)) s.borderColor = c[0];
                else {
                  const one = c ?? "#16130f";
                  s.borderColor = [one, one, one, one];
                }
              },
            )
          }
        >
          {colourPerSide ? "One colour" : "Colour per side"}
        </button>
        {hasRadius &&
          (perCorner ? (
            <div className="grid grid-cols-2 gap-2">
              {CORNERS.map((corner, index) => (
                <NumberField
                  key={corner}
                  label={corner}
                  value={radius[index] ?? 0}
                  min={0}
                  suffix="px"
                  onCommit={(value, key) =>
                    editStyle(
                      "Set corner radius",
                      (s) => {
                        if (Array.isArray(s.borderRadius)) s.borderRadius[index] = value;
                      },
                      key,
                    )
                  }
                />
              ))}
            </div>
          ) : (
            <NumberField
              label="Radius"
              value={radius ?? 0}
              min={0}
              suffix="px"
              onCommit={(value, key) =>
                editStyle("Set radius", (s) => void (s.borderRadius = value), key)
              }
            />
          ))}

        {/* An outline sits outside the border, an offset away. */}
        <div className="mt-1 flex items-center justify-between">
          <span className="label-caps">Outline</span>
          <button
            type="button"
            className={textAction}
            onClick={() =>
              editStyle(outline ? "Remove outline" : "Add outline", (s) => {
                if (s.outline) delete s.outline;
                else s.outline = { width: 2, color: "#2f9e6b", style: "solid", offset: 4 };
              })
            }
          >
            {outline ? "Remove outline" : "Add outline"}
          </button>
        </div>
        {outline && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <NumberField
                label="Width"
                value={outline.width}
                min={1}
                max={64}
                suffix="px"
                onCommit={(value, key) =>
                  editStyle(
                    "Set outline width",
                    (s) => void (s.outline && (s.outline.width = value)),
                    key,
                  )
                }
              />
              <NumberField
                label="Offset"
                value={outline.offset}
                min={-64}
                max={64}
                suffix="px"
                onCommit={(value, key) =>
                  editStyle(
                    "Set outline offset",
                    (s) => void (s.outline && (s.outline.offset = value)),
                    key,
                  )
                }
              />
            </div>
            <SelectField
              label="Style"
              value={outline.style}
              onChange={(value) =>
                editStyle(
                  "Set outline style",
                  (s) => void (s.outline && (s.outline.style = value as typeof outline.style)),
                )
              }
            >
              <option value="solid">Solid</option>
              <option value="dashed">Dashed</option>
              <option value="dotted">Dotted</option>
            </SelectField>
            <ColorField
              label="Colour"
              value={outline.color}
              onCommit={(value, key) =>
                editStyle(
                  "Set outline colour",
                  (s) => void (s.outline && (s.outline.color = value)),
                  key,
                )
              }
            />
          </>
        )}
      </div>
    </Section>
  );
}

function ShadowFields({
  element,
  style,
  editStyle,
}: {
  element: MotionElement;
  style: Style;
  editStyle: EditStyle;
}) {
  const shadows = style.shadows ?? [];
  const isText = element.type === "text";
  const setShadow = (label: string, index: number, update: (s: Shadow) => void, key?: string) =>
    editStyle(
      label,
      (s) => {
        const shadow = s.shadows?.[index];
        if (shadow) update(shadow);
      },
      key,
    );

  return (
    <Section
      title={`Shadows · ${shadows.length}`}
      action={
        <button
          type="button"
          className={textAction}
          disabled={shadows.length >= MAX_SHADOWS}
          title={shadows.length >= MAX_SHADOWS ? "Up to four shadows" : undefined}
          onClick={() =>
            editStyle("Add shadow", (s) => void (s.shadows = [...(s.shadows ?? []), NEW_SHADOW]))
          }
        >
          Add shadow
        </button>
      }
    >
      {shadows.length === 0 ? (
        <p className="text-ink-soft">
          {isText ? "No shadow behind the letters." : "No shadow. Shapes sit flat on the artboard."}
        </p>
      ) : (
        <ol className="grid">
          {shadows.map((shadow, index) => (
            <li
              key={index}
              className="grid gap-2 border-t border-rule-faint py-3 first:border-t-0 first:pt-0 last:pb-0"
            >
              <div className="flex h-6 items-center gap-2">
                <span className="text-label font-semibold text-ink">Shadow {index + 1}</span>
                {!isText && (
                  <label className="ml-auto flex items-center gap-1.5 text-label text-ink-soft">
                    <input
                      type="checkbox"
                      checked={shadow.inset ?? false}
                      onChange={(event) =>
                        setShadow("Set shadow inset", index, (s) => {
                          if (event.target.checked) s.inset = true;
                          else delete s.inset;
                        })
                      }
                      className="accent-accent"
                    />
                    Inset
                  </label>
                )}
                <button
                  type="button"
                  aria-label={`Remove shadow ${index + 1}`}
                  title="Remove shadow"
                  onClick={() =>
                    editStyle("Remove shadow", (s) => {
                      s.shadows?.splice(index, 1);
                      if (s.shadows?.length === 0) delete s.shadows;
                    })
                  }
                  className={`${iconAction} ${isText ? "ml-auto" : ""}`}
                >
                  <Trash2 size={13} strokeWidth={1.75} aria-hidden />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(["x", "y", "blur", "spread"] as const)
                  .filter((field) => !(isText && field === "spread"))
                  .map((field) => (
                    <NumberField
                      key={field}
                      label={{ x: "X", y: "Y", blur: "Blur", spread: "Spread" }[field]}
                      value={shadow[field]}
                      {...(field === "blur" && { min: 0 })}
                      suffix="px"
                      onCommit={(value, key) =>
                        setShadow(`Set shadow ${field}`, index, (s) => void (s[field] = value), key)
                      }
                    />
                  ))}
              </div>
              <ColorField
                label="Colour"
                value={shadow.color}
                onCommit={(value, key) =>
                  setShadow("Set shadow colour", index, (s) => void (s.color = value), key)
                }
              />
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}
