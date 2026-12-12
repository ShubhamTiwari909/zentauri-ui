import { ReleaseBeacon } from "@zentauri-ui/zentauri-components/ui/release-beacon";

import CodeHighlight from "@/components/CodeHighlight";
import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { PreviewApiSection } from "@/components/preview/api-section";
import { PreviewHeroSeoBlock } from "@/components/preview/seo/hero-seo-block";
import { PreviewSeoDoc } from "@/components/preview/seo/seo-doc";
import type { PreviewSeoDocument } from "@/lib/preview-seo";

import { ReleaseBeaconDemo } from "./release-beacon-demo";

const releaseBeaconDemoCode = `"use client";

import { useState } from "react";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import { ReleaseBeaconAnimated } from "@zentauri-ui/zentauri-components/ui/release-beacon/animated";

export function ReleaseBeaconDemo() {
  const [attempt, setAttempt] = useState(0);

  return (
    <div className="max-w-xl space-y-3">
      <ReleaseBeaconAnimated
        key={attempt}
        appearance="violet"
        environment="Production"
        version="v2.8.1"
        liveLabel="Live"
      />
      <Button appearance="outline" size="sm" onClick={() => setAttempt((value) => value + 1)}>
        Replay entrance
      </Button>
    </div>
  );
}`;

const appearances = ["emerald", "blue", "violet", "slate"] as const;

const appearanceCode = `import { ReleaseBeacon } from "@zentauri-ui/zentauri-components/ui/release-beacon";

const appearances = ["emerald", "blue", "violet", "slate"] as const;

appearances.map((appearance) => (
  <ReleaseBeacon
    key={appearance}
    appearance={appearance}
    environment="Preview"
    version="v2.8.1-rc.1"
    size="sm"
  />
));`;

export default function ReleaseBeaconPreviewPage({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <PreviewPageShell>
      <Section variant="hero">
        <PreviewHeroSeoBlock seo={seo} />
      </Section>
      <Section variant="themed-panel" className="space-y-4">
        <h2 className="text-2xl font-semibold">Optional entrance</h2>
        <PreviewCodeShowcase code={releaseBeaconDemoCode}>
          <ReleaseBeaconDemo />
        </PreviewCodeShowcase>
      </Section>
      <Section variant="themed-panel" className="space-y-4">
        <h2 className="text-2xl font-semibold">Appearances</h2>
        <PreviewCodeShowcase code={appearanceCode}>
          <ul className="grid gap-4 md:grid-cols-2">
            {appearances.map((appearance) => (
              <li key={appearance} className="min-w-0 space-y-2">
                <p className="text-sm font-medium capitalize">{appearance}</p>
                <ReleaseBeacon
                  appearance={appearance}
                  environment="Preview"
                  version="v2.8.1-rc.1"
                  size="sm"
                />
              </li>
            ))}
          </ul>
        </PreviewCodeShowcase>
      </Section>
      <Section variant="themed-panel" className="space-y-4">
        <h2 className="text-2xl font-semibold">Installation</h2>
        <CodeHighlight
          language="bash"
          codeString={`pnpm add @zentauri-ui/zentauri-components

# For the animated entry
pnpm add framer-motion

# To copy the animated source into an initialized project
pnpm dlx @zentauri-ui/zentauri-components add --animated release-beacon`}
        />
      </Section>
      <PreviewApiSection slug="release-beacon" />
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
