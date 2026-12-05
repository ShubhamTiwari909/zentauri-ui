import { PreviewApiSection } from "@/components/preview/api-section";
import { MotionEffectPreview } from "@/components/preview/motion-effect-preview";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import Demo from "./demo";
import { example } from "./example";

export default function PourScrollPreview({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <MotionEffectPreview
      seo={seo}
      example={example}
      instruction={
        "Scroll inside the preview, drag the scrollbar, or focus it and use the arrow keys."
      }
      demo={<Demo />}
    >
      <PreviewApiSection slug="pour-scroll" />
    </MotionEffectPreview>
  );
}
