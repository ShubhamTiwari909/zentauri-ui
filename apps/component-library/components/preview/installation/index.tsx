import { Section } from "@/components/common/Section";
import CodeHighlight from "@/components/CodeHighlight";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import TabsListComponent from "@/components/preview/installation/tabs-list";

import { PreviewHeroSeoBlock } from "@/components/preview/seo/hero-seo-block";
import { PreviewSeoDoc } from "@/components/preview/seo/seo-doc";
import {
  CLI_ADD_COMMANDS,
  CLI_ADD_HOOK_COMMANDS,
  CLI_INIT_COMMANDS,
  FRAMER_MOTION_INSTALL_COMMANDS,
  INSTALL_COMMANDS,
  PEER_INSTALL_COMMANDS,
  REACT_ICONS_INSTALL_COMMANDS,
  RECHARTS_INSTALL_COMMANDS,
} from "@/lib/home-install-commands";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import {
  Modal,
  ModalTrigger,
  ModalClose,
  ModalHeader,
  ModalTitle,
  ModalDescription,
  ModalBody,
} from "@zentauri-ui/zentauri-components/ui/modal";
import { ModalContentAnimated } from "@zentauri-ui/zentauri-components/ui/modal/animated";
import { Tabs } from "@zentauri-ui/zentauri-components/ui/tabs";
import { TabsContentAnimated } from "@zentauri-ui/zentauri-components/ui/tabs/animated";

const GLOBALS_CSS_SNIPPET = `@import "tailwindcss";
@source "../node_modules/@zentauri-ui/zentauri-components";`;

const STATIC_IMPORT_SNIPPET = `import { Modal, ModalTrigger, ModalClose, ModalHeader, ModalTitle, ModalDescription, ModalBody } from "@zentauri-ui/zentauri-components/ui/modal";`;

const ANIMATED_IMPORT_SNIPPET = `import { ModalContentAnimated } from "@zentauri-ui/zentauri-components/ui/modal/animated";`;

const CHART_IMPORT_SNIPPET = `import { AreaChart } from "@zentauri-ui/zentauri-components/charts/area";
// Line, bar, stacked bar, radar, scatter, bubble, funnel, pie:
// charts/line | charts/bar | charts/stacked-bar | charts/radar | charts/scatter | charts/bubble | charts/funnel | charts/pie`;

const USAGE_SNIPPET = `<div className="rounded-3xl border border-white/10 bg-white/5 p-5 shadow-2xl shadow-slate-950/40 backdrop-blur-xl">
  <Modal>
    <ModalTrigger appearance="default" className="rounded-lg px-3 py-1.5 text-sm">
      Open (sm)
    </ModalTrigger>
    <ModalContentAnimated size="sm" animation="scale">
      <ModalClose />
      <ModalHeader>
        <ModalTitle>Dialog</ModalTitle>
        <ModalDescription>Supporting description.</ModalDescription>
      </ModalHeader>
      <ModalBody>
        <p className="text-sm text-slate-900 dark:text-slate-300">Modal body copy.</p>
      </ModalBody>
    </ModalContentAnimated>
  </Modal>
</div>`;

const OVERRIDE_THEME_COLORS_SNIPPET = `:root {
  --zui-typography-default-fg: oklch(20.8% 0.042 265.755);
  --zui-typography-default-border: #00000026;
  --zui-typography-muted-fg: oklch(55.4% 0.046 257.417);
  --zui-typography-muted-border: #00000026;
  --zui-accordion-default-divider: #0000001a;
  --zui-accordion-default-border: #0000001a;
  --zui-accordion-outline-divider: #0000001a;
  --zui-accordion-outline-border: #00000026;
}`;

const COMPONENT_CSS_VARIABLE_OVERRIDES_SNIPPET = `:root {
  --zui-button-secondary-bg: #eef2ff;
  --zui-button-secondary-fg: #312e81;
  --zui-input-bg: #ffffff;
  --zui-input-default-border: #c7d2fe;
}

/* Dark theme variables follow the same names with -dark appended. */
.dark {
  --zui-button-secondary-bg-dark: #312e81;
  --zui-button-secondary-fg-dark: #eef2ff;
  /* ...same variables with -dark at the end */
}

/* Scope overrides to one product surface when needed. */
.billing-dashboard {
  --zui-button-default-bg: #0f766e;
  --zui-button-default-bg-hover: #115e59;
}`;

const CLI_NPX_PIN_SNIPPET = `npx --yes --package=@zentauri-ui/zentauri-components zentauri-components init
npx --yes --package=@zentauri-ui/zentauri-components zentauri-components add button`;

const COMPONENTS_JSON_SNIPPET = `{
  "aliases": {
    "ui": "@/components/ui",
    "animations": "@/components/animations",
    "utils": "@/lib/utils",
    "hooks": "@/hooks"
  },
  "resolvedPaths": {
    "ui": "src/components/ui",
    "animations": "src/components/animations",
    "utils": "src/lib/utils.ts",
    "hooks": "src/hooks"
  }
}`;

const VENDORED_GLOBALS_CSS_SNIPPET = `@import "tailwindcss";
/* After add, scan copied sources (paths relative to this CSS file) */
@source "../src/components/ui";
@source "../src/hooks";`;

const FRAMEWORK_SOURCE_SNIPPETS = [
  {
    label: "Next.js",
    file: "app/globals.css",
    code: `@import "tailwindcss";
@source "../node_modules/@zentauri-ui/zentauri-components";
@source "../src/components/ui";`,
  },
  {
    label: "Vite",
    file: "src/index.css",
    code: `@import "tailwindcss";
@source "../node_modules/@zentauri-ui/zentauri-components";
@source "./components/ui";`,
  },
  {
    label: "Remix",
    file: "app/tailwind.css",
    code: `@import "tailwindcss";
@source "../node_modules/@zentauri-ui/zentauri-components";
@source "./components/ui";`,
  },
  {
    label: "Astro",
    file: "src/styles/global.css",
    code: `@import "tailwindcss";
@source "../../node_modules/@zentauri-ui/zentauri-components";
@source "../components/ui";`,
  },
];

const ADD_NEW_THEMES_COLORS_SNIPPET = `export const customAppearancefuchsia = {
  50: "bg-fuchsia-50 text-fuchsia-950",
  100: "bg-fuchsia-100 text-fuchsia-950",
  200: "bg-fuchsia-200 text-fuchsia-950",
  300: "bg-fuchsia-300 text-fuchsia-950",
  400: "bg-fuchsia-400 text-fuchsia-950",
  500: "bg-fuchsia-500 text-fuchsia-950",
  600: "bg-fuchsia-600 text-fuchsia-950",
  700: "bg-fuchsia-700 text-fuchsia-950",
  800: "bg-fuchsia-800 text-fuchsia-950",
  900: "bg-fuchsia-900 text-fuchsia-950",
  950: "bg-fuchsia-950 text-fuchsia-950",
} as const;

export function ButtonOverrideThemeColors({ label }: ButtonProps) {
  return (
    <Button className={cn("w-40", customAppearancefuchsia[500])}>
      {label}
    </Button>
  );
}`;

export default function InstallationPreviewPage({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <PreviewPageShell>
      <Section variant="plain" className="space-y-6">
        <PreviewHeroSeoBlock seo={seo} />
      </Section>

      <div className="space-y-10">
        <Section>
          <p className="text-xs font-medium uppercase tracking-[0.2em] dark:text-slate-50 text-slate-900">
            Step 1
          </p>
          <h2 className="mt-2 text-xl font-semibold dark:text-white text-slate-900">
            Install the package
          </h2>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            Choose your package manager.
          </p>
          <div className="mt-5 overflow-hidden rounded-xl border border-white/10">
            <Tabs defaultValue="npm" appearance="sky" variant="pills">
              <TabsListComponent />
              <TabsContentAnimated value="npm" animation="fade" className="m-0">
                <CodeHighlight
                  codeString={INSTALL_COMMANDS.npm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="pnpm"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={INSTALL_COMMANDS.pnpm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="yarn"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={INSTALL_COMMANDS.yarn}
                  language="bash"
                />
              </TabsContentAnimated>
            </Tabs>
          </div>
        </Section>

        <Section>
          <p className="text-xs font-medium uppercase tracking-[0.2em] dark:text-slate-50 text-slate-900">
            Step 2
          </p>
          <h2 className="mt-2 text-xl font-semibold dark:text-white text-slate-900">
            Install peer dependencies
          </h2>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            The library expects{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-white">
              react
            </code>
            ,{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-white">
              react-dom
            </code>
            ,{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-white">
              class-variance-authority
            </code>
            ,{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-white">
              clsx
            </code>
            , and{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-white">
              tailwind-merge
            </code>{" "}
            in your app. Install them alongside the components package.
          </p>
          <div className="mt-5 overflow-hidden rounded-xl border border-white/10">
            <Tabs defaultValue="npm" appearance="sky">
              <TabsListComponent />
              <TabsContentAnimated value="npm" animation="fade" className="m-0">
                <CodeHighlight
                  codeString={PEER_INSTALL_COMMANDS.npm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="pnpm"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={PEER_INSTALL_COMMANDS.pnpm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="yarn"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={PEER_INSTALL_COMMANDS.yarn}
                  language="bash"
                />
              </TabsContentAnimated>
            </Tabs>
          </div>
          <h3 className="mt-6 text-sm font-medium text-slate-200">
            Animated components: install framer-motion
          </h3>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            Anything imported from an{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              /animated
            </code>{" "}
            subpath (for example{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              ui/alert/animated
            </code>
            ,{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              ui/accordion/animated
            </code>
            , or{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              ui/tabs/animated
            </code>
            ) depends on{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              framer-motion
            </code>
            . Install it in apps that use those entry points. If you only use
            static imports from the main UI path (no{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              /animated
            </code>
            ),{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              framer-motion
            </code>{" "}
            is optional.
          </p>
          <div className="mt-3 overflow-hidden rounded-xl border border-white/10">
            <Tabs defaultValue="npm" appearance="sky">
              <TabsListComponent />
              <TabsContentAnimated value="npm" animation="fade" className="m-0">
                <CodeHighlight
                  codeString={FRAMER_MOTION_INSTALL_COMMANDS.npm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="pnpm"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={FRAMER_MOTION_INSTALL_COMMANDS.pnpm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="yarn"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={FRAMER_MOTION_INSTALL_COMMANDS.yarn}
                  language="bash"
                />
              </TabsContentAnimated>
            </Tabs>
          </div>
          <h3 className="mt-6 text-sm font-medium dark:text-slate-200 text-slate-900">
            Optional: react-icons
          </h3>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            Install{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              react-icons
            </code>{" "}
            when you use icon sets from that package.
          </p>
          <div className="mt-3 overflow-hidden rounded-xl border border-white/10">
            <Tabs defaultValue="npm" appearance="sky">
              <TabsListComponent />
              <TabsContentAnimated value="npm" animation="fade" className="m-0">
                <CodeHighlight
                  codeString={REACT_ICONS_INSTALL_COMMANDS.npm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="pnpm"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={REACT_ICONS_INSTALL_COMMANDS.pnpm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="yarn"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={REACT_ICONS_INSTALL_COMMANDS.yarn}
                  language="bash"
                />
              </TabsContentAnimated>
            </Tabs>
          </div>
          <h3 className="mt-6 text-sm font-medium dark:text-slate-200 text-slate-900">
            Charts components: optional recharts
          </h3>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            Chart primitives ship from{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              @zentauri-ui/zentauri-components/charts/&lt;type&gt;
            </code>{" "}
            and are implemented with{" "}
            <strong className="font-medium text-slate-300">Recharts</strong>.
            Install{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              recharts
            </code>{" "}
            in your app when you import any chart entry (
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              area
            </code>
            ,{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              bar
            </code>
            ,{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              line
            </code>
            ,{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              bubble
            </code>
            ,{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              pie
            </code>
            ) or vendor chart source with the CLI. If your app uses only UI
            components and hooks, skip this dependency.
          </p>
          <div className="mt-3 overflow-hidden rounded-xl border border-white/10">
            <Tabs defaultValue="npm" appearance="sky">
              <TabsListComponent />
              <TabsContentAnimated value="npm" animation="fade" className="m-0">
                <CodeHighlight
                  codeString={RECHARTS_INSTALL_COMMANDS.npm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="pnpm"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={RECHARTS_INSTALL_COMMANDS.pnpm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="yarn"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={RECHARTS_INSTALL_COMMANDS.yarn}
                  language="bash"
                />
              </TabsContentAnimated>
            </Tabs>
          </div>
        </Section>

        <Section>
          <p className="text-xs font-medium uppercase tracking-[0.2em] dark:text-slate-50 text-slate-900">
            Step 3
          </p>
          <h2 className="mt-2 text-xl font-semibold dark:text-white text-slate-900">
            Include library paths in globals.css
          </h2>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            Add an{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-cyan-200 text-slate-900">
              @source
            </code>{" "}
            entry so Tailwind scans class names inside{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              @zentauri-ui/zentauri-components
            </code>
            . The path is relative to this CSS file—adjust{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              ../
            </code>{" "}
            if your file lives elsewhere.
          </p>
          <div className="mt-5 overflow-hidden rounded-xl border border-white/10">
            <CodeHighlight codeString={GLOBALS_CSS_SNIPPET} language="css" />
          </div>
        </Section>

        <Section>
          <p className="text-xs font-medium uppercase tracking-[0.2em] dark:text-slate-50 text-slate-900">
            Optional
          </p>
          <h2 className="mt-2 text-xl font-semibold dark:text-white text-slate-900">
            Override component CSS variables
          </h2>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            Components expose zui-scoped CSS variables that you can override in{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              :root
            </code>
            ,{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              .dark
            </code>
            , or a wrapper element. Each component preview page includes the
            variables available for that component.
          </p>
          <p className="mt-3 text-sm leading-6 dark:text-slate-400 text-slate-900">
            Naming follows{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-cyan-200 text-slate-900">
              --zui-&lt;component&gt;-&lt;slot?&gt;-&lt;variant?&gt;-&lt;property&gt;-&lt;state?&gt;-dark?
            </code>
            . Dark theme values use the same variable name with{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-cyan-200 text-slate-900">
              -dark
            </code>{" "}
            appended.
          </p>
          <div className="mt-5 overflow-hidden rounded-xl border border-white/10">
            <CodeHighlight
              codeString={COMPONENT_CSS_VARIABLE_OVERRIDES_SNIPPET}
              language="css"
            />
          </div>
        </Section>

        <Section>
          <p className="text-xs font-medium uppercase tracking-[0.2em] dark:text-slate-50 text-slate-900">
            Step 4
          </p>
          <h2 className="mt-2 text-xl font-semibold dark:text-white text-slate-900">
            Import and use components
          </h2>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            Static building blocks live under the component path (for example{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              ui/alert
            </code>
            ,{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              ui/accordion
            </code>
            ). Motion-enabled variants live under a matching{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              /animated
            </code>{" "}
            entry (for example{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              ui/alert/animated
            </code>
            ) and require{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              framer-motion
            </code>{" "}
            as described in Step 2. Chart primitives import from parallel{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              charts/&lt;type&gt;
            </code>{" "}
            entry points instead of{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              ui/&lt;name&gt;
            </code>{" "}
            and require{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              recharts
            </code>{" "}
            (see Charts components in Step 2).
          </p>
          <h3 className="mt-6 text-sm font-medium dark:text-slate-200 text-slate-900">
            Static imports
          </h3>
          <div className="mt-2 overflow-hidden rounded-xl border border-white/10">
            <CodeHighlight codeString={STATIC_IMPORT_SNIPPET} language="tsx" />
          </div>
          <h3 className="mt-6 text-sm font-medium dark:text-slate-200 text-slate-900">
            Animated imports
          </h3>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            Use a separate import from the{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              /animated
            </code>{" "}
            module when you need animated primitives (pattern matches other
            components such as alert).
          </p>
          <div className="mt-2 overflow-hidden rounded-xl border border-white/10">
            <CodeHighlight
              codeString={ANIMATED_IMPORT_SNIPPET}
              language="tsx"
            />
          </div>
          <h3 className="mt-6 text-sm font-medium dark:text-slate-200 text-slate-900">
            Chart imports
          </h3>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            Use one entry per chart type after adding{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              recharts
            </code>{" "}
            (
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              charts
            </code>{" "}
            are not bundled from the base UI paths).
          </p>
          <div className="mt-2 overflow-hidden rounded-xl border border-white/10">
            <CodeHighlight codeString={CHART_IMPORT_SNIPPET} language="tsx" />
          </div>
          <h3 className="mt-6 text-sm font-medium dark:text-slate-200 text-slate-900">
            Usage
          </h3>
          <div className="mt-2 overflow-hidden rounded-xl border border-white/10">
            <CodeHighlight codeString={USAGE_SNIPPET} language="tsx" />
          </div>
          <h3 className="mt-6 text-sm font-medium dark:text-slate-200 text-slate-900">
            Preview
          </h3>
          <div className="mt-3 rounded-3xl border border-white/10 bg-white/5 shadow-2xl shadow-slate-950/40 backdrop-blur-xl">
            <Modal>
              <ModalTrigger
                appearance="default"
                className="rounded-lg px-3 py-1.5 text-sm"
              >
                Open (sm)
              </ModalTrigger>
              <ModalContentAnimated size="sm" animation="scale">
                <ModalClose />
                <ModalHeader>
                  <ModalTitle>Dialog</ModalTitle>
                  <ModalDescription>Supporting description.</ModalDescription>
                </ModalHeader>
                <ModalBody>
                  <p className="text-sm text-slate-900 dark:text-slate-300">
                    Modal body copy.
                  </p>
                </ModalBody>
              </ModalContentAnimated>
            </Modal>
          </div>
        </Section>

        <Section>
          <p className="text-xs font-medium uppercase tracking-[0.2em] dark:text-slate-50 text-slate-900">
            Alternative
          </p>
          <h2 className="mt-2 text-xl font-semibold dark:text-white text-slate-900">
            CLI — copy source into your app
          </h2>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            Instead of importing only from{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              node_modules
            </code>
            , you can vendor UI (and related hooks) with the same binary as the
            published package:{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              zentauri-components
            </code>{" "}
            or{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              zentauri-ui
            </code>
            . After the package name, pass that binary name (for example{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              zentauri-components init
            </code>
            ) so{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              npx
            </code>{" "}
            runs the CLI instead of a missing shell command. UI tokens for{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              add
            </code>{" "}
            come from{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              cli/registry.json
            </code>{" "}
            (
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              components
            </code>
            , plus{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              nameAliases
            </code>{" "}
            such as{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              button
            </code>{" "}
            →{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              buttons
            </code>
            ). For hook source only, use{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              add hook …
            </code>{" "}
            with names from the{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              hooks
            </code>{" "}
            array (generated from{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              tsup.config.ts
            </code>
            ). Run{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              init
            </code>{" "}
            once, then{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              add
            </code>{" "}
            for each UI area; the CLI copies that folder from the package tree{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              src/ui
            </code>{" "}
            under the path from{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              resolvedPaths.ui
            </code>{" "}
            (one subfolder per component), rewrites imports to your aliases,
            pulls hook dependencies, and creates{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              lib/utils
            </code>{" "}
            if missing.
          </p>

          <h3 className="mt-6 text-sm font-medium dark:text-slate-200 text-slate-900">
            Initialize components.json
          </h3>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            Creates{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              components.json
            </code>{" "}
            with default path aliases. The CLI walks up from the working
            directory to find this file for{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              add
            </code>
            .
          </p>
          <div className="mt-3 overflow-hidden rounded-xl border border-white/10">
            <Tabs defaultValue="npm" appearance="sky">
              <TabsListComponent />
              <TabsContentAnimated value="npm" animation="fade" className="m-0">
                <CodeHighlight
                  codeString={CLI_INIT_COMMANDS.npm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="pnpm"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={CLI_INIT_COMMANDS.pnpm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="yarn"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={CLI_INIT_COMMANDS.yarn}
                  language="bash"
                />
              </TabsContentAnimated>
            </Tabs>
          </div>

          <h3
            id="add-components"
            className="mt-6 scroll-mt-24 text-sm font-medium dark:text-slate-200 text-slate-900"
          >
            Add components (registry-driven)
          </h3>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            Pass one or more names from the registry (folder names under{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              src/ui
            </code>
            , chart folders such as{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              charts/area
            </code>
            , or a configured alias). Test files from the package are not
            copied. Chart entries copied into your repo still rely on{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              recharts
            </code>{" "}
            installed in the app (Step 2).
          </p>
          <div className="mt-3 overflow-hidden rounded-xl border border-white/10">
            <Tabs defaultValue="npm" appearance="sky">
              <TabsListComponent />
              <TabsContentAnimated value="npm" animation="fade" className="m-0">
                <CodeHighlight
                  codeString={CLI_ADD_COMMANDS.npm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="pnpm"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={CLI_ADD_COMMANDS.pnpm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="yarn"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={CLI_ADD_COMMANDS.yarn}
                  language="bash"
                />
              </TabsContentAnimated>
            </Tabs>
          </div>

          <h3 className="mt-6 text-sm font-medium dark:text-slate-200 text-slate-900">
            Add hooks only (optional)
          </h3>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            To vendor hook source without adding a UI folder, use{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              add hook
            </code>{" "}
            plus hook names from the registry (for example{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              useWindowSize
            </code>
            ). The CLI also copies transitive sibling-hook dependencies (for
            example{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              useMediaQuery
            </code>{" "}
            when you add{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              usePrefersReducedMotion
            </code>
            ). Hooks that import UI types still expect you to add the matching
            component or adjust imports.
          </p>
          <div className="mt-3 overflow-hidden rounded-xl border border-white/10">
            <Tabs defaultValue="npm" appearance="sky">
              <TabsListComponent />
              <TabsContentAnimated value="npm" animation="fade" className="m-0">
                <CodeHighlight
                  codeString={CLI_ADD_HOOK_COMMANDS.npm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="pnpm"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={CLI_ADD_HOOK_COMMANDS.pnpm}
                  language="bash"
                />
              </TabsContentAnimated>
              <TabsContentAnimated
                value="yarn"
                animation="fade"
                className="m-0"
              >
                <CodeHighlight
                  codeString={CLI_ADD_HOOK_COMMANDS.yarn}
                  language="bash"
                />
              </TabsContentAnimated>
            </Tabs>
          </div>

          <h3 className="mt-6 text-sm font-medium dark:text-slate-200 text-slate-900">
            If npx does not resolve the binary
          </h3>
          <div className="mt-2 overflow-hidden rounded-xl border border-white/10">
            <CodeHighlight codeString={CLI_NPX_PIN_SNIPPET} language="bash" />
          </div>

          <h3 className="mt-6 text-sm font-medium dark:text-slate-200 text-slate-900">
            Default components.json shape
          </h3>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            Edit{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              aliases
            </code>{" "}
            and{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              resolvedPaths
            </code>{" "}
            so they match your app&apos;s{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              tsconfig
            </code>{" "}
            paths and folder layout.
          </p>
          <div className="mt-2 overflow-hidden rounded-xl border border-white/10">
            <CodeHighlight
              codeString={COMPONENTS_JSON_SNIPPET}
              language="json"
            />
          </div>

          <h3 className="mt-6 text-sm font-medium dark:text-slate-200 text-slate-900">
            Tailwind after vendoring
          </h3>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            When you rely on copied files instead of the package under{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              node_modules
            </code>
            , point{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-cyan-200 text-slate-900">
              @source
            </code>{" "}
            at those paths (adjust relative segments to match where your{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              globals.css
            </code>{" "}
            lives). You can keep both package and local{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              @source
            </code>{" "}
            lines during a migration.
          </p>
          <div className="mt-2 overflow-hidden rounded-xl border border-white/10">
            <CodeHighlight
              codeString={VENDORED_GLOBALS_CSS_SNIPPET}
              language="css"
            />
          </div>

          <h3 className="mt-6 text-sm font-medium dark:text-slate-200 text-slate-900">
            Framework-aware Tailwind sources
          </h3>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            The CLI detects common React app frameworks during{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-white text-slate-900">
              init
            </code>{" "}
            and prints the closest{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs dark:text-cyan-200 text-slate-900">
              @source
            </code>{" "}
            path. Use these as starting points and adjust the relative path from
            the CSS file that imports Tailwind.
          </p>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {FRAMEWORK_SOURCE_SNIPPETS.map((snippet) => (
              <div
                className="overflow-hidden rounded-xl border border-white/10"
                key={snippet.label}
              >
                <div className="border-b border-white/10 bg-white/5 px-4 py-2 text-sm font-medium dark:text-slate-200 text-slate-900">
                  {snippet.label} · {snippet.file}
                </div>
                <CodeHighlight codeString={snippet.code} language="css" />
              </div>
            ))}
          </div>
        </Section>

        <Section>
          <p className="text-xs font-medium uppercase tracking-[0.2em] dark:text-slate-50 text-slate-900">
            Overriding theme colors
          </p>
          <h2 className="mt-2 text-xl font-semibold dark:text-white text-slate-900">
            Override theme colors
          </h2>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            You can override the theme colors by using the theme.colors object
            but be careful as it will override all the colors in your project if
            you are already using tailwind default colors like slate, red,
            yellow, amber, green, etc. Consider using a custom color palette for
            your brand theme.
          </p>
          <div className="mt-5 overflow-hidden rounded-xl border border-white/10">
            <CodeHighlight
              codeString={OVERRIDE_THEME_COLORS_SNIPPET}
              language="css"
            />
          </div>
        </Section>
        <Section>
          <p className="text-xs font-medium uppercase tracking-[0.2em] dark:text-slate-50 text-slate-900">
            Adding new themes
          </p>
          <h2 className="mt-2 text-xl font-semibold dark:text-white text-slate-900">
            Adding new themes colors
          </h2>
          <p className="mt-2 text-sm leading-6 dark:text-slate-400 text-slate-900">
            You can add new themes colors by adding a new theme mapper, passing
            the required variants like 100, 200, 500, 900 and removing the
            appearance prop from the component.
          </p>
          <div className="mt-5 overflow-hidden rounded-xl border border-white/10">
            <CodeHighlight
              codeString={ADD_NEW_THEMES_COLORS_SNIPPET}
              language="tsx"
            />
          </div>
        </Section>
      </div>
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
