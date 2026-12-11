"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import { FiSearch, FiX } from "react-icons/fi";

import {
  Modal,
  ModalBody,
  ModalContent,
  ModalClose,
  ModalHeader,
  ModalTitle,
} from "@zentauri-ui/zentauri-components/ui/modal";
import {
  SearchBar,
  SearchSuggestionList,
  filterSearchSuggestions,
  searchSuggestionOptionDomId,
} from "@zentauri-ui/zentauri-components/ui/search";

import { getSiteSearchEntries } from "@/lib/site-search-entries";

const SITE_SEARCH_ENTRIES = getSiteSearchEntries();

function sortSuggestionItems<T extends { group?: string; label: string }>(
  items: readonly T[],
): T[] {
  return [...items].sort((a, b) => {
    const ga = a.group ?? "";
    const gb = b.group ?? "";
    if (ga !== gb) {
      return ga.localeCompare(gb);
    }
    return a.label.localeCompare(b.label);
  });
}

export type SiteSearchModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function SiteSearchModal({ open, onOpenChange }: SiteSearchModalProps) {
  const router = useRouter();
  const listboxId = useId();
  const [query, setQuery] = useState("");
  const [userActiveId, setUserActiveId] = useState<string | undefined>();
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const frame = requestAnimationFrame(() => {
      setQuery("");
      setUserActiveId(undefined);
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const filtered = useMemo(
    () =>
      filterSearchSuggestions({
        query,
        items: SITE_SEARCH_ENTRIES,
        options: { maxResults: 20 },
      }),
    [query],
  );

  const suggestionItems = useMemo(
    () =>
      sortSuggestionItems(
        filtered.map((entry) => ({
          id: entry.id,
          label: entry.label,
          description: entry.href,
          group: entry.group,
        })),
      ),
    [filtered],
  );

  const highlightedId = useMemo(() => {
    if (suggestionItems.length === 0) {
      return undefined;
    }
    if (
      userActiveId &&
      suggestionItems.some((item) => item.id === userActiveId)
    ) {
      return userActiveId;
    }
    return suggestionItems[0].id;
  }, [suggestionItems, userActiveId]);

  const activeDescendantId = useMemo(() => {
    if (!highlightedId) {
      return undefined;
    }
    return searchSuggestionOptionDomId(listboxId, highlightedId);
  }, [highlightedId, listboxId]);

  useEffect(() => {
    if (!open || !activeDescendantId) {
      return;
    }
    const node = document.getElementById(activeDescendantId);
    node?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [activeDescendantId, open]);

  const entryById = useMemo(() => {
    const map = new Map(SITE_SEARCH_ENTRIES.map((e) => [e.id, e]));
    return map;
  }, []);

  const navigateTo = useCallback(
    (id: string) => {
      const entry = entryById.get(id);
      if (!entry) {
        return;
      }
      if (entry.external) {
        window.open(entry.href, "_blank", "noopener,noreferrer");
      } else {
        router.push(entry.href);
      }
      onOpenChange(false);
      setQuery("");
      setUserActiveId(undefined);
    },
    [entryById, onOpenChange, router],
  );

  const handleSearchKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.nativeEvent.isComposing || suggestionItems.length === 0) {
        return;
      }
      const currentId = highlightedId ?? suggestionItems[0].id;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        const idx = suggestionItems.findIndex((item) => item.id === currentId);
        const nextIndex = Math.min(
          suggestionItems.length - 1,
          Math.max(0, idx + 1),
        );
        setUserActiveId(suggestionItems[nextIndex].id);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        const idx = suggestionItems.findIndex((item) => item.id === currentId);
        const nextIndex = Math.max(0, idx - 1);
        setUserActiveId(suggestionItems[nextIndex].id);
        return;
      }
      if (event.key === "Enter") {
        const pick = highlightedId ?? suggestionItems[0]?.id;
        if (pick) {
          event.preventDefault();
          navigateTo(pick);
        }
      }
    },
    [highlightedId, navigateTo, suggestionItems],
  );

  const hasSuggestions = suggestionItems.length > 0;

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent
        size="lg"
        position="top"
        className="top-4 flex max-h-[calc(100dvh-2rem)] max-w-xl flex-col overflow-hidden rounded-2xl border-slate-900/15 bg-white p-0 text-slate-900 shadow-2xl shadow-black/50 outline-none sm:top-[14vh] sm:max-h-[72dvh] dark:border-white/15 dark:bg-site-dark dark:text-site-dark-ink"
      >
        <ModalHeader className="sr-only">
          <ModalTitle>Search documentation</ModalTitle>
        </ModalHeader>
        <ModalBody className="flex min-h-0 flex-col text-inherit">
          <div className="relative shrink-0 border-b border-slate-900/10 p-3 pe-14 dark:border-white/10">
            <SearchBar
              ref={inputRef}
              ring={false}
              inputClassName="h-12 border-transparent bg-transparent text-base text-slate-900 focus-visible:ring-1 focus-visible:ring-slate-900/25 dark:focus-visible:ring-white/25 dark:border-transparent dark:bg-transparent dark:text-site-dark-ink"
              id={`${listboxId}-input`}
              name="site-search"
              type="search"
              value={query}
              onValueChange={(value) => {
                setQuery(value);
                setUserActiveId(undefined);
              }}
              placeholder="Search pages, components, hooks…"
              leadingSlot={<FiSearch aria-hidden />}
              aria-label="Search documentation"
              comboboxListboxId={listboxId}
              comboboxActiveOptionId={activeDescendantId}
              comboboxExpanded={hasSuggestions}
              onKeyDown={handleSearchKeyDown}
            />
            <ModalClose className="right-3 top-5 size-8 rounded-lg text-slate-700 hover:bg-slate-900/5 focus-visible:ring-slate-900/30 dark:text-site-dark-ink/70 dark:hover:bg-white/10 dark:focus-visible:ring-white/30">
              <FiX className="size-4" aria-hidden />
            </ModalClose>
          </div>
          <SearchSuggestionList
            className="min-h-0 max-h-none px-2 py-2 [&_[data-slot=search-suggestion-group]]:bg-white dark:[&_[data-slot=search-suggestion-group]]:bg-site-dark"
            listboxId={listboxId}
            items={suggestionItems}
            activeId={highlightedId}
            onActiveIdChange={setUserActiveId}
            onSelect={navigateTo}
            emptyLabel={
              query.trim().length === 0
                ? "Type to find documentation pages."
                : "No matches."
            }
          />
          <div
            aria-hidden
            className="hidden shrink-0 items-center gap-5 border-t border-slate-900/10 px-4 py-3 text-xs text-slate-600 dark:border-white/10 dark:text-site-dark-ink/60 sm:flex"
          >
            <span>↑ ↓ Navigate</span>
            <span>↵ Open</span>
            <span className="ms-auto">Esc Close</span>
          </div>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
