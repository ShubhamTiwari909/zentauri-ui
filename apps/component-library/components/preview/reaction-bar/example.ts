export const example = `"use client";

import { ReactionBar } from "@zentauri-ui/zentauri-components/ui/reaction-bar";

export default function Demo() {
  return (
    <ReactionBar
      label="Reactions to the release note"
      reactions={[
        { id: "like", emoji: "👍", label: "Thumbs up", count: 4 },
        { id: "celebrate", emoji: "🎉", label: "Celebrate", count: 2 },
        { id: "sparkles", emoji: "✨", label: "Sparkles" },
        { id: "eyes", emoji: "👀", label: "Eyes" },
      ]}
    />
  );
}`;
