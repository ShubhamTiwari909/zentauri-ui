import Link from "next/link";
import {
  FiCode,
  FiLayers,
  FiTerminal,
  FiCpu,
  FiPackage,
  FiExternalLink,
} from "react-icons/fi";

import { CLI_INIT_COMMANDS } from "@/lib/home-install-commands";

import { SectionShell } from "./section-shell";
import content from "../home-content.module.css";

const DX_ITEMS = [
  {
    icon: FiLayers,
    title: "Next.js App Router friendly",
    body: "Docs and previews follow patterns that drop into `app/` routes without extra wrappers.",
    href: "/preview/installation",
  },
  {
    icon: FiCode,
    title: "Typed variant APIs",
    body: "CVA-backed appearances and sizes stay consistent across components.",
    href: "/preview/components/buttons",
  },
  {
    icon: FiPackage,
    title: "Modular import paths",
    body: "Import from `@zentauri-ui/zentauri-components/ui/<family>` to keep bundles lean.",
    href: "/preview/components",
  },
  {
    icon: FiTerminal,
    title: "CLI init & add",
    body: `Bootstrap or extend a project with ${CLI_INIT_COMMANDS.pnpm} and scoped adds.`,
    href: "/preview/installation",
  },
  {
    icon: FiCpu,
    title: "Hooks alongside UI",
    body: "Use the same package for primitives and browser utilities with matching docs.",
    href: "/preview/hooks",
  },
] as const;

export function HomeDxSection() {
  return (
    <SectionShell
      title="DX that stays out of your way"
      lead="Familiar tooling, predictable exports, and previews that mirror what you import in production."
    >
      <div className={content.ruledList}>
        {DX_ITEMS.map(({ icon: Icon, title, body, href }) => (
          <Link key={title} href={href}>
            <Icon aria-hidden />
            <div>
              <h3 className="flex items-center gap-2 font-semibold">
                {title}
                <FiExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
              </h3>
              <p className="mt-1 text-sm leading-6">{body}</p>
            </div>
          </Link>
        ))}
      </div>
    </SectionShell>
  );
}
