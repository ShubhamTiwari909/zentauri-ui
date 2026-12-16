import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { offlineApp } from "./offline/plugin.ts";
import hosting from "./vercel.json" with { type: "json" };

const securityHeaders = hosting.headers.find((rule) => rule.source === "/(.*)")!.headers;

export default defineConfig({
  plugins: [react(), tailwindcss(), offlineApp()],
  server: {
    port: 5173,
    strictPort: true,
    ...(process.env.VITE_STUDIO_CLOUD === "true" &&
      process.env.STUDIO_DEV_PROXY && {
        proxy: { "/cloud/": { target: process.env.STUDIO_DEV_PROXY, changeOrigin: false } },
      }),
  },
  preview: { headers: Object.fromEntries(securityHeaders.map(({ key, value }) => [key, value])) },
});
