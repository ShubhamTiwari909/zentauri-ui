import { ComponentExamplePage } from "@/components/preview/component-example-page";
import { ToggleGroupDemo } from "@/components/preview/toggle-group/demo";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("toggle-group");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function ToggleGroupPreviewRoute() {
  return (
    <ComponentExamplePage
      seo={seo}
      slug="toggle-group"
      title="Switch the report view"
      instructions="Use arrow keys to move between choices and Space or Enter to select a view."
    >
      <ToggleGroupDemo />
    </ComponentExamplePage>
  );
}
