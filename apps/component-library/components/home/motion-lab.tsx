"use client";

import { BookFlip } from "@zentauri-ui/zentauri-components/ui/book-flip";
import { FlashlightMode } from "@zentauri-ui/zentauri-components/ui/flashlight-mode";
import { FollowText } from "@zentauri-ui/zentauri-components/ui/follow-text";
import { GlassShatter } from "@zentauri-ui/zentauri-components/ui/glass-shatter";
import { LiquidGlass } from "@zentauri-ui/zentauri-components/ui/liquid-glass";
import { PhotoTrail } from "@zentauri-ui/zentauri-components/ui/photo-trail";
import { PondRipple } from "@zentauri-ui/zentauri-components/ui/pond-ripple";
import { PourScroll } from "@zentauri-ui/zentauri-components/ui/pour-scroll";
import { SilkPage } from "@zentauri-ui/zentauri-components/ui/silk-page";
import { SunsetScroll } from "@zentauri-ui/zentauri-components/ui/sunset-scroll";
import Link from "next/link";
import { useRef, useState } from "react";
import { FiArrowUpRight, FiPlay, FiRotateCcw } from "react-icons/fi";
import styles from "./motion-lab.module.css";

const effects = [
  {
    id: "shatter",
    slug: "glass-shatter",
    name: "Glass shatter",
    hint: "Break the surface into glass fragments.",
    control: "Shatter glass",
  },
  {
    id: "silk",
    slug: "silk-page",
    name: "Silk page",
    hint: "Move across the surface to pull it like fabric.",
    control: "Pull silk",
  },
  {
    id: "flashlight",
    slug: "flashlight-mode",
    name: "Flashlight mode",
    hint: "Move the light to reveal what’s in the dark.",
    control: "Move light",
  },
  {
    id: "pour",
    slug: "pour-scroll",
    name: "Pour scroll",
    hint: "Scroll in the preview or use the slider to fill it.",
    control: "scroll",
  },
  {
    id: "ripple",
    slug: "pond-ripple",
    name: "Pond ripple",
    hint: "Tap anywhere on the water to send out a ripple.",
    control: "Make a ripple",
  },
  {
    id: "trail",
    slug: "photo-trail",
    name: "Photo trail",
    hint: "Sweep across the preview to leave snapshots behind.",
    control: "Show trail",
  },
  {
    id: "sunset",
    slug: "sunset-scroll",
    name: "Sunset scroll",
    hint: "Scroll in the preview or use the slider to move from dusk to night.",
    control: "scroll",
  },
  {
    id: "follow",
    slug: "follow-text",
    name: "Follow text",
    hint: "Move over the lettering to turn it toward you.",
    control: "Turn letters",
  },
  {
    id: "book",
    slug: "book-flip",
    name: "Book flip",
    hint: "Turn the page to move from tokens to components.",
    control: "Turn page",
  },
  {
    id: "liquid",
    slug: "liquid-glass",
    name: "Liquid glass",
    hint: "Scroll in the preview or use the slider to move the artwork behind the glass.",
    control: "scroll",
  },
] as const;

type Effect = (typeof effects)[number];
const trailImages = [
  "/home/zentauri-layers.webp",
  "/models/product-3d/forest-environment.jpg",
  "/models/product-3d/sheen-chair-poster.jpg",
];

const trailPoints = [
  { x: 26, y: 55 },
  { x: 44, y: 37 },
  { x: 62, y: 60 },
  { x: 76, y: 43 },
];

function BookPage({
  number,
  title,
  code,
}: {
  number: string;
  title: string;
  code: string;
}) {
  return (
    <>
      <span>{number}</span>
      <strong>{title}</strong>
      <code>{code}</code>
    </>
  );
}

const componentsPage = <BookPage number="02" title="Components" code="/ui" />;

function EffectPreview({ effect }: { effect: Effect }) {
  const scrollTrack = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [played, setPlayed] = useState(false);
  const [point, setPoint] = useState<{ x: number; y: number }>();
  const [points, setPoints] = useState<typeof trailPoints>();
  const scrollEffect = effect.control === "scroll";
  const percent = Math.round(progress * 100);
  const stage = { className: styles.stage, "data-effect": effect.id };
  const pointerStage = { ...stage, tabIndex: -1 };
  const scrollStage = {
    ...stage,
    scrollRef: scrollTrack,
    progress,
    onProgressChange: setProgress,
  };

  function play() {
    const next = !played;
    setPlayed(next);
    switch (effect.id) {
      case "silk":
      case "flashlight":
      case "follow":
        setPoint(next ? { x: 75, y: 30 } : { x: 35, y: 62 });
        break;
      case "ripple":
        setPoint(next ? { x: 48, y: 51 } : { x: 68, y: 41 });
        break;
      case "trail":
        setPoints([...trailPoints]);
        break;
    }
  }

  function setScrollProgress(value: number) {
    const track = scrollTrack.current;
    if (track)
      track.scrollTop = (track.scrollHeight - track.clientHeight) * value;
    setProgress(value);
  }

  function renderEffect() {
    switch (effect.id) {
      case "shatter":
        return (
          <GlassShatter
            {...stage}
            shattered={played}
            hideControl
            surfaceClassName={styles.glassPlate}
          >
            <span className={styles.glassArtwork} />
          </GlassShatter>
        );
      case "silk":
        return (
          <SilkPage
            {...pointerStage}
            point={point}
            surfaceClassName={styles.silkSheet}
          >
            Soft
            <br />
            surface.
          </SilkPage>
        );
      case "flashlight":
        return (
          <FlashlightMode
            {...pointerStage}
            point={point}
            sceneClassName={styles.flashlightScene}
          >
            Find your
            <br />
            focus.
          </FlashlightMode>
        );
      case "pour":
        return (
          <PourScroll {...scrollStage} vesselClassName={styles.pourVessel}>
            {(value) => <span>{Math.round(value * 100)}%</span>}
          </PourScroll>
        );
      case "ripple":
        return (
          <PondRipple {...stage} origin={point} hideControl>
            <span className={styles.pondType}>Still water.</span>
          </PondRipple>
        );
      case "trail":
        return (
          <PhotoTrail
            {...stage}
            images={trailImages}
            points={points}
            hideControl
          >
            <span className={styles.trailType}>In passing.</span>
          </PhotoTrail>
        );
      case "sunset":
        return (
          <SunsetScroll {...scrollStage}>
            {(value) => (
              <span className={styles.sunsetType}>
                {value < 0.52 ? "Afterglow" : "Nightfall"}
              </span>
            )}
          </SunsetScroll>
        );
      case "follow":
        return (
          <FollowText
            {...pointerStage}
            point={point}
            textClassName={styles.followType}
          >
            IN VIEW
          </FollowText>
        );
      case "book":
        return (
          <BookFlip
            {...stage}
            hideControls
            page={played ? 1 : 0}
            bookClassName={styles.book}
            pageClassName={styles.bookPage}
            leftPage={<BookPage number="01" title="Tokens" code="--zui-*" />}
            rightPage={<BookPage number="03" title="Motion" code="/animated" />}
            pages={[componentsPage, componentsPage]}
          />
        );
      case "liquid":
        return (
          <LiquidGlass
            {...scrollStage}
            backdropClassName={styles.glassBackdrop}
            surfaceClassName={styles.liquidGlass}
            backdrop={
              <>
                <span>Color</span>
                <span>in motion.</span>
              </>
            }
          >
            <span>LIQUID GLASS</span>
          </LiquidGlass>
        );
    }
  }

  const action =
    effect.id === "shatter" && played ? "Restore glass" : effect.control;

  return (
    <>
      <div className={styles.stageFrame} aria-hidden="true">
        {renderEffect()}
        {scrollEffect && (
          <div ref={scrollTrack} className={styles.scrollTrack} tabIndex={-1}>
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
              Scroll position <span aria-hidden="true">{percent}%</span>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              aria-valuetext={percent + "%"}
              value={percent}
              onChange={(event) =>
                setScrollProgress(event.currentTarget.valueAsNumber / 100)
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
          Ten interactive experiments built for this site. These effects are
          included in the Zentauri UI package.
        </p>
        {process.env.NEXT_PUBLIC_MOTION_STUDIO_URL && (
          <a
            href={process.env.NEXT_PUBLIC_MOTION_STUDIO_URL}
            className="w-fit text-sm underline underline-offset-4"
          >
            Open Motion Studio
          </a>
        )}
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
      <details className="mt-5">
        <summary className="w-fit cursor-pointer text-sm underline underline-offset-4">
          Motion Lab tutorials
        </summary>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {effects.map(({ slug, name }) => (
            <li key={slug}>
              <Link
                href={`/preview/components/${slug}`}
                className="underline underline-offset-4"
              >
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
