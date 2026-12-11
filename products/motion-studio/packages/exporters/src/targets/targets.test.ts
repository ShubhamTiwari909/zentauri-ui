/// <reference types="node" />
// Node only for reading the sources; the exporters themselves run in browsers too.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EXPORT_TARGETS } from "../index";
import { ENGINES, FRAMEWORKS, STYLINGS, allTargets, targetFor } from "./index";

describe("the adapter registry (ADR 0020)", () => {
  it("lists every framework × styling × engine × language once, in registry order", () => {
    expect(allTargets()).toEqual(EXPORT_TARGETS);
    const stylings = Object.values(FRAMEWORKS).reduce((sum, f) => sum + f.stylings.length, 0);
    expect(EXPORT_TARGETS).toHaveLength(stylings * Object.keys(ENGINES).length * 2);
    // Every framework's stylings are real stylings.
    for (const framework of Object.values(FRAMEWORKS))
      for (const styling of framework.stylings) expect(Object.keys(STYLINGS)).toContain(styling);
  });

  it("keys each adapter by its own id, and each engine by its capability flags' id", () => {
    for (const [key, adapter] of [
      ...Object.entries(FRAMEWORKS),
      ...Object.entries(STYLINGS),
      ...Object.entries(ENGINES),
    ])
      expect(adapter.id).toBe(key);
    for (const engine of Object.values(ENGINES)) expect(engine.info.id).toBe(engine.id);
  });

  it("resolves a target's adapters", () => {
    const target = targetFor({
      framework: "react",
      styling: "tailwind",
      engine: "motion",
      language: "ts",
    });
    expect([target.framework.id, target.styling.id, target.engine.id, target.ts]).toEqual([
      "react",
      "tailwind",
      "motion",
      true,
    ]);
  });

  // The point of adapters: a new framework, styling or engine is a new adapter, with no new
  // branches elsewhere. Code generators outside targets/ may be engine-specific (gsap-code.ts),
  // but none asks which target it's building.
  it("keeps target choices inside the adapters", () => {
    // Reading a target's choice, or comparing one: options.engine, framework === …, engine.id !== ….
    const branch =
      /options\.(framework|styling|engine)\b|\b(framework|styling|engine)(\.id)?\s*[!=]==/;
    const src = new URL("../", import.meta.url);
    const offenders = readdirSync(src)
      .filter((name) => name.endsWith(".ts") && !name.endsWith(".test.ts"))
      .flatMap((name) =>
        readFileSync(new URL(name, src), "utf8")
          .split("\n")
          .map((line, i) => ({ where: `${name}:${i + 1}`, line }))
          .filter(({ line }) => branch.test(line)),
      );
    expect(offenders).toEqual([]);
  });
});
