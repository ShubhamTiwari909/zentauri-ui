import type { Metadata } from "next";
import Link from "next/link";

import { AnalyticsPreferences } from "@/components/common/google-analytics";
import { SiteHeader } from "@/components/common/site-header";

export const metadata: Metadata = {
  title: "Privacy | Zentauri UI",
  description:
    "How Zentauri UI handles personal data, cookies, and optional site analytics.",
};

const privacyLinkClass =
  "text-cyan-200 underline underline-offset-4 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="zentauri-docs flex-1 bg-site-docs px-5 py-16 text-site-dark-ink sm:px-8">
        <article className="mx-auto max-w-2xl space-y-8 leading-7">
          <h1 className="text-4xl font-semibold text-white">Privacy notice</h1>
          <p>
            Shubham Tiwari operates the Zentauri UI documentation site and is
            responsible for how it uses personal data. For privacy questions,
            requests, or grievances, email{" "}
            <a href="mailto:shubhmtiwri00@gmail.com" className={privacyLinkClass}>
              shubhmtiwri00@gmail.com
            </a>
            .
          </p>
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
            <p>
              The form is optional. Where the GDPR applies, our legitimate
              interest is responding to inquiries and following up on them.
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
          <section id="analytics" className="scroll-mt-28 space-y-3">
            <h2 className="text-xl font-semibold text-white">
              Cookie settings and analytics
            </h2>
            <p>
              Google Analytics 4 runs only if you choose to allow analytics. You
              can decline or turn it off below and continue using the site.
              Turning it off stops future analytics collection in this browser
              and removes this site’s analytics cookies. You can return here
              through Cookie settings in the footer.
            </p>
            <AnalyticsPreferences />
            <h3 className="text-base font-semibold text-white">
              What Google Analytics receives
            </h3>
            <p>
              We use Google Analytics to understand which documentation pages
              people visit and how they find them. If you opt in, your browser
              sends Google information such as page URLs, referring pages,
              visit times, browser and device information, and a cookie
              identifier. Google uses the connection’s IP address to derive
              approximate location. Contact form submissions go to our contact
              service. Our site tag disables advertising personalization and
              Google signals. Read more about{" "}
              <a
                href="https://policies.google.com/technologies/partner-sites"
                className={privacyLinkClass}
              >
                how Google uses information from sites that use its services
              </a>
              .
            </p>
            <h3 className="text-base font-semibold text-white">
              Browser storage and retention
            </h3>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <code>_ga</code> distinguishes browsers.{" "}
                <code>_ga_ETR31C9BK9</code> stores analytics session state.
                Google’s default lifetime for both cookies is two years and
                can renew with activity. Browsers may enforce shorter limits.
              </li>
              <li>
                The site stores your analytics choice in this browser’s local
                storage. The preference stays until you change it or clear
                site data.
              </li>
              <li>
                Google Analytics retains event-level data for 2 months and
                user-level data for 14 months. New activity restarts the user
                data retention period. Standard aggregated reports can remain
                available for longer.
              </li>
            </ul>
          </section>
          <section className="space-y-2">
            <h2 className="text-xl font-semibold text-white">
              Service providers and international processing
            </h2>
            <p>
              Vercel hosts the documentation site and contact service. Its
              infrastructure may process request information, such as IP
              addresses and requested URLs, to deliver and protect the site.
              Where the GDPR applies, keeping the site available and secure is
              our legitimate interest in this processing. The contact service
              uses MongoDB for submissions, and Gmail handles messages you send
              to the privacy email address. Google receives analytics data when
              you opt in.
            </p>
            <p>
              Providers may process data in countries outside where you live.
              Google describes its safeguards for{" "}
              <a
                href="https://business.safety.google/adsdatatransfers/"
                className={privacyLinkClass}
              >
                international analytics data transfers
              </a>
              . You can contact us for information about transfers and the
              safeguards that apply.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-xl font-semibold text-white">
              Your privacy rights
            </h2>
            <p>
              Email the privacy contact above or use the{" "}
              <Link href="/contact-us" className={privacyLinkClass}>
                contact form
              </Link>{" "}
              with “Privacy request” in the subject. For a request about a
              previous submission, use the same email address so we can verify
              the request. You can also raise a grievance or ask for help
              accessing this notice in another language.
            </p>
            <p>
              Depending on the law that applies, you can request access to,
              correction of, or deletion of your personal data. The GDPR also
              provides rights to restrict processing, object, request data
              portability, and lodge a complaint with your{" "}
              <a
                href="https://www.edpb.europa.eu/about-edpb/our-members_en"
                className={privacyLinkClass}
              >
                data protection authority
              </a>
              . You can withdraw analytics consent at any time. Withdrawal
              applies to future processing.
            </p>
            <p>
              Where India’s Digital Personal Data Protection Act applies, you
              can also request a summary of how your data is processed, raise a
              grievance, or nominate someone to exercise your rights in the
              event of death or incapacity. Contact us first to raise an Indian
              privacy grievance. If it remains unresolved, you may complain to
              the Data Protection Board of India when that route is available.
            </p>
          </section>
        </article>
      </main>
    </>
  );
}
