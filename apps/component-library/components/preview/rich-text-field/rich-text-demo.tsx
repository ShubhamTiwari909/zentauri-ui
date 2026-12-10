"use client";

import { LuChevronDown } from "react-icons/lu";
import { useState } from "react";
import CodeHighlight from "@/components/CodeHighlight";
import {
  RichTextField,
  type RichTextValue,
} from "@zentauri-ui/zentauri-components/ui/rich-text-field";
import { RichTextContent } from "@zentauri-ui/zentauri-components/ui/rich-text-field/content";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useTabs,
} from "@zentauri-ui/zentauri-components/ui/tabs";

const initialDescription: RichTextValue = {
  version: 1,
  document: {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Keep dashboard filters when users return from a detail page.",
          },
        ],
      },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Measure the cache hit rate " },
          { type: "inlineMath", attrs: { latex: "r = h / n" } },
          { type: "text", text: " across repeat visits." },
        ],
      },
      { type: "blockMath", attrs: { latex: "r = \\frac{h}{h + m}" } },
      {
        type: "codeBlock",
        attrs: { language: "typescript" },
        content: [
          {
            type: "text",
            text: "const hitRate = (hits: number, misses: number) => hits / (hits + misses);",
          },
        ],
      },
      {
        type: "heading",
        attrs: { level: 3 },
        content: [{ type: "text", text: "Acceptance criteria" }],
      },
      {
        type: "bulletList",
        content: [
          {
            type: "listItem",
            content: [
              {
                type: "paragraph",
                content: [
                  {
                    type: "text",
                    text: "Restore filters and sorting from the URL.",
                  },
                ],
              },
            ],
          },
          {
            type: "listItem",
            content: [
              {
                type: "paragraph",
                content: [
                  {
                    type: "text",
                    text: "Keep the selected view after refreshing.",
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
};

export function RichTextDemo() {
  return (
    <Tabs defaultValue="edit" variant="underline" className="min-w-0">
      <TabsList className="w-full">
        <TabsTrigger value="edit">Edit</TabsTrigger>
        <TabsTrigger value="preview">Preview</TabsTrigger>
        <TabsTrigger value="json">JSON</TabsTrigger>
      </TabsList>
      <div data-preview-demo>
        <RichTextPanels />
      </div>
    </Tabs>
  );
}

function RichTextPanels() {
  const { value: tab, tabTriggerId, tabPanelId } = useTabs();
  const [value, setValue] = useState(initialDescription);
  const [toolbar, setToolbar] = useState<"compact" | "full">("full");

  return (
    <>
      <div
        id={tabPanelId("edit")}
        role="tabpanel"
        aria-labelledby={tabTriggerId("edit")}
        hidden={tab !== "edit"}
        className="mt-4 space-y-4"
      >
        <label className="flex items-center gap-3 text-sm font-medium">
          Toolbar
          <span className="relative inline-flex">
            <select
              className="rounded-md border border-slate-300 bg-white appearance-none ps-3 pe-9 py-1.5 focus-visible:outline-2 dark:border-slate-700 dark:bg-slate-900"
              value={toolbar}
              onChange={(event) =>
                setToolbar(
                  event.target.value === "compact" ? "compact" : "full",
                )
              }
            >
              <option value="full">Full</option>
              <option value="compact">Compact</option>
            </select>
            <LuChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute end-3 top-1/2 size-3.5 -translate-y-1/2"
            />
          </span>
        </label>
        <RichTextField
          label="Description"
          value={value}
          onValueChange={setValue}
          toolbar={toolbar}
          placeholder="Describe the issue…"
        />
      </div>
      <TabsContent value="preview" className="pt-3" tabIndex={0}>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
          <RichTextContent value={value} />
        </div>
      </TabsContent>
      <TabsContent value="json" className="min-w-0 pt-3" tabIndex={0}>
        <CodeHighlight
          language="json"
          codeString={JSON.stringify(value, null, 2)}
        />
      </TabsContent>
    </>
  );
}
