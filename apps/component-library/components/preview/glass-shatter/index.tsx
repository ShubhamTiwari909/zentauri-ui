import { PreviewApiSection } from "@/components/preview/api-section";
import { MotionEffectPreview } from "@/components/preview/motion-effect-preview";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import Demo from "./demo";
import { example } from "./example";

export default function GlassShatterPreview({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <MotionEffectPreview
      seo={seo}
      example={example}
      instruction={"Use Shatter glass and Restore glass to toggle the effect."}
      demo={<Demo />}
    >
      <PreviewApiSection slug="glass-shatter" />
    </MotionEffectPreview>
  );
}
