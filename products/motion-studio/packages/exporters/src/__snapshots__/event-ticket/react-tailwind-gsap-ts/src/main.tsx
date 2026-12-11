import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import EventTicket from "./EventTicket";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <EventTicket />
  </StrictMode>,
);
