import { PreviewApiSection } from "@/components/preview/api-section";
import { MotionEffectPreview } from "@/components/preview/motion-effect-preview";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import Demo from "./demo";
import { example } from "./example";

export default function FlashlightModePreview({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <MotionEffectPreview
      seo={seo}
      example={example}
      instruction={
        "Move the pointer over the scene or drag on touch. Focus the scene and use the arrow keys to move the light."
      }
      demo={<Demo />}
    >
      <PreviewApiSection slug="flashlight-mode" />
    </MotionEffectPreview>
  );
}
