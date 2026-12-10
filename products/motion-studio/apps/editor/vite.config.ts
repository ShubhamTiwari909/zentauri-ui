import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { offlineApp } from "./offline/plugin.ts";

export default defineConfig({
  plugins: [react(), tailwindcss(), offlineApp()],
  server: { port: 5173, strictPort: true },
});
