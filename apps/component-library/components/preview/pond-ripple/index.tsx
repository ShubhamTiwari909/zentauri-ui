import { PreviewApiSection } from "@/components/preview/api-section";
import { MotionEffectPreview } from "@/components/preview/motion-effect-preview";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import Demo from "./demo";
import { example } from "./example";

export default function PondRipplePreview({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <MotionEffectPreview
      seo={seo}
      example={example}
      instruction={
        "Tap or click anywhere on the surface, or activate Make a ripple from the keyboard."
      }
      demo={<Demo />}
    >
      <PreviewApiSection slug="pond-ripple" />
    </MotionEffectPreview>
  );
}
