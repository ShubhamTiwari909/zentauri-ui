"use client";

import { useId, useRef, useState } from "react";
import { useMediaQuery } from "@zentauri-ui/zentauri-components/hooks/useMediaQuery";
import { useSelection } from "@zentauri-ui/zentauri-components/hooks/useSelection";
import { Checkbox } from "@zentauri-ui/zentauri-components/ui/checkbox";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@zentauri-ui/zentauri-components/ui/drawer";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanels,
} from "@zentauri-ui/zentauri-components/ui/resizable-panels";

const messages = [
  {
    id: "129",
    from: "Mira Chen",
    subject: "Replacement arrived",
    body: "The replacement arrived this morning. Thanks for following up.",
    unread: true,
  },
  {
    id: "128",
    from: "Sam Patel",
    subject: "Update delivery address",
    body: "Can you ship the remaining items to the address on my last invoice?",
    unread: true,
  },
  {
    id: "127",
    from: "Ren Watanabe",
    subject: "Receipt for November",
    body: "I found the receipt in my account. You can close this ticket.",
    unread: false,
  },
];

export default function Inbox() {
  const id = useId();
  const isDesktop = useMediaQuery("(min-width: 800px)");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [read, setRead] = useState<readonly string[]>([]);
  const [active, setActive] = useState(messages[0]?.id);
  const [mobileOpen, setMobileOpen] = useState(false);
  const triggers = useRef(new Map<string, HTMLButtonElement>());
  const filter = useRef<HTMLButtonElement>(null);
  const visible = messages.filter(
    (message) => !unreadOnly || (message.unread && !read.includes(message.id)),
  );
  const extendSelection = useRef(false);
  const selection = useSelection({ ids: visible.map((message) => message.id) });
  const detail = visible.find((message) => message.id === active) ?? visible[0];
  const tabStop = detail?.id ?? visible[0]?.id;

  function closeDrawer(open: boolean) {
    setMobileOpen(open);
    if (!open)
      requestAnimationFrame(() =>
        (triggers.current.get(active ?? "") ?? filter.current)?.focus(),
      );
  }

  const list = (
    <div className="grid gap-3 p-3">
      <div className="flex flex-wrap items-center gap-3">
        <button
          ref={filter}
          type="button"
          aria-pressed={unreadOnly}
          className="rounded-md border border-current/20 px-2 py-1 text-sm"
          onClick={() => {
            setUnreadOnly(!unreadOnly);
            selection.clear();
          }}
        >
          Unread only
        </button>
        <Checkbox
          aria-label="Select visible messages"
          checked={selection.allSelected}
          indeterminate={selection.isIndeterminate}
          onCheckedChange={selection.toggleAll}
        />
        <button
          type="button"
          disabled={!selection.selectedIds.length}
          className="rounded-md border border-current/20 px-2 py-1 text-sm disabled:opacity-50"
          onClick={() => {
            setRead([...new Set([...read, ...selection.selectedIds])]);
            selection.clear();
            filter.current?.focus();
          }}
        >
          Mark selected read
        </button>
      </div>
      {visible.length ? (
        <ul aria-label="Messages" className="grid gap-1">
          {visible.map((message, index) => (
            <li key={message.id} className="flex min-w-0 items-center gap-2">
              <Checkbox
                aria-label={`Select ${message.subject}`}
                checked={selection.isSelected(message.id)}
                onClickCapture={(event) => {
                  extendSelection.current = event.shiftKey;
                }}
                onCheckedChange={() => {
                  const extend = extendSelection.current;
                  extendSelection.current = false;
                  selection.toggle(message.id, extend);
                }}
              />
              <button
                type="button"
                ref={(node) => {
                  if (node) triggers.current.set(message.id, node);
                  else triggers.current.delete(message.id);
                }}
                aria-current={message.id === detail?.id ? "true" : undefined}
                tabIndex={message.id === tabStop ? 0 : -1}
                className="grid min-w-0 flex-1 gap-1 rounded-md px-2 py-2 text-start text-sm hover:bg-current/5 aria-current:bg-current/10"
                onClick={() => {
                  setActive(message.id);
                  if (!isDesktop) setMobileOpen(true);
                }}
                onKeyDown={(event) => {
                  const next =
                    event.key === "ArrowDown"
                      ? index + 1
                      : event.key === "ArrowUp"
                        ? index - 1
                        : undefined;
                  if (next === undefined) return;
                  event.preventDefault();
                  const target = visible[next];
                  if (!target) return;
                  setActive(target.id);
                  triggers.current.get(target.id)?.focus();
                }}
              >
                <span className="truncate font-medium">
                  {message.subject}
                  {message.unread && !read.includes(message.id)
                    ? " · Unread"
                    : ""}
                </span>
                <span className="text-xs opacity-75">{message.from}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm">You’re caught up.</p>
      )}
    </div>
  );

  return (
    <div className="overflow-hidden rounded-xl border border-current/15">
      {isDesktop ? (
        <ResizablePanels defaultSizes={[44, 56]} className="min-h-64">
          <ResizablePanel id={`${id}-inbox`} minSize={38}>
            {list}
          </ResizablePanel>
          <ResizableHandle aria-label="Resize inbox and detail" />
          <ResizablePanel id={`${id}-detail`} minSize={30}>
            <article aria-label="Message detail" className="space-y-2 p-5">
              <h3 className="font-semibold">
                {detail?.subject ?? "No message selected"}
              </h3>
              {detail && (
                <>
                  <p className="text-sm opacity-75">{detail.from}</p>
                  <p className="text-sm">{detail.body}</p>
                </>
              )}
            </article>
          </ResizablePanel>
        </ResizablePanels>
      ) : (
        <>
          {list}
          <Drawer open={mobileOpen && !!detail} onOpenChange={closeDrawer}>
            <DrawerContent side="bottom">
              <DrawerHeader>
                <DrawerTitle>{detail?.subject}</DrawerTitle>
              </DrawerHeader>
              <DrawerBody>
                <p className="mb-2 text-sm opacity-75">{detail?.from}</p>
                <p>{detail?.body}</p>
              </DrawerBody>
              <DrawerClose className="m-4" aria-label="Close message">
                Close
              </DrawerClose>
            </DrawerContent>
          </Drawer>
        </>
      )}
    </div>
  );
}
