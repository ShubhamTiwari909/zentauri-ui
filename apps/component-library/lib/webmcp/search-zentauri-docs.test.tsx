import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SiteSearchProvider } from "@/components/common/site-search/site-search-provider";
import { SiteSearchModal } from "@/components/common/site-search/site-search-modal";
import { searchSiteEntries } from "@/lib/site-search";
import {
  registerSearchZentauriDocs,
  searchZentauriDocsTool,
} from "./search-zentauri-docs";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => {
  Reflect.deleteProperty(document, "modelContext");
  Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
});

describe("search_zentauri_docs", () => {
  it("returns the same ordered results as site search and respects the limit", async () => {
    const expected = searchSiteEntries("button").slice(0, 2);
    const result = await searchZentauriDocsTool.execute({
      query: "button",
      limit: 2,
    });
    expect(expected.length).toBeGreaterThan(0);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("Search failed");
    expect(result.data?.results.map((entry) => entry.id)).toEqual(
      expected.map((entry) => entry.id),
    );
    expect(result.data?.count).toBe(expected.length);
    expect(result.data?.results[0]).toHaveProperty("href");
  });

  it("returns empty results and validates untrusted input", async () => {
    expect(
      await searchZentauriDocsTool.execute({ query: "no-such-component-xyz" }),
    ).toEqual({
      ok: true,
      data: { results: [], count: 0 },
    });
    for (const args of [
      { query: " " },
      { query: "x", limit: 0 },
      { query: "x", limit: 21 },
      { query: "x", extra: true },
      null,
    ]) {
      expect(await searchZentauriDocsTool.execute(args)).toMatchObject({
        ok: false,
        error: { code: "INVALID_INPUT" },
      });
    }
  });

  it("answers a natural-language component search through WebMCP", async () => {
    const result = await searchZentauriDocsTool.execute({
      query: "find a dialog to prevent accidental deletion",
      limit: 3,
    });
    expect(result.data?.results[0]?.href).toBe(
      "/preview/components/confirmation-dialog",
    );
  });

  it("shows the highest-ranked result and its category in the search modal", async () => {
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn(),
    });
    render(<SiteSearchModal open onOpenChange={vi.fn()} />);
    const search = screen.getByRole("combobox", {
      name: "Search documentation",
    });
    await waitFor(() => expect(search).toHaveFocus());
    fireEvent.change(search, {
      target: { value: "find a dialog to prevent accidental deletion" },
    });
    const options = screen.getAllByRole("option");
    expect(options[0]).toHaveTextContent("Confirmation Dialog");
    expect(options[0]).toHaveTextContent(
      "Components · /preview/components/confirmation-dialog",
    );
  });

  it("leaves the site usable without WebMCP or when registration fails", async () => {
    expect(() => registerSearchZentauriDocs()()).not.toThrow();
    Object.defineProperty(document, "modelContext", {
      configurable: true,
      value: {
        registerTool: () => {
          throw new Error("unavailable");
        },
      },
    });
    expect(() => registerSearchZentauriDocs()()).not.toThrow();
    Object.defineProperty(document, "modelContext", {
      configurable: true,
      value: { registerTool: () => Promise.reject(new Error("unavailable")) },
    });
    const { unmount } = render(
      <SiteSearchProvider>
        <span>Docs available</span>
      </SiteSearchProvider>,
    );
    expect(screen.getByText("Docs available")).toBeInTheDocument();
    unmount();
    await Promise.resolve();
  });

  it("registers on mount and aborts registrations on cleanup, including Strict Mode", () => {
    const signals: AbortSignal[] = [];
    const registerTool = vi.fn((_tool, options: { signal: AbortSignal }) => {
      signals.push(options.signal);
      return Promise.resolve();
    });
    Object.defineProperty(document, "modelContext", {
      configurable: true,
      value: { registerTool },
    });
    const { unmount } = render(
      <StrictMode>
        <SiteSearchProvider>Docs</SiteSearchProvider>
      </StrictMode>,
    );
    expect(registerTool).toHaveBeenCalledWith(searchZentauriDocsTool, {
      signal: expect.any(AbortSignal),
    });
    expect(signals).toHaveLength(2);
    expect(signals[0].aborted).toBe(true);
    expect(signals[1].aborted).toBe(false);
    unmount();
    expect(signals[1].aborted).toBe(true);
  });
});
