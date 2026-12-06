import { PreviewApiSection } from "@/components/preview/api-section";
import { InteractionPreview } from "@/components/preview/interaction-preview";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import Demo from "./demo";
import { example } from "./example";

export default function ShortVideoFeedPreview({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <InteractionPreview
      seo={seo}
      api={<PreviewApiSection slug="short-video-feed" />}
      example={example}
      instruction="Play a clip, then scroll or use Next video to switch. Replace the sample asset paths with your own clips."
    >
      <Demo />
    </InteractionPreview>
  );
}
