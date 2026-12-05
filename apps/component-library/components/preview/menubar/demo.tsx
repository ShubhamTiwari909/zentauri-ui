"use client";

import { useState } from "react";
import {
  Menubar,
  menubarAppearances,
} from "@zentauri-ui/zentauri-components/ui/menubar";

import { AppearanceShowcase } from "@/components/preview/appearance-showcase";

const menus = [
  {
    id: "file",
    label: "File",
    items: [
      { id: "duplicate", label: "Duplicate report" },
      { id: "reset", label: "Reset report" },
    ],
  },
  {
    id: "edit",
    label: "Edit",
    items: [{ id: "archive", label: "Archive report" }],
  },
  {
    id: "view",
    label: "View",
    items: [{ id: "details", label: "Toggle details" }],
  },
];

function Example({
  appearance,
}: {
  appearance: (typeof menubarAppearances)[number];
}) {
  const [report, setReport] = useState("October orders");
  const [showDetails, setShowDetails] = useState(true);

  return (
    <div className="max-w-md space-y-3 rounded-lg border border-current/20 p-4">
      <Menubar
        aria-label="Report commands"
        appearance={appearance}
        menus={menus}
        onAction={(action) => {
          if (action === "duplicate") setReport("October orders (copy)");
          if (action === "archive") setReport("October orders (archived)");
          if (action === "reset") {
            setReport("October orders");
            setShowDetails(true);
          }
          if (action === "details") setShowDetails((shown) => !shown);
        }}
      />
      <div
        aria-live="polite"
        className="min-h-20 border-t border-current/20 pt-3"
      >
        <h3 className="font-semibold">{report}</h3>
        {showDetails && (
          <p className="mt-1 text-sm">24 shipped · 6 in progress</p>
        )}
      </div>
    </div>
  );
}

const exampleCode = `"use client";

import { useState } from "react";
import { Menubar } from "@zentauri-ui/zentauri-components/ui/menubar";

const menus = [
  { id: "file", label: "File", items: [{ id: "duplicate", label: "Duplicate report" }, { id: "reset", label: "Reset report" }] },
  { id: "edit", label: "Edit", items: [{ id: "archive", label: "Archive report" }] },
  { id: "view", label: "View", items: [{ id: "details", label: "Toggle details" }] },
];

export default function Example() {
  const appearance = "__APPEARANCE__";
  const [report, setReport] = useState("October orders");
  const [showDetails, setShowDetails] = useState(true);

  return (
    <div className="max-w-md space-y-3 rounded-lg border border-current/20 p-4">
      <Menubar
        aria-label="Report commands"
        appearance={appearance}
        menus={menus}
        onAction={(action) => {
          if (action === "duplicate") setReport("October orders (copy)");
          if (action === "archive") setReport("October orders (archived)");
          if (action === "reset") { setReport("October orders"); setShowDetails(true); }
          if (action === "details") setShowDetails((shown) => !shown);
        }}
      />
      <div aria-live="polite" className="min-h-20 border-t border-current/20 pt-3">
        <h3 className="font-semibold">{report}</h3>
        {showDetails && <p className="mt-1 text-sm">24 shipped · 6 in progress</p>}
      </div>
    </div>
  );
}`;

export function MenubarDemo() {
  return (
    <AppearanceShowcase
      appearances={menubarAppearances}
      initialAppearance="default"
      code={(appearance) => exampleCode.replace("__APPEARANCE__", appearance)}
    >
      {(appearance) => <Example appearance={appearance} />}
    </AppearanceShowcase>
  );
}
