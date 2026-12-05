import type { MetadataRoute } from "next";

import { previewSeoMetadataBase } from "@/lib/preview-seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: new URL("/sitemap.xml", previewSeoMetadataBase).href,
  };
}
