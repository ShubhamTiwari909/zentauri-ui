export const example = `"use client";

import { useState } from "react";
import { SwipeActions } from "@zentauri-ui/zentauri-components/ui/swipe-actions";

export default function Demo() {
  const [read, setRead] = useState(false);
  const [saved, setSaved] = useState(false);

  return (
    <SwipeActions
      label="Weekly dispatch actions"
      actions={[
        {
          id: "read",
          label: read ? "Mark unread" : "Mark as read",
          onAction: () => setRead(!read),
        },
        {
          id: "save",
          label: saved ? "Unsave" : "Save",
          onAction: () => setSaved(!saved),
        },
      ]}
    >
      <p className="font-semibold">Weekly dispatch</p>
      <p role="status" className="text-sm">
        {read ? "Read" : "Unread"}
        {saved ? " · Saved" : ""}
      </p>
    </SwipeActions>
  );
}`;
