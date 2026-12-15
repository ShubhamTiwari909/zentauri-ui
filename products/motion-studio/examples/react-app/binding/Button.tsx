import { useRef } from "react";
import { useMotion } from "./use-motion";

// Copy the React binding files beside this example before importing it.
export function ReserveButton({ onReserve }: { onReserve: () => void }) {
  const card = useRef<HTMLButtonElement>(null);
  useMotion({ card });
  return (
    <button ref={card} onClick={onReserve}>
      Reserve a seat
    </button>
  );
}
