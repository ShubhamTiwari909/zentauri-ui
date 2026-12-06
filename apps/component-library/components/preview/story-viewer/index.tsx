import { PreviewApiSection } from "@/components/preview/api-section";
import { InteractionPreview } from "@/components/preview/interaction-preview";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import Demo from "./demo";
import { example } from "./example";

export default function StoryViewerPreview({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <InteractionPreview
      seo={seo}
      api={<PreviewApiSection slug="story-viewer" />}
      example={example}
      instruction="Press Play to start the walkthrough. Use Previous and Next to browse at your own pace."
    >
      <Demo />
    </InteractionPreview>
  );
}
