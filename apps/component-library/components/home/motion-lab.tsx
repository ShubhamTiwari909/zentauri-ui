"use client";

import {
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type UIEvent,
} from "react";
import { FiArrowUpRight, FiPlay, FiRotateCcw } from "react-icons/fi";
import styles from "./motion-lab.module.css";

const effects = [
  {
    id: "shatter",
    name: "Glass shatter",
    hint: "Break the surface into glass fragments.",
    control: "Shatter glass",
  },
  {
    id: "silk",
    name: "Silk page",
    hint: "Move across the surface to pull it like fabric.",
    control: "Pull silk",
  },
  {
    id: "flashlight",
    name: "Flashlight mode",
    hint: "Move the light to reveal what’s in the dark.",
    control: "Move light",
  },
  {
    id: "pour",
    name: "Pour scroll",
    hint: "Scroll in the preview or use the slider to fill it.",
    control: "scroll",
  },
  {
    id: "ripple",
    name: "Pond ripple",
    hint: "Tap anywhere on the water to send out a ripple.",
    control: "Make a ripple",
  },
  {
    id: "trail",
    name: "Photo trail",
    hint: "Sweep across the preview to leave snapshots behind.",
    control: "Show trail",
  },
  {
    id: "sunset",
    name: "Sunset scroll",
    hint: "Scroll in the preview or use the slider to move from dusk to night.",
    control: "scroll",
  },
  {
    id: "follow",
    name: "Follow text",
    hint: "Move over the lettering to turn it toward you.",
    control: "Turn letters",
  },
  {
    id: "book",
    name: "Book flip",
    hint: "Turn the page to move from tokens to components.",
    control: "Turn page",
  },
  {
    id: "liquid",
    name: "Liquid glass",
    hint: "Scroll in the preview or use the slider to move the artwork behind the glass.",
    control: "scroll",
  },
] as const;

type Effect = (typeof effects)[number];
type Point = { x: number; y: number };

const shards = [
  ["0 0, 38% 0, 51% 43%, 0 33%", "-28%", "-22%", "-13deg"],
  ["38% 0, 80% 0, 72% 28%, 51% 43%", "-8%", "-31%", "12deg"],
  ["80% 0, 100% 0, 100% 42%, 72% 28%", "25%", "-19%", "19deg"],
  ["0 33%, 51% 43%, 28% 73%, 0 77%", "-34%", "8%", "-20deg"],
  ["51% 43%, 72% 28%, 100% 42%, 70% 76%", "34%", "4%", "21deg"],
  ["51% 43%, 70% 76%, 28% 73%", "4%", "14%", "-19deg"],
  ["0 77%, 28% 73%, 70% 76%, 44% 100%, 0 100%", "-18%", "25%", "16deg"],
  ["70% 76%, 100% 42%, 100% 100%, 44% 100%", "26%", "30%", "-15deg"],
];

const trailShots = ["layers", "forest", "chair"] as const;

function EffectPreview({ effect }: { effect: Effect }) {
  const stage = useRef<HTMLDivElement>(null);
  const scrollTrack = useRef<HTMLDivElement>(null);
  const lastTrailPoint = useRef<Point | null>(null);
  const nextMark = useRef(0);
  const [progress, setProgress] = useState(0);
  const [played, setPlayed] = useState(false);
  const [ripple, setRipple] = useState<(Point & { key: number }) | null>(null);
  const [trail, setTrail] = useState<Array<Point & { key: number }>>([]);
  const scrollEffect = effect.control === "scroll";

  function pointFromEvent(event: PointerEvent<HTMLDivElement>): Point {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * 100,
      y: ((event.clientY - bounds.top) / bounds.height) * 100,
    };
  }

  function moveArtwork({ x, y }: Point) {
    stage.current?.style.setProperty("--point-x", x + "%");
    stage.current?.style.setProperty("--point-y", y + "%");
    stage.current?.style.setProperty("--turn-x", (50 - y) * 0.38 + "deg");
    stage.current?.style.setProperty("--turn-y", (x - 50) * 0.52 + "deg");
  }

  function addTrail(point: Point) {
    const previous = lastTrailPoint.current;
    if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) < 10)
      return;
    const key = nextMark.current++;
    lastTrailPoint.current = point;
    setTrail((items) => [...items.slice(-5), { ...point, key }]);
  }

  function makeRipple(point: Point) {
    setRipple({ ...point, key: nextMark.current++ });
  }

  function handlePointer(event: PointerEvent<HTMLDivElement>) {
    const point = pointFromEvent(event);
    if (effect.id === "trail") addTrail(point);
    if (
      effect.id === "flashlight" ||
      effect.id === "follow" ||
      effect.id === "silk"
    ) {
      moveArtwork(point);
    }
  }

  function play() {
    const next = !played;
    setPlayed(next);

    switch (effect.id) {
      case "silk":
      case "flashlight":
      case "follow":
        moveArtwork(next ? { x: 75, y: 30 } : { x: 35, y: 62 });
        break;
      case "ripple":
        makeRipple(next ? { x: 48, y: 51 } : { x: 68, y: 41 });
        break;
      case "trail": {
        const points = [
          { x: 26, y: 55 },
          { x: 44, y: 37 },
          { x: 62, y: 60 },
          { x: 76, y: 43 },
        ];
        setTrail(
          points.map((point) => ({ ...point, key: nextMark.current++ })),
        );
        break;
      }
    }
  }

  function onScroll(event: UIEvent<HTMLDivElement>) {
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
    const extent = scrollHeight - clientHeight;
    if (extent > 0) setProgress(Math.round((scrollTop / extent) * 100));
  }

  function setScrollProgress(value: number) {
    const track = scrollTrack.current;
    if (track)
      track.scrollTop =
        ((track.scrollHeight - track.clientHeight) * value) / 100;
    setProgress(value);
  }

  const action =
    effect.id === "shatter" && played ? "Restore glass" : effect.control;

  return (
    <>
      <div
        ref={stage}
        className={styles.stage}
        data-effect={effect.id}
        data-played={played}
        style={{ "--progress": progress / 100 } as CSSProperties}
        aria-hidden="true"
        onPointerMove={handlePointer}
        onPointerDown={(event) => {
          if (effect.id === "ripple") makeRipple(pointFromEvent(event));
          if (
            effect.id === "flashlight" ||
            effect.id === "follow" ||
            effect.id === "silk" ||
            effect.id === "trail"
          ) {
            handlePointer(event);
          }
        }}
      >
        {effect.id === "shatter" && (
          <div className={styles.glassPlate}>
            {shards.map(([polygon, x, y, rotation]) => (
              <span
                key={polygon}
                style={
                  {
                    clipPath: "polygon(" + polygon + ")",
                    "--out-x": x,
                    "--out-y": y,
                    "--out-turn": rotation,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        )}
        {effect.id === "silk" && (
          <div className={styles.silkSheet}>
            Soft
            <br />
            surface.
          </div>
        )}
        {effect.id === "flashlight" && (
          <div className={styles.flashlightScene}>
            Find your
            <br />
            focus.
          </div>
        )}
        {effect.id === "pour" && (
          <div className={styles.pourVessel}>
            <div className={styles.pourFill} />
            <span>{progress}%</span>
          </div>
        )}
        {effect.id === "ripple" && (
          <>
            <span className={styles.pondType}>Still water.</span>
            {ripple && (
              <div
                key={ripple.key}
                className={styles.ripple}
                style={{ left: ripple.x + "%", top: ripple.y + "%" }}
              >
                <span />
                <span />
                <span />
              </div>
            )}
          </>
        )}
        {effect.id === "trail" && (
          <>
            <span className={styles.trailType}>In passing.</span>
            {trail.map(({ x, y, key }) => (
              <span
                key={key}
                className={styles.trailShot}
                data-photo={trailShots[key % trailShots.length]}
                style={
                  {
                    left: x + "%",
                    top: y + "%",
                    "--photo-turn": ((key % 3) - 1) * 12 + "deg",
                  } as CSSProperties
                }
              />
            ))}
          </>
        )}
        {effect.id === "sunset" && (
          <>
            <div className={styles.sunsetSky} />
            <span className={styles.sun} />
            <span className={styles.moon} />
            <div className={styles.horizon} />
            <span className={styles.sunsetType}>
              {progress < 52 ? "Afterglow" : "Nightfall"}
            </span>
          </>
        )}
        {effect.id === "follow" && (
          <div className={styles.followType}>
            {"IN VIEW".split("").map((letter, index) => (
              <span
                key={index}
                style={{ "--letter-delay": index * 13 + "ms" } as CSSProperties}
              >
                {letter}
              </span>
            ))}
          </div>
        )}
        {effect.id === "book" && (
          <div className={styles.book}>
            <div className={styles.bookLeft}>
              <span>01</span>
              <strong>Tokens</strong>
              <code>--zui-*</code>
            </div>
            <div className={styles.bookRight}>
              <span>03</span>
              <strong>Motion</strong>
              <code>/animated</code>
            </div>
            <div className={styles.leaf}>
              <div className={styles.leafFront}>
                <span>02</span>
                <strong>Components</strong>
                <code>/ui</code>
              </div>
              <div className={styles.leafBack}>
                <span>02</span>
                <strong>Components</strong>
                <code>/ui</code>
              </div>
            </div>
          </div>
        )}
        {effect.id === "liquid" && (
          <>
            <div className={styles.glassBackdrop}>
              <span>Color</span>
              <span>in motion.</span>
            </div>
            <div className={styles.liquidGlass}>
              <span>LIQUID GLASS</span>
            </div>
          </>
        )}
        {scrollEffect && (
          <div
            ref={scrollTrack}
            className={styles.scrollTrack}
            onScroll={onScroll}
          >
            <div />
          </div>
        )}
      </div>
      <div className={styles.previewControls}>
        <div>
          <h3>{effect.name}</h3>
          <p>{effect.hint}</p>
        </div>
        {scrollEffect ? (
          <label className={styles.slider}>
            <span>
              Scroll position <span aria-hidden="true">{progress}%</span>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              aria-valuetext={progress + "%"}
              value={progress}
              onChange={(event) =>
                setScrollProgress(event.currentTarget.valueAsNumber)
              }
            />
          </label>
        ) : (
          <button
            type="button"
            className={styles.play}
            onClick={play}
            aria-pressed={effect.id === "book" ? played : undefined}
          >
            {effect.id === "shatter" && played ? (
              <FiRotateCcw aria-hidden />
            ) : (
              <FiPlay aria-hidden />
            )}
            {action}
          </button>
        )}
      </div>
    </>
  );
}

export function MotionLab() {
  const [active, setActive] = useState<Effect>(effects[0]);

  return (
    <section
      className={styles.lab}
      id="motion-lab"
      aria-labelledby="motion-lab-title"
    >
      <header className={styles.labHeading}>
        <h2 id="motion-lab-title">Motion lab</h2>
        <p>
          Ten interactive experiments built for this site. These effects aren’t
          included in the Zentauri UI package.
        </p>
      </header>
      <div className={styles.instrument}>
        <ol className={styles.effectList} aria-label="Choose an effect">
          {effects.map((effect, index) => (
            <li key={effect.id}>
              <button
                className={styles.effectButton}
                type="button"
                aria-pressed={effect.id === active.id}
                aria-controls="motion-preview"
                onClick={() => setActive(effect)}
              >
                <span aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {effect.name}
                <FiArrowUpRight aria-hidden />
              </button>
            </li>
          ))}
        </ol>
        <div className={styles.preview} id="motion-preview">
          <EffectPreview key={active.id} effect={active} />
        </div>
      </div>
    </section>
  );
}
