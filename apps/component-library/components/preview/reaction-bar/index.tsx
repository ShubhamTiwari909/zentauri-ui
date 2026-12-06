import { PreviewApiSection } from "@/components/preview/api-section";
import { InteractionPreview } from "@/components/preview/interaction-preview";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import Demo from "./demo";
import { example } from "./example";

export default function ReactionBarPreview({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <InteractionPreview
      seo={seo}
      api={<PreviewApiSection slug="reaction-bar" />}
      example={example}
      instruction="Toggle an existing reaction, or choose another emoji from Add reaction."
    >
      <Demo />
    </InteractionPreview>
  );
}
