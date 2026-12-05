import { ComponentExamplePage } from "@/components/preview/component-example-page";
import { BottomNavigationDemo } from "@/components/preview/bottom-navigation/demo";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("bottom-navigation");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function BottomNavigationPreviewRoute() {
  return (
    <ComponentExamplePage
      seo={seo}
      slug="bottom-navigation"
      title="Browse a mobile workspace"
      instructions="Choose a destination to switch the sample workspace view."
    >
      <BottomNavigationDemo />
    </ComponentExamplePage>
  );
}
