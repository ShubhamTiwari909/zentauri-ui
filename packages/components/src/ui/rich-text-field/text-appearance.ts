import { Mark } from "@tiptap/core";

export const sizePresets = {
  small: "0.875rem",
  medium: "1rem",
  large: "1.25rem",
  extraLarge: "1.5rem",
} as const;

export const themeSwatches = {
  accent:
    "light-dark(var(--zui-rich-text-field-accent, #4338ca), var(--zui-rich-text-field-accent-dark, #c7d2fe))",
  muted:
    "light-dark(var(--zui-rich-text-field-placeholder, #475569), var(--zui-rich-text-field-placeholder-dark, #94a3b8))",
  emphasis:
    "light-dark(var(--zui-rich-text-field-invalid, #b91c1c), var(--zui-rich-text-field-invalid-dark, #fca5a5))",
} as const;

export type AppearanceTool = "fontSize" | "textColor";

export function validAppearance(
  tool: AppearanceTool,
  value: unknown,
): value is string {
  if (typeof value !== "string") return false;
  return tool === "fontSize"
    ? Object.hasOwn(sizePresets, value)
    : Object.hasOwn(themeSwatches, value) || /^#[0-9a-f]{6}$/i.test(value);
}

export function appearanceMark(name: AppearanceTool) {
  const attribute = name === "fontSize" ? "data-font-size" : "data-text-color";
  return Mark.create({
    name,
    addAttributes() {
      return {
        value: {
          default: null,
          rendered: false,
          parseHTML: (element) => element.getAttribute(attribute),
        },
      };
    },
    parseHTML() {
      return [
        {
          tag: `span[${attribute}]`,
          getAttrs: (element) =>
            validAppearance(name, element.getAttribute(attribute)) ? {} : false,
        },
      ];
    },
    renderHTML({ mark }) {
      const value = mark.attrs.value;
      if (!validAppearance(name, value)) return ["span", 0];
      if (name === "fontSize")
        return [
          "span",
          {
            [attribute]: value,
            style: `font-size: ${sizePresets[value as keyof typeof sizePresets]}`,
          },
          0,
        ];
      const theme = themeSwatches[value as keyof typeof themeSwatches];
      return [
        "span",
        {
          [attribute]: value,
          style: `color: ${theme ?? value}`,
          ...(theme && {
            class: "[color-scheme:light] dark:[color-scheme:dark]",
          }),
        },
        0,
      ];
    },
  });
}
