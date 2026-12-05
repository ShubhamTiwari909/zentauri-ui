import { ComponentExamplePage } from "@/components/preview/component-example-page";
import { MonthPickerDemo } from "@/components/preview/month-picker/demo";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("month-picker");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function MonthPickerPreviewRoute() {
  return (
    <ComponentExamplePage
      seo={seo}
      slug="month-picker"
      title="Choose a billing period"
      instructions="Open the picker and select a start and end month. Use Page Up and Page Down to change years."
    >
      <MonthPickerDemo />
    </ComponentExamplePage>
  );
}
