// @vitest-environment jsdom
import { SAMPLE_PROJECTS } from "@motion-studio/fixtures";
import { describe, expect, inject, it } from "vitest";
import { importInstalled } from "../support/paths";

type Core = typeof import("@motion-studio/core");
type Engines = typeof import("@motion-studio/engines");
type Gsap = typeof import("gsap");

const installed = inject("installed");
/** Transforms and opacity: what both players write in a form jsdom can read back. */
const NUMERIC = ["x", "y", "rotate", "scale", "opacity"] as const;
/** The workspace parity tests' tolerances (packages/engines/src/parity-fixtures.ts). */
const TOLERANCE = { x: 0.5, y: 0.5, rotate: 0.5, scale: 0.005, opacity: 0.01 };
/** Motion renders on its frame loop: wait a frame after a seek before reading styles. */
const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 20));

function mount(ids: string[]) {
  document.body.innerHTML = "";
  return new Map(
    ids.map((id) => {
      const node = document.createElement("div");
      node.dataset.msId = id;
      document.body.append(node);
      return [id, node] as const;
    }),
  );
}

function readMotion(node: HTMLElement, property: (typeof NUMERIC)[number]) {
  if (property === "opacity") return node.style.opacity === "" ? 1 : Number(node.style.opacity);
  const name = { x: "translateX", y: "translateY", rotate: "rotate", scale: "scale" }[property];
  const match = (node.style.transform || "").match(new RegExp(`${name}\\(([-\\d.e]+)`));
  return match ? Number(match[1]) : property === "scale" ? 1 : 0;
}

/**
 * The installed engines, with the installed GSAP and Motion, play a sample in a DOM as the
 * installed core samples it. The workspace parity tests cover every property in depth; this
 * checks that the published build plays at all.
 */
describe("the installed players in a DOM", async () => {
  const core = await importInstalled<Core>(installed, "@motion-studio/core");
  const engines = await importInstalled<Engines>(installed, "@motion-studio/engines");
  const { gsap } = await importInstalled<Gsap>(installed, "gsap");

  const loaded = core.loadProject(SAMPLE_PROJECTS["hero-entrance"]);
  if (!loaded.ok) throw loaded.error;
  const project = core.resolveForPlayback(loaded.project);
  const ids = project.elements.map((element) => element.id);
  const duration = core.playbackDuration(project);

  const players = {
    GSAP: {
      create: engines.createGsapPlayer,
      read: (node: HTMLElement, property: (typeof NUMERIC)[number]) =>
        Number(gsap.getProperty(node, property === "rotate" ? "rotation" : property)),
    },
    Motion: { create: engines.createMotionPlayer, read: readMotion },
  };

  for (const [name, { create, read }] of Object.entries(players)) {
    it(`${name} matches the reference at 21 times`, async () => {
      const nodes = mount(ids);
      const player = create({ project, resolveTarget: (id) => nodes.get(id) ?? null });
      expect(player.duration).toBe(duration);
      let compared = 0;
      for (let i = 0; i <= 20; i++) {
        const t = (duration * i) / 20;
        player.seek(t);
        await nextFrame();
        for (const [id, values] of core.sampleProject(project, t)) {
          for (const property of NUMERIC) {
            const expected = values[property];
            if (typeof expected !== "number") continue;
            const actual = read(nodes.get(id)!, property);
            expect(Math.abs(actual - expected), `${id} ${property} at ${t} ms`).toBeLessThanOrEqual(
              TOLERANCE[property],
            );
            compared++;
          }
        }
      }
      expect(compared).toBeGreaterThan(50);
      player.destroy();
    });
  }
});
