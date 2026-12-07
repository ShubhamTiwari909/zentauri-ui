import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SiteHeader } from "@/components/common/site-header";
import { getLibraryGuide, libraryGuides } from "@/lib/library-guides";

type GuidePageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(libraryGuides).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: GuidePageProps): Promise<Metadata> {
  const { slug } = await params;
  const guide = getLibraryGuide(slug);
  if (!guide) notFound();

  return {
    title: `${guide.title} · Zentauri UI`,
    description: guide.description,
    alternates: { canonical: `/guides/${slug}` },
    openGraph: {
      title: guide.title,
      description: guide.description,
      url: `/guides/${slug}`,
      type: "article",
    },
  };
}

export default async function GuidePage({ params }: GuidePageProps) {
  const guide = getLibraryGuide((await params).slug);
  if (!guide) notFound();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-6 py-16 text-site-ink">
        <article className="space-y-10">
          <header className="max-w-3xl space-y-4">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
              {guide.title}
            </h1>
            <p className="text-lg leading-8 text-site-muted">
              {guide.description}
            </p>
            <p className="text-sm text-site-muted">
              Published by the Zentauri UI team.
            </p>
          </header>
          <div className="overflow-x-auto rounded-lg border border-site-line">
            <table className="w-full min-w-xl border-collapse text-left text-sm">
              <caption className="sr-only">{guide.title}</caption>
              <thead className="bg-site-ink/5">
                <tr>
                  {guide.columns.map((column) => (
                    <th key={column} scope="col" className="px-4 py-3">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-site-line">
                {guide.rows.map(([label, ...cells]) => (
                  <tr key={label}>
                    <th
                      scope="row"
                      className="px-4 py-3 align-top font-semibold"
                    >
                      {label}
                    </th>
                    {cells.map((cell) => (
                      <td key={cell} className="px-4 py-3 align-top leading-6">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <section className="max-w-3xl space-y-4">
            <h2 className="text-2xl font-semibold">
              Which workflow suits your project?
            </h2>
            {guide.takeaways.map((takeaway) => (
              <p key={takeaway} className="leading-7">
                {takeaway}
              </p>
            ))}
          </section>
          <section className="space-y-3">
            <h2 className="text-2xl font-semibold">Documentation</h2>
            <ul className="list-disc space-y-2 pl-5">
              {guide.sources.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="underline underline-offset-4">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </article>
      </main>
    </>
  );
}
