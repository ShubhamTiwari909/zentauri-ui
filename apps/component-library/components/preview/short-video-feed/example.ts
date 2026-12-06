export const example = `"use client";

import { ShortVideoFeed } from "@zentauri-ui/zentauri-components/ui/short-video-feed";

export default function Demo() {
  return (
    <ShortVideoFeed
      label="Color studies"
      height={360}
      items={[
        {
          id: "blue",
          src: "/demos/short-video-feed/blue.mp4",
          poster: "/demos/short-video-feed/blue.png",
          title: "Blue study",
          caption: "A cool palette in motion.",
        },
        {
          id: "amber",
          src: "/demos/short-video-feed/amber.mp4",
          poster: "/demos/short-video-feed/amber.png",
          title: "Amber study",
          caption: "A warmer palette in motion.",
        },
      ]}
    />
  );
}`;
