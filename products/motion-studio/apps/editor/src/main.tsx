import { CloudGate } from "./components/cloud/Cloud";
import { BRAND } from "@motion-studio/core";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./index.css";
import { registerOfflineApp } from "./lib/offline";
import { restoreAutosave, startAutosave } from "./state/persistence";

document.title = BRAND.name;

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

// Reopen the last project from this device before the first paint, then keep it saved.
if (import.meta.env.VITE_STUDIO_CLOUD === "true") {
  createRoot(root).render(
    <StrictMode>
      <CloudGate>
        <App />
      </CloudGate>
    </StrictMode>,
  );
} else
  void restoreAutosave().then(() => {
    startAutosave();
    createRoot(root).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
    registerOfflineApp();
  });
