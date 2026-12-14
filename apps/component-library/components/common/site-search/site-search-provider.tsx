"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";

import { registerSearchZentauriDocs } from "@/lib/webmcp/search-zentauri-docs";

import { SiteSearchContext } from "./site-search-context";
import { SiteSearchModal } from "./site-search-modal";

export function SiteSearchProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const value = useMemo(() => ({ open, setOpen }), [open]);

  useEffect(() => registerSearchZentauriDocs(), []);

  return (
    <SiteSearchContext.Provider value={value}>
      {children}
      <SiteSearchModal open={open} onOpenChange={setOpen} />
    </SiteSearchContext.Provider>
  );
}
