import { CloudPanel } from "./components/cloud/Cloud";
import { BRAND } from "@motion-studio/core";
import { useCallback, useRef } from "react";
import { Canvas } from "./components/Canvas";
import { ExportPanel } from "./components/ExportPanel";
import { Inspector } from "./components/Inspector";
import { LayerMenu } from "./components/LayerMenu";
import { LibraryPanel } from "./components/LibraryPanel";
import { LayersPanel } from "./components/LayersPanel";
import { Timeline } from "./components/Timeline";
import { TopBar } from "./components/TopBar";
import { useGlobalShortcuts } from "./shortcuts";
import { useDocumentStore } from "./state/document-store";
import { openFile } from "./state/persistence";
import { useSessionStore } from "./state/session-store";

export function App() {
  const opened = useDocumentStore((state) => state.openCount);
  const fileName = useDocumentStore((state) => state.fileName);
  const project = useDocumentStore((state) => state.project);
  const loadError = useDocumentStore((state) => state.loadError);
  const exportOpen = useSessionStore((state) => state.exportOpen);
  const libraryOpen = useSessionStore((state) => state.libraryOpen);
  const fileInput = useRef<HTMLInputElement>(null);
  const openFilePicker = useCallback(() => fileInput.current?.click(), []);
  useGlobalShortcuts(openFilePicker);

  if (!project) {
    return (
      <main className="grid h-full place-items-center p-8">
        <div className="max-w-lg rounded-control border border-rule bg-raised p-6">
          <h1 className="text-base font-semibold">This project couldn't be opened</h1>
          <p className="mt-2">{loadError?.message ?? "The project file is missing."}</p>
          <ul className="mt-3 list-disc pl-5 font-mono text-label text-ink-soft">
            {(loadError?.issues ?? []).slice(0, 5).map((issue, index) => (
              <li key={index}>
                {issue.path.join(".")}: {issue.message}
              </li>
            ))}
          </ul>
        </div>
      </main>
    );
  }

  return (
    <>
      {/* The editor fills the window and never scrolls as a page: panels scroll inside
          themselves, and anything that strays past the edge is clipped, not scrolled to. */}
      <div className="relative grid h-full min-h-0 grid-cols-[17rem_minmax(0,1fr)_18rem] grid-rows-[3rem_minmax(0,1fr)_17rem] overflow-clip max-[63.99rem]:hidden">
        <h1 className="sr-only">
          {BRAND.name} editor: {project.project.name}
        </h1>
        <div className="col-span-3">
          <TopBar fileName={fileName} />
        </div>
        <LayersPanel project={project} />
        <Canvas project={project} />
        <Inspector project={project} />
        <div className="col-span-3 min-h-0">
          <Timeline project={project} />
        </div>
        <LayerMenu />
        {/* Out of grid flow: an absolutely placed sheet over the canvas, inspector and timeline. */}
        {exportOpen && (
          <div className="absolute top-12 right-0 bottom-0 left-68 z-20">
            <ExportPanel project={project} />
          </div>
        )}
        {libraryOpen && (
          <div className="absolute top-12 bottom-0 left-0 z-20">
            {import.meta.env.VITE_STUDIO_CLOUD === "true" ? (
              <CloudPanel key={opened} />
            ) : (
              <LibraryPanel />
            )}
          </div>
        )}
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void openFile(file);
            event.target.value = "";
          }}
        />
      </div>
      <main className="hidden h-full place-items-center p-8 text-center max-[63.99rem]:grid">
        <div className="max-w-xs">
          <h1 className="font-semibold">{BRAND.name} needs a wider window</h1>
          <p className="mt-2 text-ink-soft">
            The editor works from 1024 px wide. Open it on a laptop or desktop, or widen this
            window.
          </p>
        </div>
      </main>
    </>
  );
}
