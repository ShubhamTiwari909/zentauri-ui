import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import HeroEntrance from "./HeroEntrance";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HeroEntrance />
  </StrictMode>,
);
