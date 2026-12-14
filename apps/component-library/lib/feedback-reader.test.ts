import { afterEach, expect, it, vi } from "vitest";
import { readFeedback } from "./feedback-reader";
import { hasFeedbackAccess } from "./feedback-auth";

vi.mock("server-only", () => ({}));
vi.mock("./feedback-auth", () => ({ hasFeedbackAccess: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it("never calls the submissions API without an authorized session", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  vi.mocked(hasFeedbackAccess).mockResolvedValue(false);

  expect(await readFeedback(false)).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});

it("requests only the filtered page over the authenticated server connection", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValue(Response.json({ submissions: [], next_cursor: null }));
  vi.stubGlobal("fetch", fetch);
  vi.stubEnv("ZENTAURI_BACKEND_URL", "https://feedback.example.test");
  vi.stubEnv("FEEDBACK_READER_TOKEN", "test-feedback-reader-token-at-least-32");
  vi.mocked(hasFeedbackAccess).mockResolvedValue(true);
  const cursor = "000000000000000000000001";

  await expect(readFeedback(true, cursor)).resolves.toEqual({
    submissions: [],
    next_cursor: null,
  });
  expect(fetch).toHaveBeenCalledOnce();
  const [url, options] = fetch.mock.calls[0];
  expect(url.href).toBe(
    `https://feedback.example.test/api/v1/admin/feedback?motion_studio=true&before=${cursor}`,
  );
  expect(options).toMatchObject({
    cache: "no-store",
    redirect: "error",
    headers: { Authorization: "Bearer test-feedback-reader-token-at-least-32" },
  });
});

it("never fetches when the service token is missing or too short", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  vi.stubEnv("ZENTAURI_BACKEND_URL", "https://feedback.example.test");
  vi.stubEnv("FEEDBACK_READER_TOKEN", "too-short");
  vi.mocked(hasFeedbackAccess).mockResolvedValue(true);

  await expect(readFeedback(false)).rejects.toThrow(
    "Feedback reader is not configured",
  );
  expect(fetch).not.toHaveBeenCalled();
});
