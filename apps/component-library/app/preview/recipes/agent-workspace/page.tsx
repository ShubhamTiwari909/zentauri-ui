import type { Metadata } from "next";
import Link from "next/link";
import AgentWorkspace from "@zentauri-ui/zentauri-components/recipes/agent-workspace";
import recipes from "@zentauri-ui/zentauri-components/recipes.json";

import CodeHighlight from "@/components/CodeHighlight";
import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { SidebarLayout } from "@/components/sidebar/sidebar-layout";
import { sidebarComponentsData } from "@/components/sidebar/sidebar-data";
import { previewSeoMetadataBase } from "@/lib/preview-seo";

const recipe = recipes["agent-workspace"];

export const metadata: Metadata = {
  metadataBase: previewSeoMetadataBase,
  title: "Agent Workspace Recipe · Zentauri UI",
  description: recipe.description,
  alternates: {
    canonical: recipe.docsPath,
    types: { "text/markdown": `${recipe.docsPath}.md` },
  },
};

const components = [
  ["Sidebar", "sidebar"],
  ["Prompt Composer", "prompt-composer"],
  ["Conversation Thread", "conversation-thread"],
  ["Tool Approval Card", "tool-approval-card"],
  ["Source Citation", "source-citation"],
] as const;

export default function AgentWorkspaceRecipePage() {
  return (
    <SidebarLayout sideBarContent={sidebarComponentsData}>
      <PreviewPageShell>
        <Section variant="hero">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Agent Workspace
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 sm:text-base">
            Build a responsive workspace with an App Shell, a streaming
            conversation, human approval for tool calls, and cited sources.
          </p>
        </Section>
        <Section variant="themed-panel" className="min-w-0 space-y-4">
          <h2 className="text-2xl font-semibold">Order support</h2>
          <p className="max-w-2xl text-sm">
            Send a message about order ORD-1047. Follow the citation to the
            sample order record, then approve or deny the proposed delivery
            update. The reply and decision both use local demo data.
          </p>
          <PreviewCodeShowcase code={recipe.code}>
            <AgentWorkspace />
          </PreviewCodeShowcase>
        </Section>
        <Section variant="themed-panel" className="space-y-4">
          <h2 className="text-2xl font-semibold">Use this recipe</h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {components.map(([name, slug]) => (
              <li key={slug}>
                <Link
                  className="underline underline-offset-4"
                  href={`/preview/components/${slug}`}
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
          <p className="max-w-2xl text-sm">
            Replace the simulated reply and decision with your application’s
            stream and tool approval handlers. If you vendor the components,
            update the imports to your configured local aliases.
          </p>
          <CodeHighlight
            language="bash"
            codeString={`pnpm dlx @zentauri-ui/zentauri-components info agent-workspace --json

# Copy the component dependencies after initializing the CLI
pnpm dlx @zentauri-ui/zentauri-components add ${recipe.componentDependencies.join(" ")}`}
          />
        </Section>
      </PreviewPageShell>
    </SidebarLayout>
  );
}
