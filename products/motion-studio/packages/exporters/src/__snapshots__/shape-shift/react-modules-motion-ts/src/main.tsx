import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import ShapeShift from "./ShapeShift";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ShapeShift />
  </StrictMode>,
);
