import {
  DEFAULT_EXPORT_OPTIONS,
  EXPORT_TARGETS,
  type ExportOptions,
} from "@motion-studio/exporters";

export const OPTIONS_KEY = "motion-studio:export-options";
export function loadExportOptions(): ExportOptions {
  try {
    const saved = JSON.parse(localStorage.getItem(OPTIONS_KEY) ?? "{}") as Partial<ExportOptions>;
    const pick = <K extends "framework" | "styling" | "engine" | "language">(
      key: K,
    ): ExportOptions[K] => {
      const value = saved[key];
      return value && EXPORT_TARGETS.some((t) => t[key] === value)
        ? value
        : DEFAULT_EXPORT_OPTIONS[key];
    };
    const framework = pick("framework");
    const styling = pick("styling");
    return {
      framework,
      styling: EXPORT_TARGETS.some((t) => t.framework === framework && t.styling === styling)
        ? styling
        : "css",
      engine: pick("engine"),
      language: pick("language"),
      images: saved.images === "separate" ? "separate" : "embedded",
    };
  } catch {
    return DEFAULT_EXPORT_OPTIONS;
  }
}
