type LibraryGuide = {
  title: string;
  description: string;
  columns: readonly string[];
  rows: readonly (readonly string[])[];
  takeaways: readonly string[];
  sources: readonly (readonly [label: string, href: string])[];
};

export const libraryGuides = {
  "zentauri-ui-vs-shadcn-ui": {
    title: "Zentauri UI vs shadcn/ui",
    description:
      "Compare two React UI options for Tailwind CSS v4 by installation, source ownership, theming, and the customization each workflow gives your team.",
    columns: ["Decision", "Zentauri UI", "shadcn/ui"],
    rows: [
      [
        "Install components",
        "Import from an npm package or vendor supported entries with the Zentauri CLI.",
        "Use the shadcn CLI to add source files from a registry.",
      ],
      [
        "Upgrade",
        "Update the package for package imports. Review changes to vendored source in your own repository.",
        "Review upstream changes against the files and customizations in your repository.",
      ],
      [
        "Theme",
        "Override named --zui-* CSS variables, including appearance-specific values.",
        "Customize semantic CSS variables and theme tokens in your application stylesheet.",
      ],
      [
        "Find examples",
        "Browse UI primitives, hooks, charts, and Motion Lab effects with TypeScript examples.",
        "Browse components, charts, blocks, and community registries.",
      ],
    ],
    takeaways: [
      "Use Zentauri UI when your team wants package-managed UI and hooks, or when a Motion Lab effect fits the feature you are building.",
      "Use shadcn/ui when your team wants local source ownership as the default or already builds around its registry ecosystem.",
      "Try one component in a representative screen before choosing. Check keyboard behavior, how theme overrides fit your design system, and how you would review the next update.",
    ],
    sources: [
      ["Zentauri UI installation", "/preview/installation"],
      ["Zentauri UI design tokens", "/preview/tokens"],
      ["shadcn/ui introduction", "https://ui.shadcn.com/docs"],
      ["shadcn/ui Tailwind v4 setup", "https://ui.shadcn.com/docs/tailwind-v4"],
      ["shadcn/ui theming", "https://ui.shadcn.com/docs/theming"],
    ],
  },
  "tailwind-css-v4-component-libraries-2026": {
    title: "Best Tailwind CSS v4 component libraries for React in 2026",
    description:
      "Compare Zentauri UI, shadcn/ui, daisyUI, and Flowbite React by how you install components, customize styles, and maintain updates.",
    columns: ["Library", "How it ships", "Best fit"],
    rows: [
      [
        "Zentauri UI",
        "React package with per-component imports and a source-vendoring CLI.",
        "Teams that want package imports, React hooks, or scroll and pointer effects.",
      ],
      [
        "shadcn/ui",
        "React source copied into your repository by a registry CLI.",
        "Teams that edit component source directly or use community registries.",
      ],
      [
        "daisyUI",
        "Tailwind CSS plugin with semantic component classes and themes.",
        "Teams that want to style HTML with classes across React and other frameworks.",
      ],
      [
        "Flowbite React",
        "Installable React component library with a Tailwind integration and theme configuration.",
        "Teams that want prebuilt React components and Flowbite's documented theme customization.",
      ],
    ],
    takeaways: [
      "Decide where customization should live. Package imports keep upgrades centered on dependency versions. Vendored components give the application direct ownership of source edits. A CSS plugin gives you component classes to apply to your own markup.",
      "Prototype a real interaction such as a form dialog. Compare focus and keyboard behavior, validation states, and how easily each option fits your theme.",
    ],
    sources: [
      ["Zentauri UI installation", "/preview/installation"],
      ["shadcn/ui Tailwind v4 setup", "https://ui.shadcn.com/docs/tailwind-v4"],
      ["daisyUI 5 release notes", "https://daisyui.com/docs/v5/"],
      [
        "Flowbite React compatibility",
        "https://flowbite-react.com/docs/getting-started/compatibility",
      ],
      [
        "Flowbite React introduction",
        "https://flowbite-react.com/docs/getting-started/introduction",
      ],
    ],
  },
} satisfies Record<string, LibraryGuide>;

export const libraryGuideLinks = Object.entries(libraryGuides).map(
  ([slug, guide]) => ({
    href: `/guides/${slug}`,
    label: guide.title,
    description: guide.description,
  }),
);

export function getLibraryGuide(slug: string): LibraryGuide | undefined {
  return Object.hasOwn(libraryGuides, slug)
    ? libraryGuides[slug as keyof typeof libraryGuides]
    : undefined;
}
