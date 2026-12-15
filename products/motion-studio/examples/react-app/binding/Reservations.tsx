"use client";
import { useState } from "react";
import { ReserveButton } from "./Button";

/** A server page can render <Reservations /> without passing any callbacks across the boundary. */
export default function Reservations() {
  const [reserved, setReserved] = useState(false);
  return reserved ? (
    <button onClick={() => setReserved(false)}>Undo reservation</button>
  ) : (
    <ReserveButton onReserve={() => setReserved(true)} />
  );
}
