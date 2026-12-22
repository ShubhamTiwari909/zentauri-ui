import { filterSearchSuggestions } from "@zentauri-ui/zentauri-components/ui/search";
import { expect, it } from "vitest";

import { componentsData } from "@/components/introduction/data";
import { getSiteSearchEntries } from "./site-search-entries";

it("finds each catalog component by its display name and route slug", () => {
  const entries = getSiteSearchEntries();
  const missing = componentsData.flatMap(({ href, name }) => {
    const slug = href.slice(href.lastIndexOf("/") + 1);
    return [name, slug]
      .filter(
        (query) =>
          !filterSearchSuggestions({ query, items: entries }).some(
            (entry) => entry.href === href,
          ),
      )
      .map((query) => ({ query, href }));
  });

  expect(missing).toEqual([]);
  for (const [query, slug] of Object.entries({
    switch: "toggle",
    breadcrumbs: "breadcrumb",
    "data grid": "data-table",
    autocomplete: "combobox",
  })) {
    expect(
      filterSearchSuggestions({ query, items: entries }),
      query,
    ).toContainEqual(
      expect.objectContaining({ href: `/preview/components/${slug}` }),
    );
  }
});
