import { PreviewApiSection } from "@/components/preview/api-section";
import { MotionEffectPreview } from "@/components/preview/motion-effect-preview";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import Demo from "./demo";
import { example } from "./example";

export default function SilkPagePreview({ seo }: { seo: PreviewSeoDocument }) {
  return (
    <MotionEffectPreview
      seo={seo}
      example={example}
      instruction={
        "Move across the fabric, drag on touch, or focus it and use the arrow keys. Home centers the interaction."
      }
      demo={<Demo />}
    >
      <PreviewApiSection slug="silk-page" />
    </MotionEffectPreview>
  );
}
