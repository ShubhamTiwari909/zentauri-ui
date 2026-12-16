import {
  createReferencePlayer,
  isInteractive,
  playbackDuration,
  type AnimationPlayer,
} from "@motion-studio/core";
import {
  repeatIssue,
  createGsapPlayer,
  createMotionPlayer,
  createWaapiPlayer,
} from "@motion-studio/engines";
import { create } from "zustand";
import { activeTimeline } from "../lib/project";
import { documentStore } from "./document-store";
import { useSessionStore } from "./session-store";

export const SPEEDS = [0.25, 0.5, 1, 2] as const;

/** Which engine plays the preview. GSAP and Motion animate the canvas nodes themselves. */
export type PreviewEngine = "reference" | "gsap" | "motion" | "waapi";
export const isDomEngine = (engine: PreviewEngine) => engine !== "reference";

type PlaybackState = {
  engine: PreviewEngine;
  time: number;
  duration: number;
  playing: boolean;
  speed: number;
  loop: boolean;
};

/**
 * Playback runs on an AnimationPlayer: the core reference player, or the GSAP adapter driving the
 * canvas's own DOM nodes. The store mirrors the player for React. Session state: never saved.
 */
export const usePlaybackStore = create<PlaybackState>(() => ({
  engine: "reference",
  time: 0,
  duration: 0,
  playing: false,
  speed: 1,
  loop: false,
}));

let player: AnimationPlayer | null = null;
let openCount = -1;

function mirror(p: AnimationPlayer) {
  usePlaybackStore.setState({
    time: p.time,
    duration: p.duration,
    playing: p.playing,
    speed: p.speed,
    loop: p.loop,
  });
}

/** Swap in a new player, carrying over time, speed and loop. */
function install(next: AnimationPlayer, time: number) {
  player?.destroy();
  player = next;
  player.subscribe(mirror);
  player.seek(Math.min(time, player.duration));
  mirror(player);
}

/** The timeline playback drives: the one being edited (see session-store). */
function activeId(): string | undefined {
  const project = documentStore.getState().project;
  return project
    ? activeTimeline(project, useSessionStore.getState().activeTimelineId)?.id
    : undefined;
}

function currentDuration() {
  const project = documentStore.getState().project;
  return project ? playbackDuration(project, activeId()) : 0;
}

function installReference(time: number) {
  const { speed, loop } = usePlaybackStore.getState();
  install(createReferencePlayer({ duration: currentDuration(), speed, loop }), time);
}

/** Called by the canvas after it renders the current project with a DOM engine selected. */
export function attachDomPreview(resolveTarget: (elementId: string) => Element | null) {
  const project = documentStore.getState().project;
  const { engine, speed, loop, time } = usePlaybackStore.getState();
  if (!project || !isDomEngine(engine)) return;
  const create = { gsap: createGsapPlayer, motion: createMotionPlayer, waapi: createWaapiPlayer }[
    engine
  ];
  install(create({ project, resolveTarget, speed, loop, timelineId: activeId() }), time);
}

function needsReference(engine: PreviewEngine) {
  const project = documentStore.getState().project;
  return project && engine !== "reference" && (project.depth || repeatIssue(project, engine));
}
function onDocumentChange() {
  const { openCount: opened } = documentStore.getState();
  const reopened = opened !== openCount;
  openCount = opened;
  // Another document: its timelines aren't this one's, so start on its load timeline.
  if (reopened && useSessionStore.getState().activeTimelineId !== null) {
    useSessionStore.setState({ activeTimelineId: null });
  }
  const duration = currentDuration();
  // A newly opened document starts on its last frame, so its finished design shows.
  const time = reopened ? duration : usePlaybackStore.getState().time;

  if (needsReference(usePlaybackStore.getState().engine)) {
    player?.destroy();
    player = null;
    usePlaybackStore.setState({ engine: "reference", playing: false });
  }
  if (isDomEngine(usePlaybackStore.getState().engine)) {
    // Hand the DOM back before React renders the edit; the canvas re-attaches the engine after.
    player?.destroy();
    player = null;
    usePlaybackStore.setState({ time: Math.min(time, duration), duration, playing: false });
    return;
  }
  if (!player || reopened || player.duration !== duration) installReference(time);
}

onDocumentChange();
documentStore.subscribe(onDocumentChange);

/**
 * Switching timelines starts the new one where it reads best: an interaction at its start, at
 * rest, ready to play; the load animation at its end, showing the finished design.
 */
useSessionStore.subscribe((state, previous) => {
  if (state.activeTimelineId === previous.activeTimelineId) return;
  const project = documentStore.getState().project;
  const timeline = project ? activeTimeline(project, state.activeTimelineId) : undefined;
  const time = timeline && isInteractive(timeline) ? 0 : currentDuration();
  player?.destroy();
  player = null;
  const { engine } = usePlaybackStore.getState();
  // DOM engines re-attach from the canvas, which watches the active timeline.
  if (engine === "reference") installReference(time);
  else usePlaybackStore.setState({ time, duration: currentDuration(), playing: false });
});

/** The active timeline's id, for the canvas to sample with. */
export const playbackTimelineId = activeId;

export const playback = {
  toggle() {
    if (!player) return;
    if (player.playing) player.pause();
    else player.play();
  },
  restart: () => player?.restart(),
  pause: () => player?.pause(),
  seek: (ms: number) => {
    if (player) player.seek(ms);
    else usePlaybackStore.setState({ time: Math.min(Math.max(0, ms), currentDuration()) });
  },
  setSpeed: (speed: number) => player?.setSpeed(speed),
  setLoop: (loop: boolean) => player?.setLoop(loop),
  setEngine(engine: PreviewEngine) {
    const state = usePlaybackStore.getState();
    if (state.engine === engine || needsReference(engine)) return;
    // Destroy first: a DOM engine must hand back its inline styles before React re-renders.
    player?.destroy();
    player = null;
    usePlaybackStore.setState({ engine, playing: false });
    // DOM engines attach from the canvas once React has rendered it without reference styles.
    if (engine === "reference") installReference(state.time);
  },
};
