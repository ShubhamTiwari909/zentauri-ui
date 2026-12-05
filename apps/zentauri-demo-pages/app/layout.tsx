import { SitePaletteProvider } from "@zentauri-ui/shared/site-palette";
import { SitePaletteInit } from "@zentauri-ui/shared/site-palette/init";
import type { Metadata } from "next";
import { SiteFooter } from "@/components/common/site-footer";
import { SiteHeader } from "@/components/common/site-header";
import { SiteSearchProvider } from "@/components/common/site-search/site-search-provider";
import { ThemeProvider } from "@/components/dashboard/theme/theme-context";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zentauri Demo Pages",
  description: "Landing page demos built with Zentauri UI components.",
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
      </head>
      <SitePaletteProvider>
        <ThemeProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-100 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-slate-950"
          >
            Skip to content
          </a>
          <SiteSearchProvider>
            <SiteHeader />
            {children}
            <SiteFooter />
          </SiteSearchProvider>
        </ThemeProvider>
      </SitePaletteProvider>
    </html>
  );
}
