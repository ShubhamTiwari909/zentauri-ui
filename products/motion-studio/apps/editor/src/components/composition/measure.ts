import { FONT_STACKS, type SceneMetrics } from "@motion-studio/core";

/** One hidden block per review. Match the editor's pre-wrap and system font stack. */
export function withBrowserMetrics<T>(review: (metrics: SceneMetrics) => T) {
  const node = document.createElement("div");
  node.style.cssText =
    "transition-property:none!important;animation:none!important;position:fixed;visibility:hidden;pointer-events:none;top:0;left:0;white-space:pre-wrap;overflow-wrap:normal;word-break:normal;letter-spacing:normal;padding:0;border:0;";
  document.body.append(node);
  try {
    return review({
      version: "browser-1",
      measure({ text, width, fontSize, fontFamily, fontWeight, lineHeight }) {
        node.style.width = width + "px";
        node.style.fontFamily = FONT_STACKS[fontFamily].css;
        node.style.fontSize = fontSize + "px";
        node.style.fontWeight = String(fontWeight);
        node.style.lineHeight = String(lineHeight);
        node.textContent = text;
        const range = document.createRange();
        range.selectNodeContents(node);
        return {
          width: Math.max(0, ...Array.from(range.getClientRects(), (rect) => rect.width)),
          height: node.getBoundingClientRect().height,
        };
      },
    });
  } finally {
    node.remove();
  }
}
