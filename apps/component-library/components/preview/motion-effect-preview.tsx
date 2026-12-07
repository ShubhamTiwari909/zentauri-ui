import Link from "next/link";
import type { ReactNode } from "react";
import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { PreviewSeoDoc } from "@/components/preview/seo/seo-doc";
import type { PreviewSeoDocument } from "@/lib/preview-seo";

export function MotionEffectPreview({
  seo,
  example,
  instruction,
  demo,
  children,
}: {
  seo: PreviewSeoDocument;
  example: string;
  instruction: string;
  demo: ReactNode;
  children: ReactNode;
}) {
  return (
    <PreviewPageShell>
      <header className="space-y-3">
        <h1 className="text-4xl font-semibold">{seo.headings.h1}</h1>
        <p className="max-w-2xl text-slate-300">{seo.intro}</p>
      </header>
      <section aria-labelledby="example-heading" className="space-y-4">
        <h2 id="example-heading" className="text-2xl font-semibold">
          Interactive example
        </h2>
        <p className="text-sm text-slate-300">{instruction}</p>
        <div className="[--zui-button-outline-fg:#f8fafc] [--zui-button-outline-bg:#ffffff0d] [--zui-button-outline-bg-hover:#ffffff1a] [--zui-button-outline-border:#ffffff38]">
          <PreviewCodeShowcase code={example}>{demo}</PreviewCodeShowcase>
        </div>
      </section>
      {seo.tutorial?.length ? (
        <section
          aria-labelledby="tutorial-heading"
          className="max-w-2xl space-y-4"
        >
          <h2 id="tutorial-heading" className="text-2xl font-semibold">
            Use it in a React project
          </h2>
          <p>
            Start with the{" "}
            <Link href="/preview/installation" className="underline">
              Zentauri UI installation guide
            </Link>
            , then copy the example above into a client component.
          </p>
          <ol className="list-decimal space-y-2 pl-5">
            {seo.tutorial.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      ) : null}
      {children}
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
