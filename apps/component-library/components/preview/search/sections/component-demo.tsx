"use client";

import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";
import { Section, SectionCard } from "@/components/common/Section";
import {
  useCallback,
  useId,
  useMemo,
  useState,
  type KeyboardEvent,
} from "react";
import { FiSearch } from "react-icons/fi";

import {
  SearchBar,
  SearchSuggestionList,
  filterSearchSuggestions,
  searchSuggestionOptionDomId,
} from "@zentauri-ui/zentauri-components/ui/search";

const demoItems = [
  {
    id: "/preview/installation",
    label: "Installation",
    href: "/preview/installation",
    group: "Docs",
    keywords: ["npm", "setup"] as const,
  },
  {
    id: "/preview/components/inputs",
    label: "Inputs",
    href: "/preview/components/inputs",
    group: "Components",
    keywords: ["form", "text field"] as const,
  },
  {
    id: "/preview/hooks",
    label: "Hooks",
    href: "/preview/hooks",
    group: "Docs",
    keywords: ["react"] as const,
  },
] as const;

const searchExample = `"use client";

import { useId, useState } from "react";
import {
  SearchBar,
  SearchSuggestionList,
  filterSearchSuggestions,
  searchSuggestionOptionDomId,
} from "@zentauri-ui/zentauri-components/ui/search";

const items = [
  { id: "/preview/installation", label: "Installation", group: "Docs", keywords: ["npm", "setup"] },
  { id: "/preview/components/inputs", label: "Inputs", group: "Components", keywords: ["form"] },
  { id: "/preview/hooks", label: "Hooks", group: "Docs", keywords: ["react"] },
];

export default function DocumentationSearch() {
  const listboxId = useId();
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string>();
  const [selected, setSelected] = useState<string>();
  const matches = filterSearchSuggestions({ query, items });
  const activeIndex = Math.max(0, matches.findIndex((item) => item.id === activeId));
  const active = matches[activeIndex]?.id;

  return (
    <div>
      <SearchBar
        value={query}
        onValueChange={(value) => { setQuery(value); setActiveId(undefined); }}
        aria-label="Search documentation"
        comboboxListboxId={listboxId}
        comboboxExpanded={matches.length > 0}
        comboboxActiveOptionId={active ? searchSuggestionOptionDomId(listboxId, active) : undefined}
        onKeyDown={(event) => {
          if (!active) return;
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const offset = event.key === "ArrowDown" ? 1 : -1;
            const nextIndex = Math.min(matches.length - 1, Math.max(0, activeIndex + offset));
            setActiveId(matches[nextIndex].id);
          }
          if (event.key === "Enter") {
            event.preventDefault();
            setSelected(active);
          }
        }}
      />
      <SearchSuggestionList
        listboxId={listboxId}
        items={matches}
        activeId={active}
        onActiveIdChange={setActiveId}
        onSelect={setSelected}
        emptyLabel={query ? "No matches." : "Type to filter the sample routes."}
      />
      {selected && <p>Last selected id: {selected}</p>}
    </div>
  );
}`;

export function SearchExamplesSection() {
  const listboxId = useId();
  const [query, setQuery] = useState("");
  const [userActiveId, setUserActiveId] = useState<string | undefined>();
  const [lastSelected, setLastSelected] = useState<string | null>(null);

  const matches = useMemo(
    () =>
      filterSearchSuggestions({
        query,
        items: demoItems,
        options: { maxResults: 10 },
      }),
    [query],
  );

  const listItems = useMemo(
    () =>
      [...matches]
        .sort((a, b) => {
          const ga = a.group ?? "";
          const gb = b.group ?? "";
          if (ga !== gb) {
            return ga.localeCompare(gb);
          }
          return a.label.localeCompare(b.label);
        })
        .map((row) => ({
          id: row.id,
          label: row.label,
          description: row.href,
          group: row.group,
        })),
    [matches],
  );

  const highlightedId = useMemo(() => {
    if (listItems.length === 0) {
      return undefined;
    }
    if (userActiveId && listItems.some((item) => item.id === userActiveId)) {
      return userActiveId;
    }
    return listItems[0].id;
  }, [listItems, userActiveId]);

  const activeDescendantId = useMemo(() => {
    if (!highlightedId) {
      return undefined;
    }
    return searchSuggestionOptionDomId(listboxId, highlightedId);
  }, [highlightedId, listboxId]);

  const selectById = useCallback((id: string) => {
    setLastSelected(id);
  }, []);

  const handleSearchKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (listItems.length === 0) {
        return;
      }
      const currentId = highlightedId ?? listItems[0].id;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        const idx = listItems.findIndex((item) => item.id === currentId);
        const nextIndex = Math.min(listItems.length - 1, Math.max(0, idx + 1));
        setUserActiveId(listItems[nextIndex].id);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        const idx = listItems.findIndex((item) => item.id === currentId);
        const nextIndex = Math.max(0, idx - 1);
        setUserActiveId(listItems[nextIndex].id);
        return;
      }
      if (event.key === "Enter") {
        const pick = highlightedId ?? listItems[0]?.id;
        if (pick) {
          event.preventDefault();
          selectById(pick);
        }
      }
    },
    [highlightedId, listItems, selectById],
  );

  const hasSuggestions = listItems.length > 0;

  return (
    <Section variant="plain" className="mt-16 space-y-8">
      <div>
        <h2 className="text-2xl font-semibold text-white">
          Inline search and list
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
          Filter the sample entries below. Use arrow keys and Enter from the
          field; selection updates local state only (no navigation on this demo
          page).
        </p>
      </div>

      <SectionCard variant="panel">
        <PreviewCodeShowcase code={searchExample}>
          <SearchBar
            value={query}
            onValueChange={setQuery}
            placeholder="Try “install”, “hooks”, or “input”…"
            leadingSlot={<FiSearch aria-hidden />}
            aria-label="Filter demo suggestions"
            className="max-w-xl"
            comboboxListboxId={listboxId}
            comboboxActiveOptionId={activeDescendantId}
            comboboxExpanded={hasSuggestions}
            onKeyDown={handleSearchKeyDown}
          />
          <div className="mt-4 border-t border-slate-900/10 dark:border-white/10 pt-4">
            <SearchSuggestionList
              listboxId={listboxId}
              items={listItems}
              activeId={highlightedId}
              onActiveIdChange={setUserActiveId}
              onSelect={(id: string) => selectById(id)}
              emptyLabel={
                query.trim().length === 0
                  ? "Type to filter the sample routes."
                  : "No sample matches for that query."
              }
            />
          </div>
          {lastSelected ? (
            <p className="mt-4 text-sm text-slate-800 dark:text-slate-400">
              Last selected id:{" "}
              <code className="rounded bg-slate-200 dark:bg-white/10 px-1.5 py-0.5 text-slate-800 dark:text-slate-200">
                {lastSelected}
              </code>
            </p>
          ) : null}
        </PreviewCodeShowcase>
      </SectionCard>

      <SectionCard variant="panel">
        <h3 className="text-lg font-medium text-slate-900 dark:text-white">
          Disabled state
        </h3>
        <p className="mt-1 text-sm text-slate-800 dark:text-slate-400">
          Same styles with interaction turned off.
        </p>
        <SearchBar
          value="Read-only preview"
          onValueChange={() => {}}
          disabled
          leadingSlot={<FiSearch aria-hidden />}
          aria-label="Disabled search demo"
          className="mt-4 max-w-xl"
        />
      </SectionCard>
    </Section>
  );
}
