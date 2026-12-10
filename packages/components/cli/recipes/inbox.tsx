"use client";

import { useId, useRef, useState } from "react";
import { LuCheckCheck, LuChevronRight, LuInbox } from "react-icons/lu";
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
    initials: "MC",
    time: "10:42 AM",
    color:
      "bg-violet-100 text-violet-800 dark:bg-violet-400/15 dark:text-violet-200",
    subject: "Replacement arrived",
    body: "The replacement arrived this morning. Thanks for following up.",
    unread: true,
  },
  {
    id: "128",
    from: "Sam Patel",
    initials: "SP",
    time: "9:16 AM",
    color: "bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-200",
    subject: "Update delivery address",
    body: "Can you ship the remaining items to the address on my last invoice?",
    unread: true,
  },
  {
    id: "127",
    from: "Ren Watanabe",
    initials: "RW",
    time: "Yesterday",
    color:
      "bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200",
    subject: "Receipt for November",
    body: "I found the receipt in my account. You can close this ticket.",
    unread: false,
  },
];

function SenderAvatar({ message }: { message: (typeof messages)[number] }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold ${message.color}`}
    >
      {message.initials}
    </span>
  );
}

function MessageBody({ message }: { message: (typeof messages)[number] }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/5 sm:p-5">
      <div className="flex items-center gap-3">
        <SenderAvatar message={message} />
        <div className="min-w-0">
          <p className="text-sm font-semibold">{message.from}</p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {message.time}
          </p>
        </div>
      </div>
      <p className="mt-5 max-w-prose text-sm leading-6 text-slate-700 dark:text-slate-200">
        {message.body}
      </p>
    </div>
  );
}

export default function Inbox() {
  const id = useId();
  const isDesktop = useMediaQuery("(min-width: 800px)");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [read, setRead] = useState<readonly string[]>([]);
  const [active, setActive] = useState(messages[0]?.id);
  const [mobileOpen, setMobileOpen] = useState(false);
  const triggers = useRef(new Map<string, HTMLButtonElement>());
  const filter = useRef<HTMLButtonElement>(null);
  const unread = messages.filter(
    (message) => message.unread && !read.includes(message.id),
  );
  const visible = unreadOnly ? unread : messages;
  const extendSelection = useRef(false);
  const selection = useSelection({ ids: visible.map((message) => message.id) });
  const detail = visible.find((message) => message.id === active) ?? visible[0];

  function chooseFilter(next: boolean) {
    setUnreadOnly(next);
    selection.clear();
  }

  function closeDrawer(open: boolean) {
    setMobileOpen(open);
    if (!open)
      requestAnimationFrame(() =>
        (triggers.current.get(active ?? "") ?? filter.current)?.focus(),
      );
  }

  const list = (
    <div className="min-w-0 bg-white dark:bg-slate-950">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 dark:border-white/10">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
          <Checkbox
            aria-label="Select visible messages"
            disabled={!visible.length}
            checked={selection.allSelected}
            indeterminate={selection.isIndeterminate}
            onCheckedChange={selection.toggleAll}
          />
          <span role="status">
            {selection.selectedIds.length
              ? `${selection.selectedIds.length} selected`
              : `${visible.length} messages`}
          </span>
        </div>
        {!!selection.selectedIds.length && (
          <button
            type="button"
            className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-indigo-700 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-indigo-200 dark:hover:bg-indigo-400/15"
            onClick={() => {
              setRead([...new Set([...read, ...selection.selectedIds])]);
              selection.clear();
              filter.current?.focus();
            }}
          >
            <LuCheckCheck aria-hidden="true" className="size-4" />
            Mark selected read
          </button>
        )}
      </div>
      {visible.length ? (
        <ul aria-label="Messages" className="grid gap-1 p-2">
          {visible.map((message, index) => {
            const isUnread = message.unread && !read.includes(message.id);
            const selected = message.id === detail?.id;
            return (
              <li
                key={message.id}
                data-current={selected}
                className="flex min-w-0 items-center gap-2 rounded-lg border border-transparent ps-2 hover:bg-slate-50 data-[current=true]:border-indigo-200 data-[current=true]:bg-indigo-50/85 dark:hover:bg-white/5 dark:data-[current=true]:border-indigo-400/25 dark:data-[current=true]:bg-indigo-400/10"
              >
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
                  aria-current={selected ? "true" : undefined}
                  tabIndex={selected ? 0 : -1}
                  className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-2.5 pe-2.5 text-start focus-visible:outline-2 focus-visible:outline-indigo-500"
                  onClick={() => {
                    setActive(message.id);
                    if (!isDesktop) setMobileOpen(true);
                  }}
                  onKeyDown={(event) => {
                    const step =
                      event.key === "ArrowDown"
                        ? 1
                        : event.key === "ArrowUp"
                          ? -1
                          : 0;
                    if (!step) return;
                    event.preventDefault();
                    const target = visible[index + step];
                    if (target) {
                      setActive(target.id);
                      triggers.current.get(target.id)?.focus();
                    }
                  }}
                >
                  <SenderAvatar message={message} />
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
                      <span className="truncate">{message.subject}</span>
                      {isUnread && (
                        <>
                          <span
                            aria-hidden="true"
                            className="size-1.5 shrink-0 rounded-full bg-indigo-600 dark:bg-indigo-300"
                          />
                          <span className="sr-only">Unread</span>
                        </>
                      )}
                    </span>
                    <span className="flex min-w-0 flex-wrap gap-x-2 text-xs text-slate-600 dark:text-slate-400">
                      <span className="truncate">{message.from}</span>
                      <span className="tabular-nums">{message.time}</span>
                    </span>
                  </span>
                  <LuChevronRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-slate-500 dark:text-slate-400"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="grid place-items-center gap-2 py-12 text-sm font-medium text-slate-600 dark:text-slate-300">
          <LuInbox aria-hidden="true" className="size-6" />
          You’re caught up.
        </div>
      )}
    </div>
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 dark:border-white/10 dark:bg-slate-950 dark:text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-white/10">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          <LuInbox
            aria-hidden="true"
            className="size-5 text-indigo-600 dark:text-indigo-300"
          />
          Inbox
        </h3>
        <div
          role="group"
          aria-label="Message filter"
          className="flex rounded-lg bg-slate-100 p-1 text-xs font-medium dark:bg-white/10"
        >
          <button
            type="button"
            aria-pressed={!unreadOnly}
            onClick={() => chooseFilter(false)}
            className="rounded-md px-3 py-1.5 aria-pressed:bg-white aria-pressed:shadow-sm dark:aria-pressed:bg-slate-800"
          >
            All
          </button>
          <button
            ref={filter}
            type="button"
            aria-pressed={unreadOnly}
            onClick={() => chooseFilter(true)}
            className="rounded-md px-3 py-1.5 aria-pressed:bg-white aria-pressed:shadow-sm dark:aria-pressed:bg-slate-800"
          >
            Unread{" "}
            <span className="ms-0.5 tabular-nums text-indigo-700 dark:text-indigo-300">
              {unread.length}
            </span>
          </button>
        </div>
      </header>
      {isDesktop ? (
        <ResizablePanels defaultSizes={[45, 55]} className="min-h-80">
          <ResizablePanel id={`${id}-inbox`} minSize={40}>
            {list}
          </ResizablePanel>
          <ResizableHandle aria-label="Resize inbox and detail" />
          <ResizablePanel id={`${id}-detail`} minSize={34}>
            <article
              aria-label="Message detail"
              className="h-full min-w-0 bg-slate-50 p-5 dark:bg-slate-900/60 lg:p-7"
            >
              {detail && (
                <p className="mb-1 text-xs font-medium text-slate-600 dark:text-slate-400">
                  Ticket #{detail.id}
                </p>
              )}
              <h3 className="mb-4 text-xl font-semibold tracking-tight">
                {detail?.subject ?? "No message selected"}
              </h3>
              {detail && <MessageBody message={detail} />}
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
                {detail && <MessageBody message={detail} />}
              </DrawerBody>
              <DrawerClose className="m-4 rounded" aria-label="Close message">
                Close
              </DrawerClose>
            </DrawerContent>
          </Drawer>
        </>
      )}
    </div>
  );
}
