import registry from "../../../packages/components/cli/registry.json";
import { searchExamples } from "../../../packages/components/cli/search-examples.mjs";
import {
  CLI_INIT_COMMANDS,
  FRAMER_MOTION_INSTALL_COMMANDS,
  INSTALL_COMMANDS,
  PEER_INSTALL_COMMANDS,
  RECHARTS_INSTALL_COMMANDS,
  TAILWIND_PACKAGE_SOURCE,
} from "@/lib/home-install-commands";
import { libraryGuideLinks } from "@/lib/library-guides";
import { getComponentProps } from "@/lib/props-data";
import {
  previewSeoMetadataBase,
  type PreviewSeoDocument,
} from "@/lib/preview-seo";
import {
  getPreviewSeo,
  listPreviewSeoDocuments,
} from "@/lib/preview-seo-registry";

type UsageExample = { code: string; packageImport?: string };
const usageExamples: Record<string, UsageExample | undefined> = searchExamples;
const componentPrefix = "/preview/components/";
const packageName = "@zentauri-ui/zentauri-components";
const summary =
  "Zentauri UI is an MIT-licensed React component library for Tailwind CSS v4. It provides TypeScript components, Motion Lab effects, hooks, and charts as package imports or vendored source.";

function siteUrl(path: string) {
  return new URL(path, previewSeoMetadataBase).href;
}

function fencedCode(language: string, code: string) {
  const longestFence = Math.max(
    0,
    ...Array.from(code.matchAll(/`+/g), (match) => match[0].length),
  );
  const fence = "`".repeat(Math.max(3, longestFence + 1));
  return `${fence}${language}\n${code}\n${fence}`;
}

function tableCell(text: string) {
  return text.replace(/[\\|]/g, "\\$&").replace(/\r?\n/g, " ");
}

function documentSections(doc: PreviewSeoDocument, depth: number) {
  const headings = "#".repeat(depth);
  const casesHeading = doc.useCasesSectionHeading ?? "Common use cases";
  return [
    ...doc.sections.flatMap(({ heading, body }) => {
      const content =
        body ||
        (heading === casesHeading
          ? doc.useCases.map((useCase) => `- ${useCase}`).join("\n")
          : "");
      return content ? [`${headings} ${heading}\n\n${content}`] : [];
    }),
    ...(doc.faqs.length
      ? [
          `${headings} ${doc.headings.h2.at(-1) ?? "FAQ"}\n\n${doc.faqs.map(({ question, answer }) => `**${question}**\n\n${answer}`).join("\n\n")}`,
        ]
      : []),
  ];
}

const componentDocs = new Map(
  listPreviewSeoDocuments().flatMap((doc) => {
    if (doc.canonicalPath === "/preview/typography")
      return [["typography", doc] as const];
    if (!doc.canonicalPath.startsWith(componentPrefix)) return [];
    const slug = doc.canonicalPath.slice(componentPrefix.length);
    return [[slug, doc] as const];
  }),
);

const componentAliases = new Map(
  Object.entries(registry.nameAliases).filter(([, slug]) =>
    componentDocs.has(slug),
  ),
);

export function componentMarkdownParams() {
  return [...componentDocs.keys(), ...componentAliases.keys()].map((slug) => ({
    markdown: `${slug}.md`,
  }));
}

function renderComponentMarkdown(
  slug: string,
  doc: PreviewSeoDocument,
  headingLevel = 1,
) {
  const usage = usageExamples[slug];
  const hasStaticEntry = registry.uiComponents.includes(slug);
  const hasAnimatedEntry = registry.animatedComponents.includes(slug);
  const packageImport =
    usage?.packageImport ??
    `${packageName}/ui/${slug}${hasStaticEntry ? "" : "/animated"}`;
  const peers = (registry.peerHints as Record<string, string[]>)[slug] ?? [];
  const props = getComponentProps(slug);
  const heading = "#".repeat(headingLevel);
  const section = `${heading}#`;
  const example = usage?.code;

  const installation = [
    `- Import from \`${packageImport}\` after [setting up Zentauri UI](${siteUrl("/preview/installation.md")}).`,
    ...(hasStaticEntry && hasAnimatedEntry
      ? [`- Animated entry: \`${packageImport}/animated\`.`]
      : []),
    ...(hasStaticEntry || hasAnimatedEntry
      ? [
          `- Vendor the source: \`pnpm dlx ${packageName} add ${hasStaticEntry ? "" : "--animated "}${slug}\`.`,
        ]
      : []),
    `- Inspect the CLI entry: \`pnpm dlx ${packageName} info ${slug} --json\`.`,
    ...(peers.length
      ? [
          `- Package peers for this component or its optional features: \`${peers.join("\`, \`")}\`.`,
        ]
      : []),
  ];

  const propTables =
    props?.subcomponents.map((subcomponent) => {
      const rows = subcomponent.props.map((prop) => {
        const cells = [
          `\`${prop.name}\``,
          `\`${prop.type}\``,
          prop.required ? "Yes" : "No",
          prop.default ? `\`${prop.default}\`` : "—",
          [
            prop.description,
            prop.options?.length
              ? `Values: ${prop.options.map((option) => `\`${option}\``).join(", ")}.`
              : "",
            prop.deprecated ? "Deprecated." : "",
          ]
            .filter(Boolean)
            .join(" ") || "—",
        ];
        return `| ${cells.map(tableCell).join(" | ")} |`;
      });

      return [
        `${section}# ${subcomponent.displayName} (${subcomponent.source})`,
        `Props type: \`${subcomponent.propsType}\``,
        [
          "| Prop | Type | Required | Default | Description |",
          "| --- | --- | --- | --- | --- |",
          ...rows,
        ].join("\n"),
      ].join("\n\n");
    }) ?? [];

  return [
    `${heading} ${doc.title}`,
    doc.intro,
    `[Interactive documentation](${siteUrl(doc.canonicalPath)})`,
    `${section} Installation\n\n${installation.join("\n")}`,
    ...(example ? [`${section} Example\n\n${fencedCode("tsx", example)}`] : []),
    ...(doc.tutorial?.length
      ? [
          `${section} Use it in a React project\n\n${doc.tutorial.map((step, i) => `${i + 1}. ${step}`).join("\n")}`,
        ]
      : []),
    ...documentSections(doc, headingLevel + 1),
    ...(propTables.length ? [`${section} Props`, ...propTables] : []),
  ].join("\n\n");
}

export function getComponentMarkdown(markdown: string) {
  if (!markdown.endsWith(".md")) return undefined;
  const requestedSlug = markdown.slice(0, -3);
  const slug = componentAliases.get(requestedSlug) ?? requestedSlug;
  const doc = componentDocs.get(slug);
  if (doc) {
    return {
      body: renderComponentMarkdown(slug, doc),
      canonicalPath: doc.canonicalPath,
    };
  }
}

export function renderInstallationMarkdown(headingLevel = 1) {
  const heading = "#".repeat(headingLevel);
  const doc = getPreviewSeo("installation");
  return [
    `${heading} Install Zentauri UI`,
    `Use React 19 and a Tailwind CSS v4 project. See the [installation guide](${siteUrl(doc.canonicalPath)}) for framework setup and theme overrides.`,
    `${heading}# Install the npm package`,
    fencedCode(
      "sh",
      [INSTALL_COMMANDS.npm, PEER_INSTALL_COMMANDS.npm].join("\n"),
    ),
    "Add the following to your global stylesheet. Adjust the relative source path to match the location of the stylesheet.",
    fencedCode("css", TAILWIND_PACKAGE_SOURCE),
    `Install optional dependencies as needed. Use \`${FRAMER_MOTION_INSTALL_COMMANDS.npm}\` for Framer Motion entries and \`${RECHARTS_INSTALL_COMMANDS.npm}\` for charts.`,
    `${heading}# Explore or vendor source with the CLI`,
    fencedCode(
      "sh",
      [
        `pnpm dlx ${packageName} search "add a loading button" --json`,
        `pnpm dlx ${packageName} info buttons --json`,
        CLI_INIT_COMMANDS.pnpm,
        `pnpm dlx ${packageName} add buttons`,
      ].join("\n"),
    ),
    "Import vendored components from the alias configured by the CLI. If your UI source files are outside Tailwind's scan scope, add their directory with an `@source` directive.",
    ...documentSections(doc, headingLevel + 1),
  ].join("\n\n");
}

export function renderLlmsIndex() {
  const groups = new Map<string, string[]>();
  for (const [slug, doc] of componentDocs) {
    const category = doc.category ?? "Components";
    const links = groups.get(category) ?? [];
    links.push(
      `- [${doc.title}](${siteUrl(`${componentPrefix}${slug}.md`)}): ${doc.description}`,
    );
    groups.set(category, links);
  }

  return [
    "# Zentauri UI",
    `> ${summary}`,
    'Use the Markdown pages for install commands, import paths, examples, and prop tables. Search the CLI catalog by task with `pnpm dlx @zentauri-ui/zentauri-components search "your task" --json`.',
    [
      "## Getting started",
      `- [Installation](${siteUrl("/preview/installation.md")}): npm package, Tailwind CSS v4 scanning, optional peers, and source vendoring.`,
      `- [CLI registry](${siteUrl("/registry.json")}): Machine-readable list of addable components, hooks, charts, and animations.`,
      `- [Complete component reference](${siteUrl("/llms-full.txt")}): Installation, examples, and prop tables in one file.`,
    ].join("\n"),
    ...Array.from(groups)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([category, links]) =>
        [`## ${category}`, ...links.sort()].join("\n"),
      ),
    [
      "## Related documentation",
      ...libraryGuideLinks.map(
        ({ label, href, description }) =>
          `- [${label}](${siteUrl(href)}): ${description}`,
      ),
      ...(["hooks", "charts", "animations", "tokens"] as const).map((slug) => {
        const doc = getPreviewSeo(slug);
        return `- [${doc.headings.h1}](${siteUrl(doc.canonicalPath)}): ${doc.description}`;
      }),
    ].join("\n"),
  ].join("\n\n");
}

export function renderLlmsFull() {
  return [
    "# Zentauri UI documentation",
    summary,
    renderInstallationMarkdown(2),
    ...Array.from(componentDocs)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([slug, doc]) => renderComponentMarkdown(slug, doc, 2)),
  ].join("\n\n");
}

export function agentDocsResponse(body: string, canonicalPath?: string) {
  const links = [`<${siteUrl("/llms.txt")}>; rel="describedby"`];
  if (canonicalPath) links.push(`<${siteUrl(canonicalPath)}>; rel="canonical"`);
  return new Response(`${body}\n`, {
    headers: {
      "Content-Type": `${canonicalPath ? "text/markdown" : "text/plain"}; charset=utf-8`,
      Link: links.join(", "),
    },
  });
}
