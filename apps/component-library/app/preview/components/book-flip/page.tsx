import BookFlipPreview from "@/components/preview/book-flip";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("book-flip");

export const metadata = previewSeoDocumentToMetadata(seo);

export default function BookFlipPreviewRoute() {
  return <BookFlipPreview seo={seo} />;
}
