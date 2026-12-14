import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import { SiteHeader } from "@/components/common/site-header";
import {
  feedbackAuthIsConfigured,
  hasFeedbackAccess,
  signIn,
  signOut,
} from "@/lib/feedback-auth";
import { readFeedback } from "@/lib/feedback-reader";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Feedback inbox | Zentauri UI",
  robots: { index: false, follow: false },
};

const inboxPath = "/admin/feedback";
const linkStyle =
  "rounded-lg border border-site-dark-line px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-site-accent";
const dateLabel = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

type FeedbackQuery = {
  topic?: string;
  before?: string;
  error?: string;
};

function inboxLink(motionStudio: boolean, before?: string) {
  const query = new URLSearchParams();
  if (motionStudio) query.set("topic", "motion-studio");
  if (before) query.set("before", before);
  return query.size ? `${inboxPath}?${query}` : inboxPath;
}

async function startSignIn() {
  "use server";
  if (!feedbackAuthIsConfigured()) notFound();
  await signIn("github", { redirectTo: inboxPath });
}

async function endSession() {
  "use server";
  if (!feedbackAuthIsConfigured()) notFound();
  await signOut({ redirectTo: inboxPath });
}

export default async function FeedbackInbox({
  searchParams,
}: {
  searchParams: Promise<FeedbackQuery>;
}) {
  if (!feedbackAuthIsConfigured()) notFound();

  const { topic, before, error } = await searchParams;
  const motionStudio = topic === "motion-studio";
  const cursor =
    typeof before === "string" && /^[a-f0-9]{24}$/.test(before)
      ? before
      : undefined;
  const canRead = await hasFeedbackAccess();
  const page = canRead
    ? await readFeedback(motionStudio, cursor).catch(() => null)
    : null;

  return (
    <div className="min-h-dvh bg-site-docs text-site-dark-ink">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl px-5 py-12 sm:px-8">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Feedback inbox
            </h1>
            <p className="mt-2 text-sm leading-6 text-site-dark-muted">
              Contact form submissions from Zentauri and Motion Studio.
            </p>
          </div>
          {canRead && (
            <form action={endSession}>
              <Button type="submit" appearance="outline">
                Sign out
              </Button>
            </form>
          )}
        </header>

        {canRead ? (
          <>
            <nav
              aria-label="Filter feedback"
              className="mb-6 flex flex-wrap gap-2"
            >
              {[
                { motionStudio: false, label: "All feedback" },
                { motionStudio: true, label: "Motion Studio" },
              ].map((filter) => (
                <Link
                  key={filter.label}
                  href={inboxLink(filter.motionStudio)}
                  prefetch={false}
                  aria-current={
                    filter.motionStudio === motionStudio ? "page" : undefined
                  }
                  className={`${linkStyle} hover:border-site-accent aria-[current=page]:bg-site-accent/10 aria-[current=page]:text-site-accent`}
                >
                  {filter.label}
                </Link>
              ))}
            </nav>
            {page === null ? (
              <p
                role="alert"
                className="rounded-xl border border-site-dark-line px-5 py-6"
              >
                Feedback is temporarily unavailable. Refresh the page to try
                again.
              </p>
            ) : page.submissions.length > 0 ? (
              <ol
                aria-label="Feedback submissions"
                className="divide-y divide-site-dark-line border-y border-site-dark-line"
              >
                {page.submissions.map((item) => (
                  <li key={item.id}>
                    <details className="group">
                      <summary className="cursor-pointer break-words px-2 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-accent">
                        <span className="ml-2 font-medium">{item.subject}</span>
                        <span className="mt-1 block pl-6 text-sm text-site-dark-muted">
                          {item.name} ·{" "}
                          <time dateTime={item.created_at}>
                            {dateLabel.format(new Date(item.created_at))} UTC
                          </time>
                        </span>
                      </summary>
                      <div className="space-y-3 break-words px-8 pb-5 text-sm leading-6">
                        <p className="text-site-dark-muted">{item.email}</p>
                        <p className="whitespace-pre-wrap">{item.message}</p>
                      </div>
                    </details>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="rounded-xl border border-site-dark-line px-5 py-6 text-site-dark-muted">
                {motionStudio
                  ? "No Motion Studio feedback on this page."
                  : "No feedback on this page."}
              </p>
            )}
            {(cursor || page?.next_cursor) && (
              <nav
                aria-label="Feedback pages"
                className="mt-6 flex flex-wrap gap-2"
              >
                {cursor && (
                  <Link
                    className={linkStyle}
                    href={inboxLink(motionStudio)}
                    prefetch={false}
                  >
                    Newest feedback
                  </Link>
                )}
                {page?.next_cursor && (
                  <Link
                    className={linkStyle}
                    href={inboxLink(motionStudio, page.next_cursor)}
                    prefetch={false}
                  >
                    Older feedback
                  </Link>
                )}
              </nav>
            )}
          </>
        ) : (
          <section
            aria-label="Owner sign-in"
            className="space-y-4 rounded-xl border border-site-dark-line bg-site-dark px-5 py-6 sm:px-6"
          >
            <p className="text-sm text-site-dark-muted">
              Sign in with the GitHub account that owns this inbox.
            </p>
            {error && (
              <p role="alert" className="text-sm text-rose-200">
                {error === "AccessDenied"
                  ? "This GitHub account does not have access."
                  : "Sign-in could not be completed. Try again."}
              </p>
            )}
            <form action={startSignIn}>
              <Button appearance="gradient-teal" type="submit">
                Sign in with GitHub
              </Button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
