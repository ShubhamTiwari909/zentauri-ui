import { PreviewApiSection } from "@/components/preview/api-section";
import { InteractionPreview } from "@/components/preview/interaction-preview";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import Demo from "./demo";
import { example } from "./example";

export default function WheelPickerPreview({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <InteractionPreview
      seo={seo}
      api={<PreviewApiSection slug="wheel-picker" />}
      example={example}
      instruction="Scroll the list or focus it and use the arrow keys. Home and End move to the first and last available options."
    >
      <Demo />
    </InteractionPreview>
  );
}
