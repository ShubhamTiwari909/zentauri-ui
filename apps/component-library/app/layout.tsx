import { SitePaletteProvider } from "@zentauri-ui/shared/site-palette";
import { SitePaletteInit } from "@zentauri-ui/shared/site-palette/init";
import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { previewSeoMetadataBase } from "@/lib/preview-seo";
import { LibraryJsonLd } from "@/components/seo/library-json-ld";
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
          </SiteSearchProvider>
        </SitePaletteProvider>
      </PageWrapper>
      <Script id="google-tag-manager-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
        `}
      </Script>
      <Script
        src="https://www.googletagmanager.com/gtm.js?id=GTM-WXRDTW7K"
        strategy="afterInteractive"
      />
    </html>
  );
}
