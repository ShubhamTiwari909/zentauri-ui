import type { MetadataRoute } from "next";
import recipes from "@zentauri-ui/zentauri-components/recipes.json";

import { ANIMATION_PREVIEW_SLUGS } from "@/lib/animations-preview-registry";
import { CHART_PREVIEW_SLUGS } from "@/lib/charts-preview-registry";
import { HOOK_PREVIEW_SLUGS } from "@/lib/hook-preview-registry";
import { libraryGuideLinks } from "@/lib/library-guides";
import { previewSeoMetadataBase } from "@/lib/preview-seo";
import { getPreviewSeoPaths } from "@/lib/preview-seo-registry";
import { TYPOGRAPHY_SECTION_SLUGS } from "@/lib/typography-preview-registry";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/contact-us",
    "/visualguard",
    "/preview/charts/activity-heatmap",
    ...getPreviewSeoPaths(),
    ...libraryGuideLinks.map(({ href }) => href),
    ...ANIMATION_PREVIEW_SLUGS.map((slug) => `/preview/animations/${slug}`),
    ...CHART_PREVIEW_SLUGS.map((slug) => `/preview/charts/${slug}`),
    ...HOOK_PREVIEW_SLUGS.map((slug) => `/preview/hooks/${slug}`),
    ...TYPOGRAPHY_SECTION_SLUGS.map((slug) => `/preview/typography/${slug}`),
    ...Object.values(recipes).map(({ docsPath }) => docsPath),
  ];

  return paths.map((path) => ({
    url: new URL(path, previewSeoMetadataBase).href,
  }));
}
