import SidebarPreviewPage from "@/components/preview/sidebar";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("sidebar");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function SidebarPreviewRoute() {
  return <SidebarPreviewPage seo={seo} />;
}
