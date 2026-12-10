"use client";

import { useQueryState } from "@zentauri-ui/zentauri-components/hooks/useQueryState";

export default function QueryStateDemo() {
  const [status, setStatus] = useQueryState("status", {
    history: "push",
    preserveHistoryState: false,
  });
  return (
    <div className="grid max-w-56 gap-2 text-sm">
      <label className="grid gap-2">
        Filter status
        <select
          className="rounded border border-current/20 bg-transparent p-2"
          value={status}
          onChange={(event) => setStatus(event.target.value || null)}
        >
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
      </label>
      <p>Use Back and Forward to revisit selections.</p>
    </div>
  );
}
