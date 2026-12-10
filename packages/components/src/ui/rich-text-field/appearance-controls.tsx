"use client";

import type { Editor } from "@tiptap/core";
import { Button } from "../buttons";
import {
  sizePresets,
  themeSwatches,
  type AppearanceTool,
} from "./text-appearance";
import { zuiRichTextFieldToolbar } from "../../design-system/rich-text-field";

const sizeLabels = {
  small: "Small",
  medium: "Medium",
  large: "Large",
  extraLarge: "Extra large",
};

export function AppearanceControls({
  tool,
  editor,
  current,
}: {
  tool: AppearanceTool;
  editor: Editor;
  current: string | null;
}) {
  function apply(value: string) {
    editor.chain().focus().setMark(tool, { value }).run();
  }
  const isSize = tool === "fontSize";
  return (
    <div
      role="group"
      aria-label={isSize ? "Font size presets" : "Text color palette"}
      className={zuiRichTextFieldToolbar}
    >
      {isSize ? (
        Object.keys(sizePresets).map((size) => (
          <button
            key={size}
            type="button"
            className="rounded-md px-2.5 py-1.5 text-sm hover:bg-current/5 aria-pressed:bg-current/10"
            aria-pressed={current === size}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => apply(size)}
          >
            {sizeLabels[size as keyof typeof sizeLabels]}
          </button>
        ))
      ) : (
        <>
          {Object.entries(themeSwatches).map(([name, color]) => (
            <button
              type="button"
              key={name}
              className="inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-sm capitalize hover:bg-current/5 aria-pressed:bg-current/10"
              aria-pressed={current === name}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => apply(name)}
            >
              <span
                aria-hidden="true"
                className="size-3 rounded-full [color-scheme:light] dark:[color-scheme:dark]"
                style={{ backgroundColor: color }}
              />
              {name}
            </button>
          ))}
          <label className="inline-flex items-center gap-2 px-2 text-sm">
            Custom color
            <input
              type="color"
              className="size-8 cursor-pointer"
              value={current?.startsWith("#") ? current : "#4338ca"}
              onChange={(event) => apply(event.target.value)}
            />
          </label>
        </>
      )}
      <Button
        type="button"
        size="sm"
        appearance="outline"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => editor.chain().focus().unsetMark(tool).run()}
      >
        {isSize ? "Reset size" : "Reset color"}
      </Button>
    </div>
  );
}
