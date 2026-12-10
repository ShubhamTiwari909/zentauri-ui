import "katex/dist/katex.min.css";
import RichTextFieldPreview from "@/components/preview/rich-text-field";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("rich-text-field");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function RichTextFieldRoute() {
  return <RichTextFieldPreview seo={seo} />;
}
