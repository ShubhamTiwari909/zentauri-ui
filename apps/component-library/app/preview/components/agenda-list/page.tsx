import AgendaListPreviewPage from "@/components/preview/agenda-list";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("agenda-list");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function AgendaListPreviewRoute() {
  return <AgendaListPreviewPage seo={seo} />;
}
