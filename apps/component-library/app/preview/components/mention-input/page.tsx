import { ComponentExamplePage } from "@/components/preview/component-example-page";
import { MentionInputDemo } from "@/components/preview/mention-input/demo";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("mention-input");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function MentionInputPreviewRoute() {
  return (
    <ComponentExamplePage
      seo={seo}
      slug="mention-input"
      title="Mention a teammate"
      instructions="Type @ to look up a teammate, then select a result with the arrow keys and Enter."
    >
      <MentionInputDemo />
    </ComponentExamplePage>
  );
}
