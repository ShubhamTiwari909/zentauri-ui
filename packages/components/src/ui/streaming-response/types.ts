import type { ComponentPropsWithRef } from "react";
import type { SourceCitationItem } from "../source-citation";

export type StreamingResponseProps = Omit<
  ComponentPropsWithRef<"div">,
  "children"
> & {
  /** Accumulated response, including the current partial chunk. */
  text: string;
  /** Render literal text or the supported formatting and citation syntax. */
  format?: "plain" | "rich";
  /** Marks the content busy and suppresses announcements of partial chunks. */
  streaming?: boolean;
  /** Match [[id]] markers to sources with HTTP(S), root-relative or fragment links. */
  sources?: readonly SourceCitationItem[];
  /** Accessible name and visible heading of the referenced sources. */
  sourcesLabel?: string;
};
