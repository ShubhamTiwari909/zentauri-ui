import { describe, expect, it } from "vitest";

import { componentsData } from "@/components/introduction/data";
import { searchSiteEntries } from "./site-search";

describe("site search", () => {
  it.each([
    "find a dialog to prevent accidental deletion",
    "How can I ask before deleting an item?",
    "confirmation dialog",
    "confirmation-dialog",
  ])("finds the confirmation dialog for %s", (query) => {
    expect(searchSiteEntries(query)[0]?.href).toBe(
      "/preview/components/confirmation-dialog",
    );
  });

  it("prioritizes exact names and handles case and partial words", () => {
    expect(searchSiteEntries("MoDaL")[0]?.href).toBe(
      "/preview/components/modal",
    );
    expect(
      searchSiteEntries("accord").some(
        (entry) => entry.href === "/preview/components/accordion",
      ),
    ).toBe(true);
  });

  it("finds every catalog component by name and slug", () => {
    const missing = componentsData.flatMap(({ href, name }) =>
      [name, href.slice(href.lastIndexOf("/") + 1)]
        .filter(
          (query) =>
            !searchSiteEntries(query).some((entry) => entry.href === href),
        )
        .map((query) => ({ query, href })),
    );
    expect(missing).toEqual([]);
  });

  it("preserves literal substring searches and standalone filler words", () => {
    expect(
      searchSiteEntries("cordion").some(
        (entry) => entry.href === "/preview/components/accordion",
      ),
    ).toBe(true);
    expect(
      searchSiteEntries("use").some((entry) =>
        entry.href.startsWith("/preview/hooks/"),
      ),
    ).toBe(true);
  });

  it("does not match question filler added to another entry's keywords", () => {
    expect(
      searchSiteEntries("before").some(
        (entry) => entry.href === "/preview/components/confirmation-dialog",
      ),
    ).toBe(false);
  });

  it("does not return unrelated results for unknown or empty questions", () => {
    expect(searchSiteEntries("   ")).toEqual([]);
    expect(searchSiteEntries("quantum platypus telescope")).toEqual([]);
    expect(searchSiteEntries("find me a component")).toEqual([]);
  });
});
