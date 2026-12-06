import { PreviewApiSection } from "@/components/preview/api-section";
import { MotionEffectPreview } from "@/components/preview/motion-effect-preview";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import Demo from "./demo";
import { example } from "./example";

export default function PhotoTrailPreview({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <MotionEffectPreview
      seo={seo}
      example={example}
      instruction={
        "Sweep across the surface, or activate Show trail to stamp four images with a keyboard or touch."
      }
      demo={<Demo />}
    >
      <PreviewApiSection slug="photo-trail" />
    </MotionEffectPreview>
  );
}
