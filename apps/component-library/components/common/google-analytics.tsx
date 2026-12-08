"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";

const MEASUREMENT_ID = "G-ETR31C9BK9";

declare global {
  interface Window {
    gtag?: (
      command: "event",
      name: "page_view",
      parameters: { page_location: string; page_referrer: string },
    ) => void;
  }
}

export function GoogleAnalytics() {
  const pathname = usePathname();
  const [isReady, setIsReady] = useState(false);
  const previousPage = useRef<string>(null);

  useEffect(() => {
    if (!isReady || !window.gtag) return;

    const pageLocation = window.location.origin + pathname;
    if (pageLocation === previousPage.current) return;

    window.gtag("event", "page_view", {
      page_location: pageLocation,
      page_referrer: previousPage.current ?? document.referrer,
    });
    previousPage.current = pageLocation;
  }, [isReady, pathname]);

  return (
    <>
      <Script id="google-analytics-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag() { window.dataLayer.push(arguments); }
          gtag('js', new Date());
          gtag('config', '${MEASUREMENT_ID}', { send_page_view: false });
        `}
      </Script>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`}
        strategy="afterInteractive"
        onReady={() => setIsReady(true)}
      />
    </>
  );
}
