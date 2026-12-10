import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import PricingCard from "./PricingCard";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PricingCard />
  </StrictMode>,
);
