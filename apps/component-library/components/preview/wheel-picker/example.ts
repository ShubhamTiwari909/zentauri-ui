export const example = `"use client";

import { useState } from "react";
import { WheelPicker } from "@zentauri-ui/zentauri-components/ui/wheel-picker";

const options = [15, 30, 45, 60, 90].map((minutes) => ({
  value: String(minutes),
  label: \`\${minutes} minutes\`,
}));

export default function Demo() {
  const [duration, setDuration] = useState("30");

  return (
    <div className="grid gap-3">
      <WheelPicker
        label="Session duration"
        options={options}
        value={duration}
        onValueChange={setDuration}
      />
      <p role="status" className="text-sm">
        Session length is {duration} minutes.
      </p>
    </div>
  );
}`;
