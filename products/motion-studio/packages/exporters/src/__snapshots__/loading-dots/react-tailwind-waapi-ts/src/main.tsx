import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import LoadingDots from "./LoadingDots";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LoadingDots />
  </StrictMode>,
);
