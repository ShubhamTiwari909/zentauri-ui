import {
  FiCheckCircle,
  FiCommand,
  FiEye,
  FiMove,
  FiTarget,
} from "react-icons/fi";

import { PACKAGE_TEST_HEALTH } from "./package-health-data";
import { SectionShell } from "./section-shell";
import content from "../home-content.module.css";

const ACCESSIBILITY_AREA = PACKAGE_TEST_HEALTH.areas.find((area) =>
  area.area.startsWith("Accessibility"),
);

const A11Y_TEST_COUNT = ACCESSIBILITY_AREA?.tests ?? 0;

const A11Y_PILLARS = [
  {
    icon: FiCheckCircle,
    title: "axe-core checks for interactive components",
    body: "The suite checks selected buttons, inputs, overlays, menus, and listboxes with axe-core.",
  },
  {
    icon: FiMove,
    title: "Arrow-key navigation",
    body: "Tabs, Select, Combobox, and menus roam with Arrow keys and jump with Home/End, skipping disabled items the way assistive tech expects.",
  },
  {
    icon: FiTarget,
    title: "Focus order and roving tabindex",
    body: "Examples such as Tabs test roving focus within a composite control.",
  },
  {
    icon: FiCommand,
    title: "Escape, Enter, and Space",
    body: "Dialogs close on Escape and restore focus to their trigger; keyboard tests exercise activation with Enter and Space.",
  },
  {
    icon: FiEye,
    title: "Focus trapping in overlays",
    body: "The Modal and Drawer tests exercise focus behavior around overlays.",
  },
  {
    icon: FiCheckCircle,
    title: "Wired ARIA relationships",
    body: "Triggers, listboxes, tabpanels, and dialogs expose the roles, labels, and aria-* wiring that screen readers rely on to announce state.",
  },
] as const;

export function HomeAccessibility() {
  return (
    <SectionShell
      title="Accessibility checks for components"
      lead={`The package test inventory records ${A11Y_TEST_COUNT} accessibility checks, including axe-core and keyboard interaction tests.`}
    >
      <div className={content.accessibilityList}>
        {A11Y_PILLARS.map(({ icon: Icon, title, body }) => (
          <article key={title}>
            <Icon aria-hidden />
            <div>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-sm leading-6">{body}</p>
            </div>
          </article>
        ))}
      </div>
    </SectionShell>
  );
}
