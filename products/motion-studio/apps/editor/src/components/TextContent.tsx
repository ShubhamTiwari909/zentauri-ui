import {
  pieceId,
  splitText,
  textSplit,
  type ElementValues,
  type MotionElement,
  type Project,
} from "@motion-studio/core";
import { animatedStyle } from "../lib/animated-style";
import { pieceStyle } from "../lib/static-style";

/**
 * A text layer's content. Split text (schema v6) is a box per letter or word, each carrying its
 * piece id so the reference values and the live engines reach it, with the whitespace between
 * them kept as written. Letters sit in word boxes that don't break, as in exports.
 */
export function TextContent({
  project,
  element,
  sampled,
  idAttribute,
}: {
  project: Project;
  element: Extract<MotionElement, { type: "text" }>;
  sampled: Map<string, ElementValues> | null | undefined;
  idAttribute: "data-canvas-id" | "data-try-id";
}) {
  const by = textSplit(project, element.id);
  if (!by) return <>{element.content}</>;
  const piece = (p: { text: string; index: number }) => {
    const id = pieceId(element.id, p.index);
    return (
      <span
        key={id}
        {...{ [idAttribute]: id }}
        style={{ ...pieceStyle(project, id), ...animatedStyle(sampled?.get(id)) }}
      >
        {p.text}
      </span>
    );
  };
  return (
    <>
      {splitText(element.content, by).map((run, index) =>
        run.kind === "space" ? (
          run.text
        ) : by === "letter" ? (
          <span key={index} className="inline-block whitespace-nowrap">
            {run.pieces.map(piece)}
          </span>
        ) : (
          piece(run.pieces[0]!)
        ),
      )}
    </>
  );
}
