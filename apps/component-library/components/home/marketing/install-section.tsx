"use client";

import Link from "next/link";
import { useState } from "react";

import CodeHighlight from "@/components/CodeHighlight";
import TabsListComponent from "@/components/preview/installation/tabs-list";
import {
  CLI_INIT_COMMANDS,
  INSTALL_COMMANDS,
  type PackageManager,
} from "@/lib/home-install-commands";
import { Tabs } from "@zentauri-ui/zentauri-components/ui/tabs";
import { TabsContentAnimated } from "@zentauri-ui/zentauri-components/ui/tabs/animated";

import { SectionShell } from "./section-shell";
import content from "../home-content.module.css";

export function HomeInstallSection() {
  const [packageManager, setPackageManager] = useState<PackageManager>("npm");

  return (
    <SectionShell
      id="install"
      title="Install Zentauri UI"
      lead="Choose your package manager and copy the install command. The CLI is available for adding source files to your project."
    >
      <div className={content.panel}>
        <Tabs
          value={packageManager}
          onValueChange={(value: string) =>
            setPackageManager(value as PackageManager)
          }
          className={content.tabbed}
          variant="pills"
          size="md"
          appearance="sky"
        >
          <TabsListComponent />
          {(["npm", "pnpm", "yarn"] as const).map((manager) => (
            <TabsContentAnimated
              key={manager}
              value={manager}
              animation="fade"
              className="m-0"
            >
              <div className={content.installGrid}>
                <div className="min-w-0">
                  <h3 className="my-3 font-semibold">Install the package</h3>
                  <div className={content.codePanel}>
                    <CodeHighlight
                      codeString={INSTALL_COMMANDS[manager]}
                      language="bash"
                    />
                  </div>
                </div>
                <div className="min-w-0">
                  <h3 className="my-3 font-semibold">Initialize the CLI</h3>
                  <div className={content.codePanel}>
                    <CodeHighlight
                      codeString={CLI_INIT_COMMANDS[manager]}
                      language="bash"
                    />
                  </div>
                </div>
              </div>
            </TabsContentAnimated>
          ))}
        </Tabs>
        <Link
          href="/preview/installation#add-components"
          className="mt-4 inline-block text-sm font-medium text-site-accent-text underline underline-offset-4"
        >
          View component add commands
        </Link>
      </div>
    </SectionShell>
  );
}
