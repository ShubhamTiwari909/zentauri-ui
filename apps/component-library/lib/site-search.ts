import { getSiteSearchEntries } from "./site-search-entries";

export const SITE_SEARCH_ENTRIES = getSiteSearchEntries();

// Keep question filler out of matching without discarding useful words such as "form".
const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "ask",
  "before",
  "can",
  "could",
  "do",
  "for",
  "from",
  "how",
  "i",
  "in",
  "is",
  "item",
  "me",
  "my",
  "of",
  "on",
  "or",
  "please",
  "the",
  "to",
  "what",
  "where",
  "which",
  "with",
  "you",
  "find",
  "need",
  "want",
  "use",
  "using",
  "component",
  "components",
  "library",
  "zentauri",
  "ui",
]);

// A small vocabulary of common product-language variants, not a language model.
const ALIASES: Record<string, string> = {
  deletion: "delete",
  deleting: "delete",
  deleted: "delete",
  remove: "delete",
  removing: "delete",
  destructive: "delete",
  confirmation: "confirm",
  confirming: "confirm",
  dialogs: "dialog",
  modals: "modal",
  tables: "table",
  filtering: "filter",
  filters: "filter",
  notifications: "notification",
};

function tokens(value: string): string[] {
  return (value.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .map((word) => ALIASES[word] ?? word)
    .filter((word) => !STOP_WORDS.has(word));
}

const indexedEntries = SITE_SEARCH_ENTRIES.map((entry) => ({
  entry,
  label: entry.label.toLowerCase(),
  searchableText: [
    entry.label,
    entry.href,
    entry.description,
    ...(entry.keywords ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase(),
  words: new Set(
    tokens(
      [entry.label, entry.href, entry.description, ...(entry.keywords ?? [])]
        .filter(Boolean)
        .join(" "),
    ),
  ),
}));

/** Rank matching documentation for short names and natural-language questions. */
export function searchSiteEntries(query: string) {
  const phrase = query.trim().toLowerCase();
  if (!phrase) return [];
  const terms = [...new Set(tokens(phrase))];
  // Preserve literal search for standalone words that also act as question filler.
  if (!terms.length && (!/^[a-z0-9]+$/.test(phrase) || phrase.length < 2))
    return [];

  return indexedEntries
    .flatMap(({ entry, label, words, searchableText }) => {
      const matched = terms.filter((term) =>
        [...words].some((word) => word.startsWith(term)),
      );
      // A single generic match should not make long questions look relevant.
      const literalMatch = terms.length <= 1 && searchableText.includes(phrase);
      if (matched.length < (terms.length > 1 ? 2 : 1) && !literalMatch)
        return [];
      const coverage = terms.length ? matched.length / terms.length : 0;
      const exactLabel =
        label === phrase
          ? 100
          : label.startsWith(phrase)
            ? 40
            : label.includes(phrase)
              ? 20
              : 0;
      return [
        {
          entry,
          score:
            coverage * 100 +
            matched.length * 5 +
            exactLabel +
            (literalMatch ? 5 : 0),
        },
      ];
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        (a.entry.group ?? "").localeCompare(b.entry.group ?? "") ||
        a.entry.label.localeCompare(b.entry.label),
    )
    .slice(0, 20)
    .map(({ entry }) => entry);
}
