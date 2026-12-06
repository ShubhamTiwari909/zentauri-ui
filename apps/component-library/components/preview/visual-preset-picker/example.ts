export const example = `"use client";

import { useState } from "react";
import { VisualPresetPicker } from "@zentauri-ui/zentauri-components/ui/visual-preset-picker";

const palettes = [
  {
    value: "coast",
    label: "Coast",
    color: "linear-gradient(135deg, #14335b, #087c80)",
  },
  {
    value: "dusk",
    label: "Dusk",
    color: "linear-gradient(135deg, #382357, #933861)",
  },
  {
    value: "earth",
    label: "Earth",
    color: "linear-gradient(135deg, #432214, #9c491f)",
  },
  {
    value: "pine",
    label: "Pine",
    color: "linear-gradient(135deg, #123b2b, #45752f)",
  },
];

export default function Demo() {
  const [value, setValue] = useState("coast");
  const palette = palettes.find((item) => item.value === value);

  return (
    <div className="grid gap-3">
      <div
        className="grid min-h-28 place-items-center rounded-xl p-6 font-semibold text-white"
        style={{ background: palette?.color }}
      >
        {palette?.label}
      </div>
      <VisualPresetPicker
        label="Palette"
        value={value}
        onValueChange={setValue}
        options={palettes.map((item) => ({
          value: item.value,
          label: item.label,
          thumbnail: (
            <span
              className="block size-full"
              style={{ background: item.color }}
            />
          ),
        }))}
      />
    </div>
  );
}`;
