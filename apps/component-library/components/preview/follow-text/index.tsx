import { PreviewApiSection } from "@/components/preview/api-section";
import { MotionEffectPreview } from "@/components/preview/motion-effect-preview";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import Demo from "./demo";
import { example } from "./example";

export default function FollowTextPreview({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <MotionEffectPreview
      seo={seo}
      example={example}
      instruction={
        "Move across the letters or focus the surface and use the arrow keys."
      }
      demo={<Demo />}
    >
      <PreviewApiSection slug="follow-text" />
    </MotionEffectPreview>
  );
}
