import { ProductPatternPreview } from "@/components/preview/product-patterns/component-preview";
import Demo from "@/components/preview/product-patterns/heatmap-demo";
import { productPatternSources } from "@/components/preview/product-patterns/demo-sources";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import heatmapSeo from "@/content/seo/preview/charts/activity-heatmap.json";
import type { PreviewSeoDocument } from "@/lib/preview-seo";

const seo = heatmapSeo as PreviewSeoDocument;
export const metadata = previewSeoDocumentToMetadata(seo);

export default function ActivityHeatmapPreviewRoute() {
  return (
    <ProductPatternPreview
      seo={seo}
      code={productPatternSources.heatmap}
      slug="activity-heatmap"
    >
      <Demo />
    </ProductPatternPreview>
  );
}
