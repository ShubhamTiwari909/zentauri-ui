import starlight from "@astrojs/starlight";
import { BRAND } from "@motion-studio/core";
import { defineConfig } from "astro/config";
import hosting from "./vercel.json" with { type: "json" };

export default defineConfig({
  site: process.env.STUDIO_DOCS_SITE_URL,
  build: { inlineStylesheets: "never" },
  integrations: [
    {
      name: "studio-docs-preview-headers",
      hooks: {
        "astro:config:setup": ({ command, updateConfig }) => {
          if (command !== "preview") return;
          const { headers } = hosting.headers.find(({ source }) => source === "/(.*)");
          updateConfig({
            server: { headers: Object.fromEntries(headers.map(({ key, value }) => [key, value])) },
          });
        },
      },
    },
    starlight({
      title: BRAND.name,
      description:
        "Design web animation once, preview it the same way in GSAP and Motion, and export clean code for your stack.",
      logo: { src: "./src/assets/mark.svg" },
      favicon: "/favicon.svg",
      customCss: [
        "@fontsource-variable/archivo/wdth.css",
        "@fontsource-variable/jetbrains-mono",
        "./src/styles/theme.css",
      ],
      social: [
        {
          icon: "github",
          label: "Zentauri UI source",
          href: "https://github.com/ShubhamTiwari909/zentauri-ui",
        },
        ...(process.env.STUDIO_EDITOR_URL
          ? [{ icon: "external", label: "Open Motion Studio", href: process.env.STUDIO_EDITOR_URL }]
          : []),
      ],
      sidebar: [
        { label: "Start here", items: ["getting-started"] },
        {
          label: "Guides",
          items: [
            "guides/editor",
            "guides/timeline",
            "guides/triggers",
            "guides/svg-paths",
            "guides/advanced-motion",
            "guides/presets",
            "guides/try-mode",
            "guides/exporting",
            "guides/react-export",
            "guides/offline",
            "guides/packages",
            "guides/mcp",
          ],
        },
        { label: "Reference", items: ["reference/project-file", "reference/shortcuts"] },
        {
          label: "Decisions",
          collapsed: true,
          items: [{ autogenerate: { directory: "decisions" } }],
        },
      ],
    }),
  ],
});
