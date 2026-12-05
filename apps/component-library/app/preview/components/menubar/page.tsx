import { ComponentExamplePage } from "@/components/preview/component-example-page";
import { MenubarDemo } from "@/components/preview/menubar/demo";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("menubar");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function MenubarPreviewRoute() {
  return (
    <ComponentExamplePage
      seo={seo}
      slug="menubar"
      title="Edit a report"
      instructions="Open File, Edit, or View, or use the arrow keys to move between menus and commands."
    >
      <MenubarDemo />
    </ComponentExamplePage>
  );
}
