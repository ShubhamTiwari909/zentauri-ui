import type { MotionElement, Project } from "./schema";

/**
 * Split text (Phase 9): a staggered track on a text layer animates its letters, words or lines in
 * turn, as a staggered track on a group animates its layers. The pieces are made from the text
 * when it plays, so they are not stored in the project: each piece's id is the layer's id, "__"
 * (which an id can't contain) and its number, counting only pieces, never the whitespace between.
 * Lines (schema v7) are the text's own line breaks, so every renderer agrees on them; a line too
 * long for the box still wraps inside its piece.
 */
export type SplitBy = "letter" | "word" | "line";

export type TextRun =
  | { kind: "space"; text: string }
  | { kind: "word"; text: string; pieces: { text: string; index: number }[] };

export const pieceId = (elementId: string, index: number) => `${elementId}__${index}`;

const graphemes = (text: string) =>
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)].map(
        (segment) => segment.segment,
      )
    : [...text];

/**
 * The text as runs of words and the whitespace between them. Whitespace keeps its exact
 * characters, line breaks included, so the text wraps and breaks as it did unsplit. Each word
 * holds its pieces: one per letter, or the word itself. Split by line, each line is one "word"
 * run with one piece, and only line breaks are whitespace runs.
 */
export function splitText(content: string, by: SplitBy): TextRun[] {
  const runs: TextRun[] = [];
  let index = 0;
  if (by === "line") {
    // A line is everything between line breaks, its own spaces included.
    for (const part of content.split(/((?:\r?\n)+)/)) {
      if (part === "") continue;
      if (/^(?:\r?\n)+$/.test(part)) runs.push({ kind: "space", text: part });
      else runs.push({ kind: "word", text: part, pieces: [{ text: part, index: index++ }] });
    }
    return runs;
  }
  for (const part of content.split(/(\s+)/)) {
    if (part === "") continue;
    if (/^\s+$/.test(part)) {
      runs.push({ kind: "space", text: part });
      continue;
    }
    const pieces = (by === "letter" ? graphemes(part) : [part]).map((text) => ({
      text,
      index: index++,
    }));
    runs.push({ kind: "word", text: part, pieces });
  }
  return runs;
}

/** How a text layer is split, from the staggered tracks that play on it; undefined when it isn't. */
export function textSplit(project: Project, elementId: string): SplitBy | undefined {
  for (const timeline of project.timelines) {
    for (const track of timeline.tracks) {
      if (track.target === elementId && track.stagger?.by) return track.stagger.by;
    }
  }
  return undefined;
}

/** The ids a staggered track on `targetId` animates: a group's layers, or a text's pieces. */
export function staggerChildren(project: Project, targetId: string): string[] {
  const target = project.elements.find((element) => element.id === targetId);
  if (target?.type === "text") {
    const by = textSplit(project, targetId);
    if (!by) return [];
    return splitText(target.content, by).flatMap((run) =>
      run.kind === "word" ? run.pieces.map((piece) => pieceId(targetId, piece.index)) : [],
    );
  }
  return project.elements
    .filter((element) => element.parentId === targetId)
    .map((element) => element.id);
}

/** Is this text layer split into pieces? */
export const isSplit = (project: Project, element: MotionElement) =>
  element.type === "text" && textSplit(project, element.id) !== undefined;
