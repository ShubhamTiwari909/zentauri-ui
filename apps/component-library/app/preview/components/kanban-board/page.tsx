import { ProductPatternPreview } from "@/components/preview/product-patterns/component-preview";
import Demo from "@/components/preview/product-patterns/kanban-demo";
import { productPatternSources } from "@/components/preview/product-patterns/demo-sources";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("kanban-board");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function KanbanBoardPreviewRoute() {
  return (
    <ProductPatternPreview
      seo={seo}
      code={productPatternSources.kanban}
      slug="kanban-board"
    >
      <Demo />
    </ProductPatternPreview>
  );
}
