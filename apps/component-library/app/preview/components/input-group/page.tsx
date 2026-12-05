import { ComponentExamplePage } from "@/components/preview/component-example-page";
import { InputGroupDemo } from "@/components/preview/input-group/demo";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("input-group");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function InputGroupPreviewRoute() {
  return (
    <ComponentExamplePage
      seo={seo}
      slug="input-group"
      title="Copy an API endpoint"
      instructions="The endpoint prefix and copy action share the same outline as the field."
    >
      <InputGroupDemo />
    </ComponentExamplePage>
  );
}
