import { previewSeoMetadataBase } from "@/lib/preview-seo";

export function LibraryJsonLd() {
  const url = new URL("/", previewSeoMetadataBase).href;
  const sourceId = `${url}#source-code`;
  const applicationId = `${url}#software`;
  const repository = "https://github.com/ShubhamTiwari909/zentauri-ui";
  const license = `${repository}/blob/main/LICENSE`;
  const description =
    "Open-source React components, hooks, charts, and motion effects for Tailwind CSS v4.";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareSourceCode",
        "@id": sourceId,
        name: "Zentauri UI",
        description,
        url,
        codeRepository: repository,
        programmingLanguage: ["TypeScript", "JavaScript"],
        license,
        targetProduct: { "@id": applicationId },
      },
      {
        "@type": "SoftwareApplication",
        "@id": applicationId,
        name: "Zentauri UI",
        description,
        url,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Cross-platform",
        isAccessibleForFree: true,
        license,
        offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
        downloadUrl:
          "https://www.npmjs.com/package/@zentauri-ui/zentauri-components",
        softwareHelp: new URL("/preview/installation", url).href,
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
      }}
    />
  );
}
