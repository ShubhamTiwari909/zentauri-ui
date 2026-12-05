"use client";

import {
  SourceCitation,
  SourceCitationList,
  sourceCitationAppearances,
  type SourceCitationAppearance,
} from "@zentauri-ui/zentauri-components/ui/source-citation";

import { AppearanceShowcase } from "../appearance-showcase";

const sources = [
  {
    id: "dialog",
    title: "WAI-ARIA Dialog Pattern",
    href: "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/",
    description: "Keyboard and focus behavior for modal dialogs.",
  },
  {
    id: "focus",
    title: "W3C Focus Visible",
    href: "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html",
    description: "Guidance on showing a visible keyboard focus indicator.",
  },
] as const;

function Example({ appearance }: { appearance: SourceCitationAppearance }) {
  return (
    <div className="max-w-xl space-y-3">
      <p className="leading-relaxed">
        Move focus into a modal dialog when it opens{" "}
        <SourceCitation
          source={sources[0]}
          number={1}
          appearance={appearance}
        />
        . Keep keyboard focus visible{" "}
        <SourceCitation
          source={sources[1]}
          number={2}
          appearance={appearance}
        />
        .
      </p>
      <SourceCitationList sources={sources} appearance={appearance} />
    </div>
  );
}

function exampleCode(appearance: SourceCitationAppearance) {
  return `"use client";

import {
  SourceCitation,
  SourceCitationList,
  type SourceCitationAppearance,
} from "@zentauri-ui/zentauri-components/ui/source-citation";

const sources = [
  {
    id: "dialog",
    title: "WAI-ARIA Dialog Pattern",
    href: "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/",
    description: "Keyboard and focus behavior for modal dialogs.",
  },
  {
    id: "focus",
    title: "W3C Focus Visible",
    href: "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html",
    description: "Guidance on showing a visible keyboard focus indicator.",
  },
] as const;

export default function Example() {
  const appearance: SourceCitationAppearance = "${appearance}";
  return (
    <div className="max-w-xl space-y-3">
      <p className="leading-relaxed">
        Move focus into a modal dialog when it opens{" "}
        <SourceCitation source={sources[0]} number={1} appearance={appearance} />.
        Keep keyboard focus visible{" "}
        <SourceCitation source={sources[1]} number={2} appearance={appearance} />.
      </p>
      <SourceCitationList sources={sources} appearance={appearance} />
    </div>
  );
}`;
}

export function SourceCitationDemo() {
  return (
    <AppearanceShowcase
      appearances={sourceCitationAppearances}
      initialAppearance="default"
      code={exampleCode}
    >
      {(appearance) => <Example appearance={appearance} />}
    </AppearanceShowcase>
  );
}
