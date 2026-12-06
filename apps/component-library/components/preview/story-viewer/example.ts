export const example = `"use client";

import { StoryViewer } from "@zentauri-ui/zentauri-components/ui/story-viewer";

export default function Demo() {
  return (
    <StoryViewer
      label="Field notes"
      items={[
        {
          id: "trail",
          label: "The trailhead",
          durationMs: 4500,
          content: (
            <div className="grid min-h-52 content-end gap-2 bg-linear-to-br from-emerald-950 to-teal-700 p-6 text-white">
              <p className="text-sm">Field notes</p>
              <p className="text-2xl font-semibold">The trail starts here.</p>
            </div>
          ),
        },
        {
          id: "summit",
          label: "The overlook",
          durationMs: 4500,
          content: (
            <div className="grid min-h-52 content-end gap-2 bg-linear-to-br from-indigo-950 to-blue-800 p-6 text-white">
              <p className="text-sm">Field notes</p>
              <p className="text-2xl font-semibold">
                One last look from the ridge.
              </p>
            </div>
          ),
        },
      ]}
    />
  );
}`;
