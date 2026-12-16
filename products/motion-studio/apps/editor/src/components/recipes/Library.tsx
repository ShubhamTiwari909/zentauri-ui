import { extractRecipe, type Project, type Recipe, type TokenPack } from "@motion-studio/core";
import { RECIPES, STUDIO_TOKENS, recipeSummary, searchCatalog } from "@motion-studio/fixtures";
import { useLayoutEffect, useRef, useState } from "react";
import {
  importEntry,
  keyOf,
  limit,
  readLibrary,
  writeEntry,
  type Entry,
} from "../../state/recipe-library";
import { playback } from "../../state/playback-store";
import { useSessionStore } from "../../state/session-store";
import { Review, control, action } from "./Review";

function download(entry: Entry) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(entry, null, 2)], { type: "application/json" }),
  );
  link.download = keyOf(entry).replace("/", "-") + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function RecipeLibrary({ project }: { project: Project }) {
  const [open, setOpen] = useState(false);
  const ids = useSessionStore((state) => state.selectedIds);
  return (
    <>
      <button
        className={action + " w-full"}
        onClick={() => {
          playback.pause();
          setOpen(true);
        }}
      >
        Browse recipes
      </button>
      {open && <Library project={project} ids={ids} close={() => setOpen(false)} />}
    </>
  );
}

function Library({ project, ids, close }: { project: Project; ids: string[]; close: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [initial] = useState(() => {
    try {
      return { entries: readLibrary(), error: "" };
    } catch (e) {
      return { entries: [], error: String(e) };
    }
  });
  const [entries, setEntries] = useState<Entry[]>(initial.entries);
  const [error, setError] = useState(initial.error);
  const [query, setQuery] = useState("");
  const [recipe, choose] = useState(RECIPES[0]!);
  const [pack, setPack] = useState(STUDIO_TOKENS);
  const [name, setName] = useState("");
  const [slot, setSlot] = useState("item");
  const [pending, setPending] = useState<Recipe>();
  const [revision, setRevision] = useState(0);
  useLayoutEffect(() => {
    const node = modal.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const recipes = [...RECIPES, ...entries.filter((e): e is Recipe => "tracks" in e)];
  const packs = [STUDIO_TOKENS, ...entries.filter((e): e is TokenPack => "tokens" in e)];
  const summaries = recipes.map(recipeSummary);
  const hits = searchCatalog(summaries, query).map((item) => recipes[summaries.indexOf(item)]!);
  function select(entry: Entry) {
    if ("tokens" in entry) setPack(entry);
    else {
      choose(entry);
      setPending(undefined);
    }
    setError("");
    setRevision((n) => n + 1);
  }
  function save(entry: Entry, remove = false) {
    const duplicate = entries.some((e) => keyOf(e) === keyOf(entry));
    if (
      (remove || duplicate) &&
      !window.confirm((remove ? "Remove " : "Replace ") + keyOf(entry) + " in this browser?")
    )
      return;
    try {
      setEntries(writeEntry(entry, remove ? "remove" : duplicate ? "replace" : "add"));
      select(remove ? ("tracks" in entry ? RECIPES[0]! : STUDIO_TOKENS) : entry);
      setQuery("");
    } catch (e) {
      setError(String(e));
    }
  }
  function tools(entry: Entry) {
    const builtin = entry.id.startsWith("studio/");
    const kind = "tokens" in entry ? "pack" : "recipe";
    return (
      <div className="flex flex-wrap gap-1">
        <button className={action} onClick={() => download(entry)}>
          Export {kind}
        </button>
        {!builtin && entry !== pending && (
          <button className={action} onClick={() => save(entry, true)}>
            Remove {kind}
          </button>
        )}
      </div>
    );
  }
  return (
    <dialog
      ref={modal}
      aria-labelledby="library-heading"
      className="recipe-library m-auto max-h-[90dvh] w-[min(60rem,94vw)] overflow-auto rounded-lg border border-rule bg-surface text-body text-ink shadow-2xl backdrop:bg-black/60"
      onKeyDown={(e) => e.stopPropagation()}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header className="flex items-center justify-between border-b border-rule px-5 py-3">
        <h2 className="font-semibold" id="library-heading">
          Motion recipes{" "}
          {import.meta.env.VITE_STUDIO_CLOUD === "true" &&
            "· Custom recipes last until reload. Export to keep them."}
        </h2>
        <button className={action} onClick={close}>
          Cancel
        </button>
      </header>
      <div className="grid sm:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="grid min-w-0 content-start gap-3 border-rule p-4 sm:border-r">
          <input
            type="search"
            aria-label="Search recipes"
            placeholder="Search recipes"
            className={control}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="grid max-h-56 gap-1 overflow-auto p-1">
            {hits.map((r) => (
              <button
                key={keyOf(r)}
                className="rounded-control border border-rule px-3 py-2 text-left wrap-anywhere hover:bg-row-hover aria-pressed:border-accent aria-pressed:text-accent"
                aria-pressed={keyOf(recipe) === keyOf(r)}
                onClick={() => select(r)}
              >
                <strong>{r.name}</strong>
                <span className="block text-label text-ink-soft">
                  {r.slots[0].name} · {r.slots[0].count === "one" ? "one" : "one or more"} · v
                  {r.version}
                </span>
              </button>
            ))}
            {!hits.length && <p>Try reveal, hover or text. Pointer following is unsupported.</p>}
          </div>
          {tools(recipe)}
          <details className="border-y border-rule py-3">
            <summary className="cursor-pointer font-semibold">Capture selection</summary>
            <div className="mt-3 grid gap-2">
              <label>
                Name
                <input
                  className={control}
                  value={name}
                  maxLength={55}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label>
                Slot name
                <input className={control} value={slot} onChange={(e) => setSlot(e.target.value)} />
              </label>
              <button
                className={action}
                onClick={() => {
                  try {
                    if (ids.length !== 1) throw Error("Choose a single animated layer.");
                    const captured = extractRecipe(project, ids[0]!, name, slot);
                    select(captured);
                    setPending(captured);
                  } catch (e) {
                    setError(String(e));
                  }
                }}
              >
                Preview capture
              </button>
            </div>
          </details>
          <label>
            Token pack
            <select
              className={control}
              value={keyOf(pack)}
              onChange={(e) => select(packs.find((p) => keyOf(p) === e.target.value)!)}
            >
              {packs.map((p) => (
                <option key={keyOf(p)} value={keyOf(p)}>
                  {keyOf(p)}
                </option>
              ))}
            </select>
          </label>
          {tools(pack)}
          <input
            type="file"
            hidden
            ref={file}
            accept=".json,application/json"
            onChange={async (e) => {
              const picked = e.target.files?.[0];
              e.target.value = "";
              if (!picked) return;
              try {
                if (picked.size > limit) throw Error("Files must be under 256 KiB.");
                save(importEntry(await picked.text()));
              } catch (err) {
                setError(String(err));
              }
            }}
          />
          <button className={action} onClick={() => file.current?.click()}>
            Import recipe or pack
          </button>
          {error && (
            <p role="alert" className="wrap-anywhere">
              {error}
            </p>
          )}
        </aside>
        <Review
          key={revision}
          saveCapture={pending ? save : undefined}
          recipe={recipe}
          project={project}
          initial={ids}
          pack={pack}
          close={close}
        />
      </div>
    </dialog>
  );
}
