"use client";

import { FiCode } from "react-icons/fi";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@zentauri-ui/zentauri-components/ui/drawer";
import { codeSnippets } from "@/components/dashboard/lib/code-snippets";
import { CodeHighlight } from "./code-highlight";

export function CodeDrawer() {
  return (
    <Drawer>
      <DrawerTrigger
        appearance="glass"
        aria-haspopup="dialog"
        className="min-h-11 items-center gap-2 rounded-md text-sm font-medium transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 dark:hover:bg-slate-800"
      >
        <FiCode aria-hidden />
        View code
      </DrawerTrigger>
      <DrawerContent
        side="right"
        size="xl"
        appearance="default"
        className="max-w-full"
      >
        <DrawerClose className="min-h-10 min-w-10 focus-visible:outline-2 focus-visible:outline-offset-2" />
        <DrawerHeader className="pe-10">
          <DrawerTitle>Dashboard starter code</DrawerTitle>
          <p className="text-sm opacity-85">
            Copy these files into a Next.js + Tailwind v4 app to try the
            dashboard layout and theme tokens.
          </p>
        </DrawerHeader>
        <DrawerBody className="min-h-0 space-y-6 overflow-y-auto">
          {codeSnippets.map((snippet) => (
            <CodeHighlight
              key={snippet.id}
              title={snippet.title}
              description={snippet.description}
              codeString={snippet.code}
              language={snippet.lang ?? "typescript"}
            />
          ))}
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
