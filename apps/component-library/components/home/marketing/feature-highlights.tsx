import {
  FiBox,
  FiCpu,
  FiLayers,
  FiPackage,
  FiZap,
  FiGrid,
} from "react-icons/fi";

import { SectionShell } from "./section-shell";
import content from "../home-content.module.css";

const FEATURES = [
  {
    icon: FiBox,
    title: "Composable primitives",
    body: "Build layouts from small pieces with predictable props and clear defaults.",
  },
  {
    icon: FiLayers,
    title: "Many appearances",
    body: "Glass, solid, outline, and gradient families across buttons, inputs, and overlays.",
  },
  {
    icon: FiZap,
    title: "Motion where it helps",
    body: "Optional animated entry points for modals, tabs, and toasts powered by Framer Motion.",
  },
  {
    icon: FiCpu,
    title: "Hooks you will use",
    body: "Headless utilities for storage, debouncing, media queries, and focus management.",
  },
  {
    icon: FiPackage,
    title: "Path-level imports",
    body: "Import only what you need from `@zentauri-ui/zentauri-components/ui/...` bundles.",
  },
  {
    icon: FiGrid,
    title: "TypeScript-first",
    body: "Typed APIs and variant props so refactors stay safe as your design system grows.",
  },
] as const;

export function HomeFeatureHighlights() {
  return (
    <SectionShell
      title="Built for product engineers"
      lead="Opinionated visuals with escape hatches—fast to scan, fast to ship."
    >
      <div className={content.ruledList}>
        {FEATURES.map(({ icon: Icon, title, body }) => (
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
