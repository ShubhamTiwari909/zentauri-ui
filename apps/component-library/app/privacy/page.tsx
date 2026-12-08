import type { Metadata } from "next";
import Link from "next/link";

import { AnalyticsPreferences } from "@/components/common/google-analytics";
import { SiteHeader } from "@/components/common/site-header";

export const metadata: Metadata = {
  title: "Privacy | Zentauri UI",
  description:
    "How Zentauri UI handles contact information and optional site analytics.",
};

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="zentauri-docs flex-1 bg-site-docs px-5 py-16 text-site-dark-ink sm:px-8">
        <article className="mx-auto max-w-2xl space-y-8 leading-7">
          <h1 className="text-4xl font-semibold text-white">Privacy notice</h1>
          <section className="space-y-2">
            <h2 className="text-xl font-semibold text-white">
              Contact submissions
            </h2>
            <p>
              The Zentauri UI team uses your name, email address, subject, and
              message to respond to your inquiry. The contact service receives
              submissions and stores them in MongoDB. New submissions are
              scheduled for deletion from the contact database 180 days after
              submission.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-xl font-semibold text-white">
              Browser storage
            </h2>
            <p>
              The site stores a confirmation timestamp in your browser after you
              send a message. The confirmation expires after 24 hours and helps
              prevent duplicate submissions. The timestamp contains no form
              fields. Your browser may also remember site preferences such as
              your theme.
            </p>
          </section>
          <section id="analytics" className="space-y-3">
            <h2 className="text-xl font-semibold text-white">
              Optional analytics
            </h2>
            <p>
              If you allow analytics, Google Analytics uses cookies to measure
              which pages people visit. This browser remembers your choice,
              and you can change it here at any time.
            </p>
            <AnalyticsPreferences />
          </section>
          <section className="space-y-2">
            <h2 className="text-xl font-semibold text-white">
              Access or delete your data
            </h2>
            <p>
              Use the{" "}
              <Link
                href="/contact-us"
                className="text-cyan-200 underline underline-offset-4 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                contact form
              </Link>{" "}
              with the email address you used before. Put “Privacy request” in
              the subject and tell us whether you want a copy or deletion of a
              previous submission. We’ll verify your control of that email
              address before we release or delete a record.
            </p>
          </section>
        </article>
      </main>
    </>
  );
}
