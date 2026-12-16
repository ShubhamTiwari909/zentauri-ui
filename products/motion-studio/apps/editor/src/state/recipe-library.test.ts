import { it, expect } from "vitest";
import { PRESET_INFO, RECIPES, STUDIO_TOKENS } from "@motion-studio/fixtures";
import { importEntry } from "./recipe-library";
import { PRESETS } from "../lib/presets";

it("keeps executable preset descriptions aligned with the offline index", () => {
  expect(
    PRESETS.map(({ id, label, group, hint }) => ({
      id,
      name: label,
      category: group,
      description: hint,
    })),
  ).toEqual(PRESET_INFO);
});
it("validates a complete local file before storage", () => {
  const recipe = { ...RECIPES[0], id: "local/reveal" };
  expect(importEntry(JSON.stringify(recipe))).toEqual(recipe);
  expect(() => importEntry(JSON.stringify({ ...recipe, formatVersion: 2 }))).toThrow(
    /formatVersion/,
  );
  expect(() => importEntry(JSON.stringify({ ...recipe, tracks: [] }))).toThrow(/tracks/);
  expect(() =>
    importEntry(JSON.stringify({ ...STUDIO_TOKENS, tokens: { fast: { unit: "s", value: 1 } } })),
  ).toThrow(/tokens.fast/);
  expect(() => importEntry(" ".repeat(262145))).toThrow(/256/);
  expect(() => importEntry(JSON.stringify(RECIPES[0]))).toThrow(/reserved/);
});
it("bounds nesting before structural validation", () => {
  expect(() => importEntry("[".repeat(40) + "0" + "]".repeat(40))).toThrow(/16 levels/);
});
