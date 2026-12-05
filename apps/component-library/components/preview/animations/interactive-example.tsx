import { Section } from "@/components/common/Section";
import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";
import type { InteractiveAnimationPreviewSlug } from "@/lib/animations-preview-registry";

import { workflowExampleSources } from "../workflow-example-sources";
import ListPresenceExample from "./examples/list-presence";
import SharedLayoutExample from "./examples/shared-layout-transition";
import AutoHeightExample from "./examples/auto-height-collapse";
import StatusTransitionExample from "./examples/status-transition";

const examples = {
  "list-presence": {
    Demo: ListPresenceExample,
    instruction: "Toggle filters or reverse their order.",
  },
  "shared-layout-transition": {
    Demo: SharedLayoutExample,
    instruction: "Choose a queue to move the selection indicator.",
  },
  "auto-height-collapse": {
    Demo: AutoHeightExample,
    instruction:
      "Open the tool details and append a line to see the height change.",
  },
  "status-transition": {
    Demo: StatusTransitionExample,
    instruction: "Switch between pending, success, and error.",
  },
};

export function InteractiveAnimationExample({
  slug,
}: {
  slug: InteractiveAnimationPreviewSlug;
}) {
  const { Demo, instruction } = examples[slug];
  return (
    <Section variant="themed-panel" className="space-y-4">
      <h2 className="text-2xl font-semibold">Interactive example</h2>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        {instruction}
      </p>
      <PreviewCodeShowcase code={workflowExampleSources[slug]}>
        <Demo />
      </PreviewCodeShowcase>
    </Section>
  );
}
