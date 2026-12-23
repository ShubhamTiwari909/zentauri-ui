import Link from "next/link";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { PreviewHeroSeoBlock } from "@/components/preview/seo/hero-seo-block";
import { PreviewSeoDoc } from "@/components/preview/seo/seo-doc";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import { useIntroduction } from "./use-introduction";
import { Section } from "@/components/common/Section";
import type { ComponentHighlight } from "./types";
import {
  sidebarComponentGroups,
  sidebarRecipeGroup,
} from "@/components/sidebar/sidebar-data";

const recipeDescriptions = {
  "Appointment Booking":
    "Find a consultation across time zones, reserve a slot and manage your bookings in a local agenda.",
  "Support Assistant":
    "Compose a support chat with streamed replies, numbered sources, plain text and per-answer feedback.",
  "Account Recovery":
    "Walk through a password reset, handle an expired link and confirm a replacement password.",
  "Onboarding Wizard":
    "Set up a profile and workspace in three steps with inline validation and a final review.",
  "Login and OTP":
    "Try passwordless sign-in with an email address and a six-digit demo code.",
  "API Explorer":
    "Inspect HTTP requests, response headers, status codes and timing using local job fixtures.",
  "Live Job Monitor":
    "Track catalog indexing with progress updates, searchable worker logs and a retry action.",
  "Analytics Dashboard":
    "Explore daily revenue, average order value and sortable orders with one shared date range.",
  "Workspace Settings":
    "Autosave a workspace name and weekly digest preference, preview viewer access and confirm a reset.",
  "Issue Triage":
    "Share a filtered workspace and edit issues from a table or board.",
  "Agent Workspace":
    "Compose an AI workspace with a conversation, tools, and source citations.",
  "File Manager":
    "Browse folders, move files and queue uploads to a chosen destination.",
  "Filter Bar": "Build shareable filters that stay in sync with the URL.",
  "Gallery Lightbox":
    "Open images in a keyboard-friendly viewer with zoom and navigation.",
  Inbox: "Group messages and let users triage their unread items.",
  "Saved Views":
    "Save filter and sort settings and switch between named views.",
};

const recipeCards: ComponentHighlight[] = sidebarRecipeGroup.items.map(
  ({ title, href }) => ({
    id: href,
    name: title,
    href,
    description: recipeDescriptions[title as keyof typeof recipeDescriptions],
  }),
);

export default function IntroductionPage({ seo }: { seo: PreviewSeoDocument }) {
  const { components } = useIntroduction();
  const catalogGroups = sidebarComponentGroups.map(({ title, items }) => {
    const hrefs = new Set(items.map(({ href }) => href));
    return {
      title,
      cards: components
        .filter(({ href }) => hrefs.has(href))
        .sort((a, b) => a.name.localeCompare(b.name, "en")),
    };
  });

  const motionLabIndex = catalogGroups.findIndex(
    ({ title }) => title === "Motion Lab",
  );
  catalogGroups.splice(motionLabIndex + 1, 0, {
    title: "Recipes",
    cards: recipeCards,
  });

  return (
    <PreviewPageShell>
      <section className="max-w-3xl">
        <PreviewHeroSeoBlock seo={seo} />
      </section>

      {catalogGroups.map(({ title, cards }) => (
        <Section key={title} variant="plain">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight text-white">
            {title} ({cards.length})
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((component) => (
              <Link
                key={component.id}
                href={component.href}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-slate-950/40 backdrop-blur-xl transition-all hover:-translate-y-1 hover:border-white/20 hover:bg-white/10"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-medium text-white transition-colors group-hover:text-cyan-300">
                      {component.name}
                    </h3>
                    {component.badge ? (
                      <span className="inline-flex items-center rounded-full bg-white/5 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-300">
                        {component.badge}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm leading-relaxed text-slate-400">
                    {component.description}
                  </p>
                </div>

                <div className="mt-8 flex items-center text-sm font-medium text-cyan-400">
                  Open preview
                  <span className="ml-2 transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </Section>
      ))}
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
