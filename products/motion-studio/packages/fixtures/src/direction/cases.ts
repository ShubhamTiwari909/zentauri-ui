import { ProjectSchema } from "@motion-studio/core";
import { launch, type Brief } from "@motion-studio/core/direction";
export const cases = [
  "entrance",
  "scroll",
  "interactive",
  "svg",
  "text",
  "data",
  "reduced",
  "mobile",
].map((kind) => {
  const mobile = kind === "mobile";
  const id = mobile || kind === "interactive" ? "cta" : kind === "svg" ? "logo" : "feature";
  const brief: Brief = {
    ...launch,
    intent: "Review " + kind,
    style: kind === "reduced" ? "minimal" : "premium",
    roles: mobile || kind === "reduced" ? launch.roles : [id],
  };
  const base = {
    id,
    name: kind,
    frame: { x: mobile ? 330 : 60, y: mobile ? 700 : 80, width: 120, height: 60 },
  };
  const layer =
    kind === "svg"
      ? {
          ...base,
          type: "path",
          viewBox: [0, 0, 60, 60],
          d: "M0 0 L60 0 L30 60 Z",
          style: { backgroundColor: "#1133aa" },
        }
      : {
          ...base,
          type: "text",
          content: kind === "data" ? "42%" : mobile ? "Try now" : kind,
          style: { color: "#2456dc" },
        };
  const trigger = kind === "scroll" ? "scroll" : kind === "interactive" ? "click" : null;
  const source = ProjectSchema.parse({
    schemaVersion: 11,
    project: { name: kind, width: mobile ? 375 : 1440, height: mobile ? 812 : 900 },
    elements: [layer],
    timelines: trigger
      ? [
          {
            id: "existing",
            name: "Story",
            trigger: { type: trigger, target: id },
            tracks: [
              {
                id: "fade",
                target: id,
                property: "opacity",
                keyframes: [
                  { t: 0, v: 0 },
                  { t: 500, v: 1 },
                ],
              },
            ],
          },
        ]
      : [],
  });
  return { kind, brief, source, blocked: !!trigger };
});
