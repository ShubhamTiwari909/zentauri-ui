import ConversationThreadPreviewPage from "@/components/preview/conversation-thread";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("conversation-thread");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function ConversationThreadPreviewRoute() {
  return <ConversationThreadPreviewPage seo={seo} />;
}
