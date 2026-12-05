import type { PreviewSeoDocument } from "@/lib/preview-seo";

type PreviewHeroSeoBlockProps = {
  seo: PreviewSeoDocument;
  /** When set, exposed as `id` on the primary `<h1>` for landmark labeling (e.g. `aria-labelledby`). */
  headingId?: string;
};

export function PreviewHeroSeoBlock({
  seo,
  headingId,
}: PreviewHeroSeoBlockProps) {
  return (
    <div className="min-w-0 max-w-2xl space-y-6 wrap-anywhere">
      {seo.category ? (
        <span className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium uppercase tracking-[0.24em] text-site-accent">
          {seo.category}
        </span>
      ) : null}
      <div className="space-y-4">
        <h1
          {...(headingId ? { id: headingId } : {})}
          className="text-3xl font-semibold tracking-tight text-site-dark-ink sm:text-4xl lg:text-5xl"
        >
          {seo.headings.h1}
        </h1>
        <p className="text-base leading-7 text-site-dark-muted sm:text-lg">
          {seo.intro}
        </p>
      </div>
    </div>
  );
}
