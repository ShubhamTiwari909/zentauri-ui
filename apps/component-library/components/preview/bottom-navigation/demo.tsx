"use client";

import { useState } from "react";
import { FiHome, FiInbox, FiSettings } from "react-icons/fi";
import {
  BottomNavigation,
  bottomNavigationAppearances,
} from "@zentauri-ui/zentauri-components/ui/bottom-navigation";

import { AppearanceShowcase } from "@/components/preview/appearance-showcase";

const items = [
  { id: "home", label: "Home", href: "#workspace-home", icon: <FiHome /> },
  { id: "inbox", label: "Inbox", href: "#workspace-inbox", icon: <FiInbox /> },
  {
    id: "settings",
    label: "Settings",
    href: "#workspace-settings",
    icon: <FiSettings />,
  },
];

const views: Record<string, string> = {
  home: "Your weekly operations summary is ready.",
  inbox: "3 orders are waiting for review.",
  settings: "Weekly status emails are enabled.",
};

function Example({
  appearance,
}: {
  appearance: (typeof bottomNavigationAppearances)[number];
}) {
  const [active, setActive] = useState("home");

  return (
    <div className="max-w-sm rounded-xl border border-current/20 p-2">
      <div aria-live="polite">
        {items.map(({ id, label }) => (
          <section
            key={id}
            hidden={id !== active}
            id={"workspace-" + id}
            className="min-h-28 p-3"
          >
            <h3 className="font-semibold">{label}</h3>
            <p className="mt-1 text-sm">{views[id]}</p>
          </section>
        ))}
      </div>
      <BottomNavigation
        aria-label="Workspace destinations"
        appearance={appearance}
        items={items}
        activeId={active}
        onNavigate={(item, event) => {
          event.preventDefault();
          setActive(item.id);
        }}
      />
    </div>
  );
}

const exampleCode = `"use client";

import { useState } from "react";
import { FiHome, FiInbox, FiSettings } from "react-icons/fi";
import { BottomNavigation } from "@zentauri-ui/zentauri-components/ui/bottom-navigation";

const items = [
  { id: "home", label: "Home", href: "#workspace-home", icon: <FiHome /> },
  { id: "inbox", label: "Inbox", href: "#workspace-inbox", icon: <FiInbox /> },
  { id: "settings", label: "Settings", href: "#workspace-settings", icon: <FiSettings /> },
];

const views: Record<string, string> = {
  home: "Your weekly operations summary is ready.",
  inbox: "3 orders are waiting for review.",
  settings: "Weekly status emails are enabled.",
};

export default function Example() {
  const appearance = "__APPEARANCE__";
  const [active, setActive] = useState("home");

  return (
    <div className="max-w-sm rounded-xl border border-current/20 p-2">
      <div aria-live="polite">
        {items.map(({ id, label }) => (
          <section key={id} hidden={id !== active} id={"workspace-" + id} className="min-h-28 p-3">
            <h3 className="font-semibold">{label}</h3>
            <p className="mt-1 text-sm">{views[id]}</p>
          </section>
        ))}
      </div>
      <BottomNavigation
        aria-label="Workspace destinations"
        appearance={appearance}
        items={items}
        activeId={active}
        onNavigate={(item, event) => {
          event.preventDefault();
          setActive(item.id);
        }}
      />
    </div>
  );
}`;

export function BottomNavigationDemo() {
  return (
    <AppearanceShowcase
      appearances={bottomNavigationAppearances}
      initialAppearance="default"
      code={(appearance) => exampleCode.replace("__APPEARANCE__", appearance)}
    >
      {(appearance) => <Example appearance={appearance} />}
    </AppearanceShowcase>
  );
}
