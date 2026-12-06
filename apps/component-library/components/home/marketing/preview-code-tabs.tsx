"use client";

import { useState } from "react";

import { Tabs } from "@zentauri-ui/zentauri-components/ui/tabs";
import { TabsContentAnimated } from "@zentauri-ui/zentauri-components/ui/tabs/animated";
import {
  TabsList,
  TabsTrigger,
} from "@zentauri-ui/zentauri-components/ui/tabs";
import type { ReactNode } from "react";
import CodeHighlight from "@/components/CodeHighlight";
import content from "../home-content.module.css";

type PreviewCodeTabsProps = {
  preview: ReactNode;
  code: string;
};

export function PreviewCodeTabs({ preview, code }: PreviewCodeTabsProps) {
  const [tab, setTab] = useState("preview");

  return (
    <Tabs
      value={tab}
      defaultValue="preview"
      onValueChange={setTab}
      className={content.tabbed}
      variant="pills"
      size="md"
      appearance="sky"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <TabsList>
          <TabsTrigger value="preview" disabled={false}>
            Preview
          </TabsTrigger>
          <TabsTrigger value="code" disabled={false}>
            Code
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContentAnimated value="preview" animation="fade" className="m-0">
        <div className={content.demo}>{preview}</div>
      </TabsContentAnimated>
      <TabsContentAnimated value="code" animation="fade" className="m-0">
        <div className={content.codePanel}>
          <CodeHighlight codeString={code} language="typescript" />
        </div>
      </TabsContentAnimated>
    </Tabs>
  );
}
