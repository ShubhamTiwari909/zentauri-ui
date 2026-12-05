"use client";

import { useState } from "react";
import { useEventSource } from "@zentauri-ui/zentauri-components/hooks/useEventSource";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

export default function EventSourceExample() {
  const [connected, setConnected] = useState(false);
  // Replace this URL with your own text/event-stream endpoint.
  const stream = useEventSource(connected ? "/api/demo-event-source" : null, {
    event: "progress",
    parse: (data) => Number(data),
  });

  return (
    <div className="space-y-3">
      <Button size="sm" onClick={() => setConnected((current) => !current)}>
        {connected ? "Disconnect" : "Connect"}
      </Button>
      <p role="status">
        Stream: {stream.status}
        {stream.data !== undefined && ` · ${stream.data}%`}
      </p>
      <progress aria-label="Job progress" max={100} value={stream.data ?? 0} />
    </div>
  );
}
