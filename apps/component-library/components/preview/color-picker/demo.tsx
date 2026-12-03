"use client";

import { useState, type CSSProperties } from "react";
import {
  ColorPicker,
  colorPickerAppearances,
  type ColorPickerAppearance,
} from "@zentauri-ui/zentauri-components/ui/color-picker";

import { AppearanceShowcase } from "../appearance-showcase";

const swatches = ["#2563eb", "#7c3aed", "#be123c", "#047857"];

function Example({ appearance }: { appearance: ColorPickerAppearance }) {
  const [color, setColor] = useState("#2563eb");

  return (
    <div className="max-w-sm space-y-3">
      <ColorPicker
        appearance={appearance}
        label="Accent color"
        value={color}
        onValueChange={setColor}
        swatches={swatches}
      />
      <div
        className="flex items-center gap-2"
        style={{ "--preview-accent": color } as CSSProperties}
      >
        <span
          aria-hidden="true"
          className="size-8 rounded-md border bg-[var(--preview-accent)]"
        />
        <output aria-label="Accent color token" className="font-mono text-sm">
          {color}
        </output>
      </div>
    </div>
  );
}

function exampleCode(appearance: ColorPickerAppearance) {
  return `"use client";

import { useState, type CSSProperties } from "react";
import { ColorPicker, type ColorPickerAppearance } from "@zentauri-ui/zentauri-components/ui/color-picker";

const swatches = ["#2563eb", "#7c3aed", "#be123c", "#047857"];

export default function Example() {
  const appearance: ColorPickerAppearance = "${appearance}";
  const [color, setColor] = useState("#2563eb");

  return (
    <div className="max-w-sm space-y-3">
      <ColorPicker appearance={appearance} label="Accent color" value={color} onValueChange={setColor} swatches={swatches} />
      <div className="flex items-center gap-2" style={{ "--preview-accent": color } as CSSProperties}>
        <span aria-hidden="true" className="size-8 rounded-md border bg-[var(--preview-accent)]" />
        <output aria-label="Accent color token" className="font-mono text-sm">{color}</output>
      </div>
    </div>
  );
}`;
}

export function ColorPickerDemo() {
  return (
    <AppearanceShowcase
      appearances={colorPickerAppearances}
      initialAppearance="default"
      code={exampleCode}
    >
      {(appearance) => <Example appearance={appearance} />}
    </AppearanceShowcase>
  );
}
