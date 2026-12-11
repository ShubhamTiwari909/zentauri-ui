import { MousePointerClick, Pencil } from "lucide-react";
import { playback, usePlaybackStore } from "../state/playback-store";
import { useSessionStore } from "../state/session-store";

/**
 * Edit or Try: editing works on the artboard at the playhead; trying runs it as a live page, with
 * every hover, click and scroll trigger working. Trying uses the reference engine.
 */
export function CanvasModeSwitch() {
  const trying = useSessionStore((state) => state.trying);
  const setTrying = useSessionStore((state) => state.setTrying);
  const engine = usePlaybackStore((state) => state.engine);

  const choose = (next: boolean) => {
    if (next === trying) return;
    if (next) {
      playback.pause();
      if (engine !== "reference") playback.setEngine("reference");
    }
    setTrying(next);
  };

  return (
    <fieldset className="flex overflow-hidden rounded-control border border-rule bg-surface">
      <legend className="sr-only">Canvas mode</legend>
      {(
        [
          { value: false, label: "Edit", Icon: Pencil, title: "Edit the artboard at the playhead" },
          {
            value: true,
            label: "Try",
            Icon: MousePointerClick,
            title: "Try it as a visitor would: hover, click and scroll play their timelines",
          },
        ] as const
      ).map(({ value, label, Icon, title }, index) => (
        <label
          key={label}
          title={title}
          className={`relative flex h-7 cursor-pointer items-center gap-1.5 px-2.5 text-label font-semibold text-ink hover:bg-row-hover has-checked:bg-ink has-checked:text-surface has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent ${
            index > 0 ? "border-l border-rule" : ""
          }`}
        >
          <input
            type="radio"
            name="canvas-mode"
            checked={trying === value}
            onChange={() => choose(value)}
            className="sr-only"
          />
          <Icon size={12} strokeWidth={1.75} aria-hidden />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
