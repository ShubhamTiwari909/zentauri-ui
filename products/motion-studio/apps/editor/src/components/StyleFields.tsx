import { BLEND_MODES, type MotionElement } from "@motion-studio/core";
import {
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  Italic,
  Strikethrough,
  Underline,
} from "lucide-react";
import { NumberField, SegmentedField, SelectField, ToggleGroupField } from "./fields";
import { Section } from "./Section";

/**
 * Schema v6 styling: text style, case, placement and padding; an image's fit and focal point;
 * and effects for any layer (blend mode, blur, backdrop blur and colour adjustments).
 */
type Style = MotionElement["style"];
type EditStyle = (label: string, update: (style: Style) => void, key?: string) => void;
type Filter = NonNullable<Style["filter"]>;

/** Rows for the Text section: style toggles, case, where the text sits, and padding. */
export function TextStyleFields({ style, editStyle }: { style: Style; editStyle: EditStyle }) {
  return (
    <>
      <ToggleGroupField
        label="Style"
        options={[
          { id: "italic", label: "Italic", icon: <Italic size={14} aria-hidden /> },
          { id: "underline", label: "Underline", icon: <Underline size={14} aria-hidden /> },
          {
            id: "line-through",
            label: "Strikethrough",
            icon: <Strikethrough size={14} aria-hidden />,
          },
        ]}
        isOn={(id) =>
          id === "italic" ? style.fontStyle === "italic" : style.textDecoration === id
        }
        onToggle={(id, on) =>
          editStyle(on ? `Turn on ${id}` : `Turn off ${id}`, (s) => {
            if (id === "italic") {
              if (on) s.fontStyle = "italic";
              else delete s.fontStyle;
            } else if (on) {
              // Underline and strikethrough are one line at a time.
              s.textDecoration = id;
            } else delete s.textDecoration;
          })
        }
      />
      <SelectField
        label="Case"
        value={style.textTransform ?? "none"}
        onChange={(value) =>
          editStyle("Set letter case", (s) => {
            if (value === "none") delete s.textTransform;
            else s.textTransform = value as NonNullable<Style["textTransform"]>;
          })
        }
      >
        <option value="none">As typed</option>
        <option value="uppercase">UPPERCASE</option>
        <option value="lowercase">lowercase</option>
        <option value="capitalize">Capitalised Words</option>
      </SelectField>
      <SegmentedField
        label="Place"
        value={style.verticalAlign ?? "top"}
        options={[
          {
            id: "top",
            label: "Text at the top",
            icon: <AlignVerticalJustifyStart size={14} aria-hidden />,
          },
          {
            id: "middle",
            label: "Text in the middle",
            icon: <AlignVerticalJustifyCenter size={14} aria-hidden />,
          },
          {
            id: "bottom",
            label: "Text at the bottom",
            icon: <AlignVerticalJustifyEnd size={14} aria-hidden />,
          },
        ]}
        onChange={(value) =>
          editStyle("Place text", (s) => {
            if (value === "top") delete s.verticalAlign;
            else s.verticalAlign = value;
          })
        }
      />
      <NumberField
        label="Padding"
        value={style.padding ?? 0}
        min={0}
        max={400}
        suffix="px"
        onCommit={(value, key) =>
          editStyle(
            "Set padding",
            (s) => {
              if (value === 0) delete s.padding;
              else s.padding = value;
            },
            key,
          )
        }
      />
    </>
  );
}

/** An image's fit in its box, and the point that stays in view when it's cropped or letterboxed. */
export function ImageFields({ style, editStyle }: { style: Style; editStyle: EditStyle }) {
  const fit = style.objectFit ?? "cover";
  const [x, y] = style.objectPosition ?? [0.5, 0.5];
  const setFocus = (axis: 0 | 1, value: number, key: string) =>
    editStyle(
      "Set focal point",
      (s) => {
        const point: [number, number] = [...(s.objectPosition ?? [0.5, 0.5])];
        point[axis] = value / 100;
        if (point[0] === 0.5 && point[1] === 0.5) delete s.objectPosition;
        else s.objectPosition = point;
      },
      key,
    );
  return (
    <Section title="Image">
      <div className="grid gap-2">
        <SelectField
          label="Fit"
          value={fit}
          onChange={(value) =>
            editStyle("Set image fit", (s) => {
              if (value === "cover") delete s.objectFit;
              else s.objectFit = value as NonNullable<Style["objectFit"]>;
            })
          }
        >
          <option value="cover">Cover: fill the box, crop the rest</option>
          <option value="contain">Contain: show it all</option>
          <option value="fill">Stretch to the box</option>
        </SelectField>
        {fit !== "fill" && (
          <>
            <p className="text-label text-ink-soft">
              Focal point: the part of the image kept in view, from its top left.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <NumberField
                label="Across"
                value={Math.round(x * 100)}
                min={0}
                max={100}
                suffix="%"
                onCommit={(value, key) => setFocus(0, value, key)}
              />
              <NumberField
                label="Down"
                value={Math.round(y * 100)}
                min={0}
                max={100}
                suffix="%"
                onCommit={(value, key) => setFocus(1, value, key)}
              />
            </div>
          </>
        )}
      </div>
    </Section>
  );
}

const BLEND_NAMES: Record<(typeof BLEND_MODES)[number], string> = {
  multiply: "Multiply",
  screen: "Screen",
  overlay: "Overlay",
  darken: "Darken",
  lighten: "Lighten",
  "color-dodge": "Colour dodge",
  "color-burn": "Colour burn",
  "hard-light": "Hard light",
  "soft-light": "Soft light",
  difference: "Difference",
  exclusion: "Exclusion",
  hue: "Hue",
  saturation: "Saturation",
  color: "Colour",
  luminosity: "Luminosity",
};

/** The adjustments, as percentages in the inspector; 100% leaves the layer as it is. */
const ADJUSTMENTS: {
  key: Exclude<keyof Filter, "blur">;
  label: string;
  max: number;
  /** The value that leaves the layer unchanged. */
  none: number;
}[] = [
  { key: "brightness", label: "Brightness", max: 300, none: 100 },
  { key: "contrast", label: "Contrast", max: 300, none: 100 },
  { key: "saturate", label: "Saturation", max: 300, none: 100 },
  { key: "grayscale", label: "Grayscale", max: 100, none: 0 },
];

/** Blend mode, blur, backdrop blur and colour adjustments, for any layer. */
export function EffectsFields({ style, editStyle }: { style: Style; editStyle: EditStyle }) {
  const setFilter = (
    label: string,
    key: keyof Filter,
    value: number | undefined,
    coalesce: string,
  ) =>
    editStyle(
      label,
      (s) => {
        const filter: Filter = { ...s.filter };
        if (value === undefined) delete filter[key];
        else filter[key] = value;
        if (Object.keys(filter).length === 0) delete s.filter;
        else s.filter = filter;
      },
      coalesce,
    );
  return (
    <Section title="Effects">
      <div className="grid gap-2">
        <SelectField
          label="Blend"
          wide
          value={style.blendMode ?? "normal"}
          onChange={(value) =>
            editStyle("Set blend mode", (s) => {
              if (value === "normal") delete s.blendMode;
              else s.blendMode = value as NonNullable<Style["blendMode"]>;
            })
          }
        >
          <option value="normal">Normal</option>
          {BLEND_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {BLEND_NAMES[mode]}
            </option>
          ))}
        </SelectField>
        <NumberField
          label="Blur"
          wide
          value={style.filter?.blur ?? 0}
          min={0}
          max={200}
          suffix="px"
          onCommit={(value, key) => setFilter("Set blur", "blur", value || undefined, key)}
        />
        <NumberField
          label="Backdrop blur"
          wide
          value={style.backdropBlur ?? 0}
          min={0}
          max={200}
          suffix="px"
          onCommit={(value, key) =>
            editStyle(
              "Set backdrop blur",
              (s) => {
                if (value === 0) delete s.backdropBlur;
                else s.backdropBlur = value;
              },
              key,
            )
          }
        />
        {ADJUSTMENTS.map(({ key, label, max, none }) => (
          <NumberField
            key={key}
            label={label}
            wide
            value={Math.round((style.filter?.[key] ?? none / 100) * 100)}
            min={0}
            max={max}
            suffix="%"
            onCommit={(value, coalesce) =>
              setFilter(
                `Set ${label.toLowerCase()}`,
                key,
                value === none ? undefined : value / 100,
                coalesce,
              )
            }
          />
        ))}
        <p className="text-label text-ink-soft">
          Backdrop blur shows through a translucent fill, like frosted glass.
        </p>
      </div>
    </Section>
  );
}
