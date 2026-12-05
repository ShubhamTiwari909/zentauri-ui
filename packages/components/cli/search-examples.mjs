// Each entry describes a specific capability and shows the public package API.
export const searchExamples = {
  "glass-shatter": {
    tasks: ["fragment surface", "break glass", "restore shards"],
    description:
      "Fragment a surface into glass shards and restore it with a button.",
    code: `"use client";

import { GlassShatter } from "@zentauri-ui/zentauri-components/ui/glass-shatter";

export default function Demo() {
  return (
    <GlassShatter>
      <span className="px-6 py-12 font-semibold">Field notes</span>
    </GlassShatter>
  );
}`,
  },
  "silk-page": {
    tasks: ["pointer fabric deformation", "tilt silk", "fabric hover"],
    description:
      "Pull a soft surface toward the pointer with a fabric-like tilt and skew.",
    code: `"use client";

import { SilkPage } from "@zentauri-ui/zentauri-components/ui/silk-page";

export default function Demo() {
  return (
    <SilkPage>
      <span className="font-serif text-4xl italic">Soft surface.</span>
    </SilkPage>
  );
}`,
  },
  "flashlight-mode": {
    tasks: ["movable spotlight", "flashlight reveal", "cursor spotlight"],
    description: "Move a spotlight across a scene to reveal its contents.",
    code: `"use client";

import { FlashlightMode } from "@zentauri-ui/zentauri-components/ui/flashlight-mode";

export default function Demo() {
  return (
    <FlashlightMode>
      <span className="font-serif text-4xl italic">Find your focus.</span>
    </FlashlightMode>
  );
}`,
  },
  "pour-scroll": {
    tasks: [
      "scroll fill vessel",
      "scroll-driven liquid fill",
      "pour animation",
    ],
    description: "Fill a vessel as a scroll container advances.",
    code: `"use client";

import { useRef } from "react";
import { PourScroll } from "@zentauri-ui/zentauri-components/ui/pour-scroll";

export default function Demo() {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative">
      <PourScroll scrollRef={scrollRef}>
        {(progress) => (
          <span className="rounded bg-black/70 px-3 text-2xl font-bold text-white">
            {Math.round(progress * 100)}%
          </span>
        )}
      </PourScroll>
      <div
        ref={scrollRef}
        tabIndex={0}
        role="region"
        aria-label="Scroll to change the preview"
        className="absolute inset-0 overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <div className="h-[250%]" />
      </div>
    </div>
  );
}`,
  },
  "pond-ripple": {
    tasks: ["tap ripple origin", "concentric water rings", "pond click effect"],
    description:
      "Send concentric ripples across a surface from a tap or click.",
    code: `"use client";

import { PondRipple } from "@zentauri-ui/zentauri-components/ui/pond-ripple";

export default function Demo() {
  return (
    <PondRipple>
      <span className="font-serif text-4xl italic">Still water.</span>
    </PondRipple>
  );
}`,
  },
  "photo-trail": {
    tasks: [
      "cursor image trail",
      "pointer photo trail",
      "pictures follow mouse",
    ],
    description:
      "Stamp a short trail from caller-supplied images as a pointer moves.",
    code: `"use client";

import { PhotoTrail } from "@zentauri-ui/zentauri-components/ui/photo-trail";

export default function Demo() {
  return (
    <PhotoTrail
      images={[
        "/mountain-space-bg.jpg",
        "/models/product-3d/forest-environment.jpg",
        "/models/product-3d/sheen-chair-poster.jpg",
      ]}
    >
      <span className="font-serif text-4xl italic">In passing.</span>
    </PhotoTrail>
  );
}`,
  },
  "sunset-scroll": {
    tasks: [
      "day to night scroll",
      "scroll sunset transition",
      "sun moon scroll",
    ],
    description:
      "Crossfade a dusk scene into night as a scroll container advances.",
    code: `"use client";

import { useRef } from "react";
import { SunsetScroll } from "@zentauri-ui/zentauri-components/ui/sunset-scroll";

export default function Demo() {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative">
      <SunsetScroll scrollRef={scrollRef}>
        {(progress) => (
          <span className="font-serif text-3xl italic">
            {progress < 0.52 ? "Afterglow" : "Nightfall"}
          </span>
        )}
      </SunsetScroll>
      <div
        ref={scrollRef}
        tabIndex={0}
        role="region"
        aria-label="Scroll to change the preview"
        className="absolute inset-0 overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <div className="h-[250%]" />
      </div>
    </div>
  );
}`,
  },
  "follow-text": {
    tasks: ["pointer reactive lettering", "letters follow cursor", "text tilt"],
    description:
      "Turn lettering toward the pointer with a short per-letter stagger.",
    code: `"use client";

import { FollowText } from "@zentauri-ui/zentauri-components/ui/follow-text";

export default function Demo() {
  return <FollowText as="h2">IN VIEW</FollowText>;
}`,
  },
  "book-flip": {
    tasks: [
      "accessible book navigation",
      "flip book pages",
      "page turn effect",
    ],
    description:
      "Navigate React content with a page turn and accessible previous and next controls.",
    code: `"use client";

import { BookFlip } from "@zentauri-ui/zentauri-components/ui/book-flip";

export default function Demo() {
  return (
    <BookFlip
      pages={[
        <p key="tokens">Design tokens</p>,
        <p key="components">React components</p>,
        <p key="motion">Motion effects</p>,
      ]}
    />
  );
}`,
  },
  "liquid-glass": {
    tasks: [
      "translucent surface moving backdrop",
      "glass scroll overlay",
      "moving artwork blur",
    ],
    description:
      "Place a translucent glass surface over a backdrop that moves with scroll progress.",
    code: `"use client";

import { useRef } from "react";
import { LiquidGlass } from "@zentauri-ui/zentauri-components/ui/liquid-glass";

export default function Demo() {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative">
      <LiquidGlass
        scrollRef={scrollRef}
        backdrop={<span className="text-5xl font-black">Color in motion.</span>}
      >
        <span className="text-sm font-bold tracking-widest">LIQUID GLASS</span>
      </LiquidGlass>
      <div
        ref={scrollRef}
        tabIndex={0}
        role="region"
        aria-label="Scroll to change the preview"
        className="absolute inset-0 overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <div className="h-[250%]" />
      </div>
    </div>
  );
}`,
  },
  sidebar: {
    tasks: [
      "app shell",
      "dashboard navigation",
      "responsive sidebar",
      "mobile navigation",
      "collapsible sidebar",
      "admin layout",
    ],
    description:
      "Build an app shell with a collapsible desktop sidebar and a mobile navigation drawer.",
    code: `import { Sidebar } from "@zentauri-ui/zentauri-components/ui/sidebar";

export default function OrdersLayout() {
  return (
    <div className="flex min-h-screen flex-col min-[48rem]:flex-row">
      <Sidebar
        title="Operations"
        appearance="teal"
        activeHref="/orders"
        groups={[{
          label: "Workspace",
          items: [
            { label: "Overview", href: "/overview" },
            { label: "Orders", href: "/orders" },
          ],
        }]}
      />
      <main className="min-w-0 flex-1 p-6">
        <h1>Orders</h1>
      </main>
    </div>
  );
}`,
  },
  "date-picker": {
    tasks: [
      "date range",
      "date filter",
      "start and end dates",
      "booking dates",
      "report period",
    ],
    description:
      "Select a single date or a start and end date. Use range mode for report filters.",
    code: `import { DatePicker } from "@zentauri-ui/zentauri-components/ui/date-picker";

export default function ReportDates() {
  return <DatePicker mode="range" aria-label="Report dates" placeholder="Choose a date range" />;
}`,
  },
  combobox: {
    tasks: [
      "multi select",
      "multiple teams",
      "multiple statuses",
      "searchable dropdown",
      "pick multiple options",
    ],
    description:
      "Search selectable options and use multiple to let users pick more than one.",
    code: `import {
  Combobox, ComboboxTrigger, ComboboxValue, ComboboxContent,
  ComboboxSearch, ComboboxList, ComboboxItem,
} from "@zentauri-ui/zentauri-components/ui/combobox";

export default function TeamPicker() {
  return (
    <Combobox multiple>
      <ComboboxTrigger aria-label="Teams">
        <ComboboxValue placeholder="Select teams" />
      </ComboboxTrigger>
      <ComboboxContent>
        <ComboboxSearch aria-label="Search teams" />
        <ComboboxList>
          <ComboboxItem value="design">Design</ComboboxItem>
          <ComboboxItem value="engineering">Engineering</ComboboxItem>
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}`,
  },
  inputs: {
    tasks: [
      "textarea",
      "multiline notes",
      "notes box",
      "long text field",
      "text input",
    ],
    description: 'Use Input with as="textarea" for multiline text.',
    code: `import { Input } from "@zentauri-ui/zentauri-components/ui/inputs";

export default function OrderNotes() {
  return (
    <label>
      Order notes
      <Input as="textarea" name="notes" rows={4} />
    </label>
  );
}`,
  },
  "data-table": {
    tasks: [
      "orders table",
      "sortable table",
      "searchable table",
      "paginated rows",
      "filterable data grid",
    ],
    description: "Display rows with column sorting, search, and pagination.",
    code: `import { DataTable } from "@zentauri-ui/zentauri-components/ui/data-table";

export default function OrdersTable() {
  return (
    <DataTable
      caption="Recent orders"
      appearance="default"
      size="md"
      stickyHeader={false}
      textAlign="left"
      data={[{ id: "ORD-1042", status: "Shipped" }]}
      columns={[
        { id: "id", header: "Order", accessor: "id", sortable: true },
        { id: "status", header: "Status", accessor: "status" },
      ]}
      getRowId={(row) => row.id}
      search={{ label: "Search orders" }}
      pagination={{ pageSize: 10 }}
    />
  );
}`,
  },
};
