import { ProductPatternPreview } from "@/components/preview/product-patterns/component-preview";
import Demo from "@/components/preview/product-patterns/scrubber-demo";
import { productPatternSources } from "@/components/preview/product-patterns/demo-sources";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("timeline-scrubber");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function TimelineScrubberPreviewRoute() {
  return (
    <ProductPatternPreview
      seo={seo}
      code={productPatternSources.scrubber}
      slug="timeline-scrubber"
    >
      <Demo />
    </ProductPatternPreview>
  );
}
