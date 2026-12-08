import { SitePaletteProvider } from "@zentauri-ui/shared/site-palette";
import { SitePaletteInit } from "@zentauri-ui/shared/site-palette/init";
import type { Metadata } from "next";
import "./globals.css";
import { previewSeoMetadataBase } from "@/lib/preview-seo";
import { LibraryJsonLd } from "@/components/seo/library-json-ld";
import { GoogleAnalytics } from "@/components/common/google-analytics";
import PageWrapper from "@/components/common/PageWrapper";
import { SiteFooter } from "@/components/common/site-footer";
import { SiteSearchProvider } from "@/components/common/site-search/site-search-provider";

export const metadata: Metadata = {
  metadataBase: previewSeoMetadataBase,
  title: "Zentauri UI",
  description:
    "An open-source React component library for Tailwind CSS v4, with interactive examples, hooks, and charts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <head>
        <SitePaletteInit />
        <link rel="describedby" href="/llms.txt" />
        <LibraryJsonLd />
      </head>
      <PageWrapper>
        <SitePaletteProvider>
          <SiteSearchProvider>
            <div className="flex min-h-0 flex-1 flex-col">{children}</div>
            <SiteFooter />
            <GoogleAnalytics />
          </SiteSearchProvider>
        </SitePaletteProvider>
      </PageWrapper>
    </html>
  );
}
