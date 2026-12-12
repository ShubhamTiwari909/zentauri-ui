import ReleaseBeaconPreviewPage from "@/components/preview/release-beacon";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("release-beacon");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function ReleaseBeaconPreviewRoute() {
  return <ReleaseBeaconPreviewPage seo={seo} />;
}
