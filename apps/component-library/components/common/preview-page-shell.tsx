import type { ReactNode } from "react";

import { ComponentDocNotes } from "@/components/preview/component-doc-notes";
import { PreviewInstallCommandBar } from "@/components/preview/install-command-bar";

const previewPageShellClassName =
  "zentauri-docs flex min-h-0 flex-1 flex-col bg-site-docs text-site-dark-ink";

const previewMainClassName =
  "flex min-h-0 w-full flex-1 flex-col gap-12 px-6 py-12 sm:px-10 lg:px-12";

type PreviewPageShellProps = {
  children: ReactNode;
  className?: string;
};

export function PreviewPageShell({
  children,
  className,
}: PreviewPageShellProps) {
  return (
    <div className={previewPageShellClassName}>
      <div className={className || previewMainClassName}>
        <PreviewInstallCommandBar />
        <ComponentDocNotes />
        {children}
      </div>
    </div>
  );
}
