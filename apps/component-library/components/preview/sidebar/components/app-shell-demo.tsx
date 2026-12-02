"use client";

import { useState } from "react";
import { LuLayoutDashboard, LuPackage, LuRotateCcw } from "react-icons/lu";
import {
  Sidebar,
  sidebarAppearances,
  type SidebarAppearance,
  type SidebarGroup,
} from "@zentauri-ui/zentauri-components/ui/sidebar";

import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";

const appShellExample = (
  appearance: SidebarAppearance,
) => `import { Sidebar } from "@zentauri-ui/zentauri-components/ui/sidebar";

export default function OrdersLayout() {
  return (
    <div className="flex min-h-screen flex-col min-[48rem]:flex-row">
      <Sidebar
        title="Operations"
        appearance="${appearance}"
        activeHref="/orders"
        groups={[
          {
            label: "Workspace",
            items: [
              { label: "Overview", href: "/overview" },
              { label: "Orders", href: "/orders" },
            ],
          },
        ]}
      />
      <main className="min-w-0 flex-1 p-6">
        <h1>Orders</h1>
      </main>
    </div>
  );
}`;

const groups: SidebarGroup[] = [
  {
    label: "Workspace",
    items: [
      {
        label: "Overview",
        href: "#shell-overview",
        icon: <LuLayoutDashboard />,
      },
      { label: "Orders", href: "#shell-orders", icon: <LuPackage /> },
    ],
  },
  {
    label: "Support",
    items: [
      { label: "Returns", href: "#shell-returns", icon: <LuRotateCcw /> },
    ],
  },
];

const views = {
  "#shell-overview": {
    title: "Overview",
    description: "The latest activity across fulfillment and returns.",
    rows: [
      { id: "ORD-1042", detail: "Order shipped", date: "Jun 12" },
      { id: "RET-0207", detail: "Return requested", date: "Jun 11" },
      { id: "ORD-1041", detail: "Order placed", date: "Jun 10" },
    ],
  },
  "#shell-orders": {
    title: "Orders",
    description: "Track recent orders as they move through fulfillment.",
    rows: [
      { id: "ORD-1042", detail: "Shipped", date: "Jun 12" },
      { id: "ORD-1041", detail: "Processing", date: "Jun 10" },
      { id: "ORD-1040", detail: "Delivered", date: "Jun 8" },
    ],
  },
  "#shell-returns": {
    title: "Returns",
    description: "Review return requests and refund status.",
    rows: [
      { id: "RET-0207", detail: "Needs review", date: "Jun 11" },
      { id: "RET-0206", detail: "Refunded", date: "Jun 9" },
    ],
  },
};

export function AppShellDemo() {
  const [appearance, setAppearance] = useState<SidebarAppearance>("default");
  const [activeHref, setActiveHref] =
    useState<keyof typeof views>("#shell-orders");
  const view = views[activeHref];

  return (
    <div className="space-y-4">
      <label className="flex w-fit flex-wrap items-center gap-2 text-sm font-medium">
        Appearance
        <select
          value={appearance}
          onChange={(event) =>
            setAppearance(event.target.value as SidebarAppearance)
          }
          className="min-h-9 rounded-md border border-slate-300 bg-white px-3 text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:focus-visible:outline-blue-400"
        >
          {sidebarAppearances.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
      <PreviewCodeShowcase code={appShellExample(appearance)}>
        <div className="flex min-h-80 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 min-[48rem]:flex-row dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50">
          <Sidebar
            title="Operations"
            appearance={appearance}
            label="Operations navigation"
            groups={groups}
            activeHref={activeHref}
            onNavigate={(href, event) => {
              if (!Object.hasOwn(views, href)) return;
              event.preventDefault();
              setActiveHref(href as keyof typeof views);
            }}
          />
          <section
            id={activeHref.slice(1)}
            aria-labelledby="shell-view-title"
            className="min-w-0 flex-1 px-4 py-5 sm:p-6"
          >
            <h3
              id="shell-view-title"
              className="text-xl font-semibold tracking-tight"
            >
              {view.title}
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {view.description}
            </p>
            <ul className="mt-4 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {view.rows.map(({ id, detail, date }) => (
                <li
                  key={id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-3 text-sm"
                >
                  <p className="font-medium">{id}</p>
                  <p className="row-span-2 self-center text-xs tabular-nums text-slate-600 dark:text-slate-400">
                    {date}
                  </p>
                  <p className="text-slate-600 dark:text-slate-400">{detail}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </PreviewCodeShowcase>
    </div>
  );
}
