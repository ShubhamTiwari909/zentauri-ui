import { PreviewApiSection } from "@/components/preview/api-section";
import { MotionEffectPreview } from "@/components/preview/motion-effect-preview";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import Demo from "./demo";
import { example } from "./example";

export default function BookFlipPreview({ seo }: { seo: PreviewSeoDocument }) {
  return (
    <MotionEffectPreview
      seo={seo}
      example={example}
      instruction={
        "Use Previous page and Next page, or focus the book and use the arrow keys, Home, and End."
      }
      demo={<Demo />}
    >
      <PreviewApiSection slug="book-flip" />
    </MotionEffectPreview>
  );
}
