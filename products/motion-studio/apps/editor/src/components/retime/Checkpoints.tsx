import { useEffect, useState } from "react";
import type { Project } from "@motion-studio/core";
import { checkpoint, listCheckpoints, restoreCopy, type Checkpoint } from "../../state/checkpoints";
import { saveToFile } from "../../state/persistence";

export function Checkpoints({ project, close }: { project: Project; close: () => void }) {
  const [items, setItems] = useState<Checkpoint[]>([]);
  const [name, setName] = useState(project.project.name + " before retime");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    listCheckpoints()
      .then((list) => {
        if (active) setItems(list);
      })
      .catch(() => setMessage("Storage unavailable."));
    return () => {
      active = false;
    };
  }, []);
  async function run(item?: Checkpoint) {
    setBusy(true);
    try {
      if (item) {
        await restoreCopy(item);
        close();
      } else {
        setItems(await checkpoint(name, project));
        setMessage("Saved on this device.");
      }
    } catch {
      setMessage("Could not save or restore. Download the current project to keep your edits.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="border-t border-rule pt-3 text-label">
      <summary className="cursor-pointer font-semibold">Checkpoints · {items.length}</summary>
      <p className="my-2 text-ink-soft">
        Save the original before applying. Keeps the newest 10 within 16 MiB on this device.
      </p>
      <div className="flex gap-2">
        <input
          className="w-0 flex-1 rounded-control border border-rule bg-raised px-2 py-1"
          aria-label="Checkpoint name"
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          type="button"
          disabled={!name.trim() || busy}
          className="text-accent"
          onClick={() => void run()}
        >
          Save checkpoint
        </button>
      </div>
      <p role="status">{message}</p>
      {message && (
        <button type="button" className="underline" onClick={saveToFile}>
          Download current project
        </button>
      )}
      {items.map((item) => (
        <div className="mt-2 flex items-center justify-between gap-2" key={item.created}>
          <span className="truncate" title={new Date(item.created).toLocaleString()}>
            {item.name}
          </span>
          <button
            type="button"
            className="shrink-0 text-accent"
            disabled={busy}
            onClick={() => void run(item)}
          >
            Open copy
          </button>
        </div>
      ))}
    </details>
  );
}
