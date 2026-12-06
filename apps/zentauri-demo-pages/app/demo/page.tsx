import type { Metadata } from "next";
import Link from "next/link";
import { FiArrowUpRight } from "react-icons/fi";

import { ThemeSwitcher } from "@/components/dashboard/theme/theme-switcher";
import { demoRoutes } from "./landing-data";

export const metadata: Metadata = {
  title: "Zentauri UI demos",
  description:
    "Explore analytics, workspace settings, and a live job monitor built with Zentauri UI.",
};

export default function DemoIndexPage() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex-1 px-4 py-10 sm:px-6 sm:py-14 lg:px-8"
    >
      <section className="mx-auto max-w-7xl space-y-8">
        <header className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl space-y-4">
            <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
              Zentauri UI demos
            </h1>
            <p className="text-lg">
              Try complete workflows built with the published component library.
            </p>
          </div>
          <ThemeSwitcher />
        </header>

        <div className="grid gap-4 border-t border-site-line pt-6 md:grid-cols-2 xl:grid-cols-3">
          {demoRoutes.map((route) => (
            <article
              key={route.slug}
              className="flex min-w-0 flex-col items-start gap-4 rounded-2xl border border-site-line bg-site-panel p-6 text-site-ink"
            >
              <h2 className="text-2xl font-semibold">{route.label}</h2>
              <p className="max-w-prose text-site-muted">{route.description}</p>
              <Link
                href={`/demo/${route.slug}`}
                className="mt-auto inline-flex min-h-11 items-center gap-2 rounded-md bg-site-accent px-4 py-2 font-semibold text-site-accent-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                Open {route.label}{" "}
                <FiArrowUpRight className="shrink-0" aria-hidden />
              </Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
