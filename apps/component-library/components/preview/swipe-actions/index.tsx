import { PreviewApiSection } from "@/components/preview/api-section";
import { InteractionPreview } from "@/components/preview/interaction-preview";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import Demo from "./demo";
import { example } from "./example";

export default function SwipeActionsPreview({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <InteractionPreview
      seo={seo}
      api={<PreviewApiSection slug="swipe-actions" />}
      example={example}
      instruction="Swipe the row toward its leading edge to reveal actions, or open them with the options button."
    >
      <Demo />
    </InteractionPreview>
  );
}
