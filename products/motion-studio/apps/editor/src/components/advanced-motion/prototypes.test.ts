// @vitest-environment jsdom
import { expect, it, vi, afterEach } from "vitest";
import { idle, pose, transition, pointerTravel, type Intent } from "./prototypes";
afterEach(() => {
  vi.unstubAllGlobals();
});
it("preserves focus and reverses from the displayed pose", () => {
  let s = idle;
  const events: Intent[] = [
    "enter",
    "focus",
    "leave",
    "press",
    "release",
    "blur",
    "touch",
    "cancel",
    "press",
    "escape",
  ];
  expect(
    events.map((event, i) => {
      const before = pose(s, i * 30);
      s = transition(s, event, i * 30);
      expect(pose(s, i * 30)).toBeCloseTo(before);
      return s.to;
    }),
  ).toEqual([1, 1, 1, 2, 1, 0, 2, 0, 2, 0]);
});
it("coalesces each target independently and clears travel and listeners", () => {
  const media = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal("matchMedia", () => media);
  const frames = new Map<number, () => void>();
  let id = 0;
  vi.stubGlobal("requestAnimationFrame", (fn: () => void) => {
    frames.set(++id, fn);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (i: number) => frames.delete(i));
  function mount() {
    const target = document.createElement("button"),
      inner = document.createElement("span");
    target.append(inner);
    target.getBoundingClientRect = () => ({ left: 10, top: 10, width: 50, height: 50 }) as DOMRect;
    const dispose = pointerTravel(target, inner);
    const move = (clientX: number) =>
      target.dispatchEvent(new MouseEvent("pointermove", { clientX, clientY: 35 }));
    return { move, dispose, inner, target };
  }
  const a = mount(),
    b = mount();
  a.move(20);
  a.move(200);
  b.move(0);
  expect(frames.size).toBe(2);
  frames.forEach((fn) => fn());
  frames.clear();
  expect(a.inner.style.translate).toBe("12px");
  expect(b.inner.style.translate).toBe("-12px");
  a.target.dispatchEvent(new Event("pointerleave"));
  expect(a.inner.style.translate).toBe("");
  window.dispatchEvent(new Event("resize"));
  expect(b.inner.style.translate).toBe("");
  b.move(40);
  b.dispose();
  b.move(40);
  media.matches = true;
  a.move(30);
  expect(frames.size).toBe(0);
  a.dispose();
});
