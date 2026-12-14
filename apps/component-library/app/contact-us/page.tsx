import type { Metadata } from "next";

import { ContactForm } from "./contact-form";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { SiteHeader } from "@/components/common/site-header";

export const metadata: Metadata = {
  title: "Contact Us | Zentauri UI",
  description: "Contact the Zentauri UI team.",
  alternates: { canonical: "/contact-us" },
};

export default function ContactUsPage() {
  return (
    <PreviewPageShell className="p-0">
      <SiteHeader />
      <main className="zentauri-docs min-h-dvh bg-site-docs text-site-dark-ink">
        <section className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-10 md:px-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-start lg:gap-16 lg:py-20">
          <div className="flex flex-col gap-4 lg:pt-5">
            <h1 className="max-w-md text-balance text-3xl font-semibold tracking-tight text-site-dark-ink sm:text-4xl lg:text-5xl">
              Contact Zentauri
            </h1>
            <p className="max-w-xl text-base leading-7 text-site-dark-muted">
              Send us a question, report an issue, or share feedback about
              Zentauri UI or Motion Studio.
            </p>
          </div>
          <ContactForm />
        </section>
      </main>
    </PreviewPageShell>
  );
}
