import Link from "next/link";
import { FiExternalLink } from "react-icons/fi";

import { HOOK_PREVIEW_REGISTRY } from "@/lib/constants";

import { SectionShell } from "./section-shell";
import content from "../home-content.module.css";

const HOME_HOOK_SLUGS = [
  "use-local-storage",
  "use-debounced-value",
  "use-click-outside",
  "use-media-query",
] as const;

export function HomeHooksShowcase() {
  const hooks = HOME_HOOK_SLUGS.map((slug) =>
    HOOK_PREVIEW_REGISTRY.find((h) => h.slug === slug),
  ).filter((h): h is (typeof HOOK_PREVIEW_REGISTRY)[number] => h !== undefined);

  return (
    <SectionShell
      title="Utilities that match the kit"
      lead="Typed helpers for storage, timing, gestures, and layout—each with an interactive preview route."
    >
      <div className={content.hookList}>
        {hooks.map((hook) => (
          <article key={hook.slug} className="space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="font-mono text-sm font-semibold">{hook.name}</h3>
              <Link
                href={`/preview/hooks/${hook.slug}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-[color:var(--accent-text)] underline-offset-4 hover:underline"
              >
                Preview
                <FiExternalLink className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
            <p className="text-sm leading-6 text-[color:var(--muted)]">
              {hook.description}
            </p>
            <p className="text-xs leading-5 text-[color:var(--muted)]">
              <span className="font-medium text-[color:var(--muted)]">
                Use case:{" "}
              </span>
              {hook.intro}
            </p>
          </article>
        ))}
      </div>
      <p className="mt-5 text-sm">
        <Link
          href="/preview/hooks"
          className="font-medium text-[color:var(--accent-text)] underline-offset-4 hover:underline"
        >
          Browse all hooks
        </Link>
      </p>
    </SectionShell>
  );
}
