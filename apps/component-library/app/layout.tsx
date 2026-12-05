import type { Metadata } from "next";
import "./globals.css";
import PageWrapper from "@/components/common/PageWrapper";
import { SiteFooter } from "@/components/common/site-footer";
import { SiteSearchProvider } from "@/components/common/site-search/site-search-provider";
import { previewSeoMetadataBase } from "@/lib/preview-seo";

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
    <html lang="en" className="h-full antialiased">
      <PageWrapper>
        <SiteSearchProvider>
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
          <SiteFooter />
        </SiteSearchProvider>
      </PageWrapper>
    </html>
  );
}
