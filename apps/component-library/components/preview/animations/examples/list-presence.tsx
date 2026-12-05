"use client";

import { useState } from "react";
import { ListPresence } from "@zentauri-ui/zentauri-components/animations/list-presence";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

const filters = ["Open", "Assigned", "Priority"];

export default function ListPresenceExample() {
  const [items, setItems] = useState(filters);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Button
            key={filter}
            size="sm"
            appearance="outline"
            aria-pressed={items.includes(filter)}
            onClick={() =>
              setItems((current) =>
                current.includes(filter)
                  ? current.filter((item) => item !== filter)
                  : [...current, filter],
              )
            }
          >
            {filter}
          </Button>
        ))}
        <Button
          size="sm"
          onClick={() => setItems((current) => [...current].reverse())}
        >
          Reverse order
        </Button>
      </div>
      <ListPresence
        items={items}
        getKey={(item) => item}
        aria-label="Active filters"
        className="flex min-h-10 flex-wrap gap-2"
        itemClassName="h-fit rounded-full border border-current/35 px-3 py-1 text-sm"
      >
        {(filter) => filter}
      </ListPresence>
    </div>
  );
}
