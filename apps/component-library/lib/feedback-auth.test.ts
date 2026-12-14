import type { NextAuthConfig } from "next-auth";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { initialize, readSession } = vi.hoisted(() => ({
  initialize: vi.fn(),
  readSession: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next-auth", () => ({ default: initialize }));
vi.mock("next-auth/providers/github", () => ({ default: vi.fn() }));

initialize.mockReturnValue({ auth: readSession });

const { hasFeedbackAccess } = await import("./feedback-auth");
const config = initialize.mock.calls[0][0] as NextAuthConfig;
const callbacks = config.callbacks!;
const signIn = callbacks.signIn!;

function githubSignIn(id: string) {
  return signIn({
    user: { name: "Example" },
    account: { provider: "github", providerAccountId: id, type: "oauth" },
  });
}

describe("feedback owner authentication", () => {
  beforeEach(() => {
    vi.stubEnv("AUTH_GITHUB_ID", "test-client");
    vi.stubEnv("AUTH_GITHUB_SECRET", "test-client-secret");
    vi.stubEnv("AUTH_SECRET", "test-session-secret-at-least-32-chars");
    vi.stubEnv("FEEDBACK_ADMIN_GITHUB_ID", "72227622");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    readSession.mockReset();
  });

  it("allows the configured GitHub account and rejects another account", async () => {
    expect(await githubSignIn("72227622")).toBe(true);
    expect(await githubSignIn("72227623")).toBe(false);
  });

  it("fails closed without the owner configured", async () => {
    vi.stubEnv("FEEDBACK_ADMIN_GITHUB_ID", "");
    expect(await githubSignIn("72227622")).toBe(false);
    expect(await hasFeedbackAccess()).toBe(false);
    expect(readSession).not.toHaveBeenCalled();
  });

  it("checks the current owner on every session read", async () => {
    readSession.mockResolvedValueOnce(null);
    readSession.mockResolvedValueOnce({ user: { githubId: "72227623" } });
    readSession.mockResolvedValueOnce({ user: { githubId: "72227622" } });
    expect(await hasFeedbackAccess()).toBe(false);
    expect(await hasFeedbackAccess()).toBe(false);
    expect(await hasFeedbackAccess()).toBe(true);
  });
});
