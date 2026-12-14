import "server-only";

import { z } from "zod";
import { hasFeedbackAccess } from "./feedback-auth";

const id = z.string().regex(/^[a-f0-9]{24}$/);
const feedbackPageSchema = z.object({
  submissions: z.array(
    z.object({
      id,
      name: z.string(),
      email: z.string(),
      subject: z.string(),
      message: z.string(),
      created_at: z.iso.datetime({ offset: true }),
    }),
  ),
  next_cursor: id.nullable(),
});

type FeedbackPage = z.infer<typeof feedbackPageSchema>;

export async function readFeedback(
  motionStudio: boolean,
  before?: string,
): Promise<FeedbackPage | null> {
  if (!(await hasFeedbackAccess())) return null;

  const backend = process.env.ZENTAURI_BACKEND_URL;
  const token = process.env.FEEDBACK_READER_TOKEN;
  if (!backend || !token || token.length < 32) {
    console.error("Feedback reader is not configured");
    throw new Error("Feedback reader is not configured");
  }

  const url = new URL(`${backend.replace(/\/$/, "")}/api/v1/admin/feedback`);
  url.searchParams.set("motion_studio", String(motionStudio));
  if (before) url.searchParams.set("before", id.parse(before));

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    console.error("Feedback API rejected the request", {
      status: response.status,
    });
    throw new Error("Feedback is temporarily unavailable");
  }

  const page = feedbackPageSchema.safeParse(await response.json());
  if (!page.success) {
    console.error("Feedback API returned an invalid page");
    throw new Error("Feedback is temporarily unavailable");
  }
  return page.data;
}
