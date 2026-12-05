"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

const COMPONENT_PREVIEW_PREFIX = "/preview/components/";
const ANIMATED_ONLY_COMPONENTS = new Set(["spinner"]);

function getComponentSlug(pathname: string): string | undefined {
  if (!pathname.startsWith(COMPONENT_PREVIEW_PREFIX)) {
    return undefined;
  }
  const slug = pathname.slice(COMPONENT_PREVIEW_PREFIX.length).split("/")[0];
  return slug || undefined;
}

export function PreviewInstallCommandBar() {
  const pathname = usePathname();
  const slug = getComponentSlug(pathname ?? "");
  const [copied, setCopied] = useState(false);

  const command = slug
    ? `npx zentauri-ui add ${
        ANIMATED_ONLY_COMPONENTS.has(slug) ? "--animated " : ""
      }${slug}`
    : undefined;

  if (!command) {
    return null;
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="rounded-lg border border-site-dark-line bg-site-docs-panel px-4 py-3 sm:flex sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase text-site-accent">
          Add this component
        </p>
        <code className="mt-1 block overflow-x-auto whitespace-nowrap rounded-lg border border-site-dark-line bg-site-dark px-3 py-2 text-sm text-site-dark-ink">
          {command}
        </code>
      </div>
      <Button
        className="mt-3 w-full shrink-0 bg-site-accent text-site-accent-ink hover:bg-site-accent hover:brightness-110 sm:mt-0 sm:w-auto"
        size="sm"
        type="button"
        onClick={handleCopy}
      >
        {copied ? "Copied" : "Copy command"}
      </Button>
    </section>
  );
}
