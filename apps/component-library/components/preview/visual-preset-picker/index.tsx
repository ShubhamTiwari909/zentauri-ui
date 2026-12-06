import { PreviewApiSection } from "@/components/preview/api-section";
import { InteractionPreview } from "@/components/preview/interaction-preview";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import Demo from "./demo";
import { example } from "./example";

export default function VisualPresetPickerPreview({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <InteractionPreview
      seo={seo}
      api={<PreviewApiSection slug="visual-preset-picker" />}
      example={example}
      instruction="Choose a palette to update the preview. Use the arrow keys to move through the choices."
    >
      <Demo />
    </InteractionPreview>
  );
}
