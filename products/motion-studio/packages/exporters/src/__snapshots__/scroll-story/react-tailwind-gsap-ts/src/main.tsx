import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import ScrollStory from "./ScrollStory";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ScrollStory />
  </StrictMode>,
);
