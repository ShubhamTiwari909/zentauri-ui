"use client";

import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import { ReleaseBeaconAnimated } from "@zentauri-ui/zentauri-components/ui/release-beacon/animated";
import { useState } from "react";

export function ReleaseBeaconDemo() {
  const [attempt, setAttempt] = useState(0);

  return (
    <div className="max-w-xl space-y-3">
      <ReleaseBeaconAnimated
        key={attempt}
        appearance="violet"
        environment="Production"
        version="v2.8.1"
        liveLabel="Live"
      />
      <Button
        appearance="outline"
        size="sm"
        onClick={() => setAttempt((value) => value + 1)}
      >
        Replay entrance
      </Button>
    </div>
  );
}
