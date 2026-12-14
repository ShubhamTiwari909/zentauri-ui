"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useSyncExternalStore } from "react";

const MEASUREMENT_ID = "G-ETR31C9BK9";
const DISABLE_ANALYTICS = `ga-disable-${MEASUREMENT_ID}` as const;
const CONSENT_KEY = "zentauri-analytics-consent";
const CONSENT_CHANGED = "zentauri-analytics-consent-changed";
const CHOICE_BUTTON_CLASS =
  "min-h-11 cursor-pointer rounded-lg border border-site-dark-line px-3 py-2 text-sm font-medium text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-accent";

type Consent = "allowed" | "declined";
let sessionConsent: Consent | null = null;

declare global {
  interface Window {
    [DISABLE_ANALYTICS]?: boolean;
  }
}

function getConsent(): Consent | null {
  if (sessionConsent) return sessionConsent;
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === "allowed" || value === "declined" ? value : null;
  } catch {
    return sessionConsent;
  }
}

function clearAnalyticsCookies() {
  for (const name of ["_ga", `_ga_${MEASUREMENT_ID.slice(2)}`]) {
    const expiredCookie = `${name}=; Max-Age=0; Path=/`;
    document.cookie = expiredCookie;
    document.cookie = `${expiredCookie}; Domain=${window.location.hostname}`;
  }
}

function subscribeToConsent(onChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key !== null && event.key !== CONSENT_KEY) return;
    window[DISABLE_ANALYTICS] = getConsent() !== "allowed";
    onChange();
  }

  window.addEventListener(CONSENT_CHANGED, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CONSENT_CHANGED, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function useConsent() {
  return useSyncExternalStore<Consent | null | undefined>(
    subscribeToConsent,
    getConsent,
    () => undefined,
  );
}

function setConsent(consent: Consent) {
  const isAllowed = consent === "allowed";
  window[DISABLE_ANALYTICS] = !isAllowed;
  if (!isAllowed) {
    clearAnalyticsCookies();
  }
  try {
    window.localStorage.setItem(CONSENT_KEY, consent);
    sessionConsent = null;
  } catch {
    sessionConsent = consent;
  }
  window.dispatchEvent(new Event(CONSENT_CHANGED));
}

function AnalyticsChoiceButtons({ consent }: { consent: Consent | null }) {
  return (
    <div className="flex flex-wrap gap-2">
      {consent !== "allowed" && (
        <button
          type="button"
          className={CHOICE_BUTTON_CLASS}
          onClick={() => setConsent("allowed")}
        >
          Allow analytics
        </button>
      )}
      {consent !== "declined" && (
        <button
          type="button"
          className={CHOICE_BUTTON_CLASS}
          onClick={() => setConsent("declined")}
        >
          {consent === "allowed" ? "Turn off analytics" : "Decline analytics"}
        </button>
      )}
    </div>
  );
}

export function AnalyticsPreferences() {
  const consent = useConsent();
  if (consent === undefined) return null;

  return (
    <div className="space-y-2">
      <p role="status" className="text-sm">
        {consent === "allowed" ? "Analytics is on." : "Analytics is off."}
      </p>
      <AnalyticsChoiceButtons consent={consent} />
    </div>
  );
}

export function GoogleAnalytics() {
  const consent = useConsent();
  const pathname = usePathname();
  const isFeedbackInbox = pathname === "/admin/feedback";

  useEffect(() => {
    window[DISABLE_ANALYTICS] = isFeedbackInbox || consent !== "allowed";
    if (consent === null || consent === "declined") clearAnalyticsCookies();
  }, [consent, isFeedbackInbox]);

  if (isFeedbackInbox) return null;
  if (consent === "allowed") return <AnalyticsTracker />;
  if (consent !== null || pathname === "/privacy") return null;

  return (
    <aside
      aria-labelledby="analytics-choice-title"
      className="fixed right-4 bottom-4 left-4 z-90 max-w-sm space-y-3 rounded-xl border border-site-dark-line bg-site-docs p-4 text-site-dark-ink sm:left-auto"
    >
      <h2 id="analytics-choice-title" className="font-semibold text-white">
        Optional analytics
      </h2>
      <p className="text-sm leading-relaxed">
        If you allow analytics, Google Analytics uses cookies to measure visits.{" "}
        <Link
          href="/privacy#analytics"
          className="text-site-accent underline underline-offset-4"
        >
          Privacy notice
        </Link>
      </p>
      <AnalyticsChoiceButtons consent={null} />
    </aside>
  );
}

function AnalyticsTracker() {
  return (
    <>
      <Script id="google-analytics-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag() { window.dataLayer.push(arguments); }
          gtag('js', new Date());
          gtag('config', '${MEASUREMENT_ID}', {
            cookie_domain: 'none',
            allow_google_signals: false,
            allow_ad_personalization_signals: false
          });
        `}
      </Script>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`}
        strategy="afterInteractive"
      />
    </>
  );
}
