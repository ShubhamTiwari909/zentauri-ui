"use client";

import { useState } from "react";
import { UploadQueue } from "@zentauri-ui/zentauri-components/ui/upload-queue";
import { TreeView } from "@zentauri-ui/zentauri-components/ui/tree-view";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@zentauri-ui/zentauri-components/ui/breadcrumb";
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
} from "@zentauri-ui/zentauri-components/ui/context-menu";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

const folders = ["Design", "Reports", "Archive"];
const tree = folders.map((name) => ({ id: name, label: name }));
const samples = [
  { id: "brief", name: "Launch brief.pdf", folder: "Design" },
  { id: "logo", name: "Wordmark.svg", folder: "Design" },
  { id: "sales", name: "Weekly sales.csv", folder: "Reports" },
];

export default function FileManager() {
  const [folder, setFolder] = useState("Design");
  const [files, setFiles] =
    useState<((typeof samples)[number] & { previous?: string })[]>(samples);
  const current = files.filter((file) => file.folder === folder);

  function move(id: string, destination: string) {
    setFiles((items) =>
      items.map((file) =>
        file.id === id
          ? { ...file, previous: file.folder, folder: destination }
          : file,
      ),
    );
  }

  return (
    <div className="@container min-w-0 space-y-5 text-slate-950 dark:text-slate-50">
      <div className="grid min-w-0 gap-4 @min-[38rem]:grid-cols-[10rem_minmax(0,1fr)]">
        <div className="space-y-2">
          <h2 className="text-sm font-semibold">Folders</h2>
          <TreeView
            data={tree}
            selected={folder}
            onSelect={(node) => setFolder(node.id)}
            aria-label="Folders"
          />
        </div>
        <section className="min-w-0 space-y-3" aria-label="Folder contents">
          <Breadcrumb aria-label="Current folder">
            <BreadcrumbList>
              <BreadcrumbItem>Workspace</BreadcrumbItem>
              <BreadcrumbItem>
                <BreadcrumbSeparator />
              </BreadcrumbItem>
              <BreadcrumbItem>
                <BreadcrumbPage>{folder}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <p role="status" className="text-sm">
            {current.length === 0
              ? "This folder is empty."
              : `${current.length} ${current.length === 1 ? "file" : "files"}`}
          </p>
          <ul className="divide-y divide-current/15">
            {current.map((file) => (
              <li
                key={file.id}
                className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2"
              >
                <ContextMenu>
                  <ContextMenuTrigger>
                    <button
                      type="button"
                      className="min-w-0 flex-1 cursor-context-menu text-start text-sm wrap-anywhere"
                      title="Right-click or press Enter to move this file"
                      onClick={(event) => {
                        event.currentTarget.dispatchEvent(
                          new MouseEvent("contextmenu", {
                            bubbles: true,
                            cancelable: true,
                          }),
                        );
                      }}
                    >
                      {file.name}
                    </button>
                  </ContextMenuTrigger>
                  <ContextMenuContent>
                    {folders
                      .filter((name) => name !== folder)
                      .map((name) => (
                        <ContextMenuItem
                          key={name}
                          onSelect={() => move(file.id, name)}
                        >
                          Move to {name}
                        </ContextMenuItem>
                      ))}
                  </ContextMenuContent>
                </ContextMenu>
                <Button
                  size="sm"
                  appearance="outline"
                  aria-label={`${folder === "Archive" ? "Restore" : "Archive"} ${file.name}`}
                  onClick={() =>
                    move(
                      file.id,
                      folder === "Archive"
                        ? (file.previous ?? "Design")
                        : "Archive",
                    )
                  }
                >
                  {folder === "Archive" ? "Restore" : "Archive"}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <h2 className="text-sm font-semibold">Upload to {folder}</h2>
      <p className="text-sm">
        This demo keeps only file names in memory. Each file goes to the folder
        selected when you added it. Choose a file name to move it.
      </p>
      <UploadQueue
        upload={async (file, { id, signal, onProgress }) => {
          for (let i = 1; i <= 10; i++) {
            await new Promise((resolve) => setTimeout(resolve, 200));
            signal.throwIfAborted();
            onProgress(i * 10);
          }
          setFiles((items) => [...items, { id, name: file.name, folder }]);
        }}
      />
    </div>
  );
}
