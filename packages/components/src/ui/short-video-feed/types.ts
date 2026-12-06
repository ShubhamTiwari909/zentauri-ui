import type { ReactNode } from "react";

export type ShortVideoFeedItem = {
  id: string;
  src: string;
  title: string;
  poster?: string;
  caption?: ReactNode;
  actions?: ReactNode;
  captions?: { src: string; language: string; label: string };
};

export type ShortVideoFeedProps = {
  items: readonly ShortVideoFeedItem[];
  label?: string;
  /** Play the visible active clip muted unless reduced motion is requested. Defaults to false. */
  autoPlay?: boolean;
  onActiveItemChange?: (id: string) => void;
  /** Viewport height in pixels. Defaults to 480. */
  height?: number;
  className?: string;
};
