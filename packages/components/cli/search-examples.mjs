import { catalogSearchExamples } from "./catalog-search-examples.mjs";

// Each entry describes a specific capability and shows the public package API.
export const searchExamples = {
  ...catalogSearchExamples,
  "response-actions": {
    tasks: [
      "response actions",
      "copy AI reply",
      "retry generation",
      "stop streaming",
      "rate an answer",
      "thumbs up feedback",
    ],
    description:
      "Copy an assistant reply, retry generation, stop a stream or rate an answer.",
    code: `"use client";
import { useState } from "react";
import { ResponseActions, type ResponseFeedback } from "@zentauri-ui/zentauri-components/ui/response-actions";

export default function Reply() {
  const [rating, setRating] = useState<ResponseFeedback>(null);
  return <ResponseActions text="The export is ready." feedback={rating} onFeedbackChange={setRating} />;
}`,
  },
  "streaming-response": {
    tasks: [
      "streaming response",
      "stream rich text",
      "AI answer citations",
      "plain text fallback",
      "render assistant messages",
    ],
    description:
      "Render partial assistant replies as formatted text with numbered citations or switch to the original plain text.",
    code: `import { StreamingResponse } from "@zentauri-ui/zentauri-components/ui/streaming-response";

export default function Answer() {
  return <StreamingResponse text="Read **the guide** [[docs]]" sources={[{id: "docs", title: "Guide", href: "/guide"}]} />;
}`,
  },
  "date-time-picker": {
    tasks: [
      "date time picker",
      "datetime local",
      "schedule in a time zone",
      "daylight saving time",
      "zoned date time",
    ],
    description:
      "Choose a local date, time and named time zone, then resolve the selection to a UTC instant.",
    code: `"use client";
import { useState } from "react";
import { DateTimePicker, type DateTimeValue } from "@zentauri-ui/zentauri-components/ui/date-time-picker";

export default function Meeting() {
  const [value, setValue] = useState<DateTimeValue>({ local: "2027-04-10T09:30", timeZone: "Europe/London" });
  return <DateTimePicker value={value} onValueChange={setValue} />;
}`,
  },
  "availability-picker": {
    tasks: [
      "availability picker",
      "choose a time slot",
      "appointment slots",
      "booking availability",
      "schedule a meeting",
    ],
    description:
      "Choose one appointment slot from a list grouped by local day, with unavailable times clearly marked.",
    code: `"use client";
import { useState } from "react";
import { AvailabilityPicker } from "@zentauri-ui/zentauri-components/ui/availability-picker";

export default function Slots() {
  const [value, setValue] = useState<string | null>(null);
  const start = Date.parse("2027-04-12T10:00:00Z");
  return <AvailabilityPicker slots={[{ id: "intro", start, end: start + 1800000 }]} value={value} onValueChange={setValue} />;
}`,
  },
  "agenda-list": {
    tasks: [
      "agenda list",
      "daily schedule",
      "upcoming meetings",
      "list appointments",
      "event agenda",
    ],
    description:
      "Show scheduled events in chronological order with local day headings, overnight end dates and optional actions.",
    code: `import { AgendaList } from "@zentauri-ui/zentauri-components/ui/agenda-list";

export default function Appointments() {
  const start = Date.parse("2027-04-12T23:30:00Z");
  return <AgendaList events={[{ id: "intro", title: "Design review", start, end: start + 3600000 }]} />;
}`,
  },
  "validation-summary": {
    tasks: [
      "validation summary",
      "form errors",
      "jump to invalid fields",
      "error summary",
    ],
    description:
      "List form errors and link each message to its invalid control.",
    code: `import { ValidationSummary } from "@zentauri-ui/zentauri-components/ui/validation-summary";

export default function Profile() {
  return <form>
    <ValidationSummary errors={[{ fieldId: "name", message: "Enter your name." }]} />
    <label htmlFor="name">Name</label>
    <input id="name" aria-invalid="true" required />
  </form>;
}`,
  },
  "upload-queue": {
    tasks: [
      "upload queue",
      "batch upload",
      "cancel upload",
      "retry file uploads",
      "upload progress",
    ],
    description:
      "Queue file transfers with progress, cancellation and retries.",
    code: `"use client";
import { UploadQueue } from "@zentauri-ui/zentauri-components/ui/upload-queue";

export default function Attachments() {
  return <UploadQueue concurrency={2} upload={async (file, { signal, onProgress }) => {
    const body = new FormData();
    body.append("file", file);
    const result = await fetch("/api/uploads", { method: "POST", body, signal });
    if (!result.ok) throw new Error("Could not upload this file.");
    onProgress(100);
  }} />;
}`,
  },
  "filter-builder": {
    tasks: [
      "nested filters",
      "filter builder",
      "combine AND OR rules",
      "advanced query builder",
      "number range",
      "date filters",
      "empty values",
    ],
    description:
      "Combine text, choice, number and calendar date rules in nested AND/OR groups.",
    code: `"use client";
import { useState } from "react";
import { FilterBuilder, emptyFilterGroup, matchesFilter } from "@zentauri-ui/zentauri-components/ui/filter-builder";

const fields = [{ id: "amount", label: "Amount", type: "number" }, { id: "due", label: "Due date", type: "date" }] as const;
const issues = [{ amount: 0, due: "2027-01-01" }, { amount: 500, due: "2027-03-01" }];

export default function IssueFilters() {
  const [filters, setFilters] = useState(emptyFilterGroup);
  const visible = issues.filter(row => matchesFilter(filters, field => field === "due" ? row.due : row.amount, fields));
  return (
    <div>
      <FilterBuilder fields={fields} value={filters} onValueChange={setFilters} />
      <ul>{visible.map(row => <li key={row.due}>{row.amount} · {row.due}</li>)}</ul>
    </div>
  );
}`,
  },
  "rich-text-field": {
    tasks: [
      "rich text editor",
      "WYSIWYG field",
      "format a description",
      "save rich text as JSON",
    ],
    description:
      "Edit formatted text with a customizable toolbar and save versioned JSON.",
    code: `"use client";
import { useState } from "react";
import { RichTextField } from "@zentauri-ui/zentauri-components/ui/rich-text-field";
import { createRichTextValue } from "@zentauri-ui/zentauri-components/ui/rich-text-field/document";
import { RichTextContent } from "@zentauri-ui/zentauri-components/ui/rich-text-field/content";

export default function DescriptionField() {
  const [description, setDescription] = useState(createRichTextValue);

  return (
    <>
      <RichTextField
        label="Description"
        value={description}
        onValueChange={setDescription}
        toolbar={["bold", "italic", "link", "bulletList", "codeBlock"]}
        placeholder="Write a description…"
      />
      <RichTextContent value={description} />
    </>
  );
}`,
  },
  usePanZoom: {
    tasks: ["zoom to fit", "pan image", "canvas zoom state"],
    description: "Manage scale and translation for content in a viewport.",
    code: `"use client";
import { usePanZoom } from "@zentauri-ui/zentauri-components/hooks/usePanZoom";

export default function Example() {
  const { transform, zoomBy } = usePanZoom();
  return <button onClick={() => zoomBy(1.25)}>Zoom {transform.scale.toFixed(2)}</button>;
}`,
  },
  useOverflowItems: {
    tasks: ["hide overflow items", "prioritize responsive actions"],
    description: "Partition measured items by available width.",
    code: `"use client";
import { useOverflowItems } from "@zentauri-ui/zentauri-components/hooks/useOverflowItems";

export default function Example() {
  const { overflow } = useOverflowItems({ items: [{ id: "edit", width: 72 }], availableWidth: 60, overflowWidth: 32 });
  return <p>{overflow.length} hidden actions</p>;
}`,
  },
  useQueryState: {
    tasks: ["sync filter with url", "query parameter state"],
    description:
      "Synchronize state with a URL query parameter and browser history.",
    code: `"use client";
import { useQueryState } from "@zentauri-ui/zentauri-components/hooks/useQueryState";

export default function Example() {
  const [filter, setFilter] = useQueryState("filter", { history: "push" });
  return <input value={filter} onChange={(event) => setFilter(event.target.value || null)} />;
}`,
  },
  useSelection: {
    tasks: ["shift click range selection", "select all visible rows"],
    description:
      "Select a range, toggle visible IDs, or retain selections across pages.",
    code: `"use client";
import { useSelection } from "@zentauri-ui/zentauri-components/hooks/useSelection";

export default function Example() {
  const selection = useSelection({ ids: ["a", "b"] });
  return <button onClick={selection.toggleAll}>Select visible</button>;
}`,
  },
  typography: {
    tasks: ["semantic headings", "typography scale", "style text"],
    description:
      "Render semantic headings and text with token-based typography.",
    code: `import { Heading, Text } from "@zentauri-ui/zentauri-components/ui/typography";

export default function Example() {
  return (
    <section>
      <Heading level={2}>Account settings</Heading>
      <Text>Manage your profile and notifications.</Text>
    </section>
  );
}`,
  },
  "story-viewer": {
    tasks: [
      "timed story slideshow",
      "segmented autoplay media",
      "product walkthrough",
    ],
    description:
      "Present a timed sequence with segmented progress and playback controls.",
    code: `"use client";

import { StoryViewer } from "@zentauri-ui/zentauri-components/ui/story-viewer";

export default function Demo() {
  return (
    <StoryViewer items={[{ id: "intro", label: "Introduction", content: "Welcome" }, { id: "steps", label: "Next steps", content: "Pick a task" }]} />
  );
}`,
  },
  "swipe-actions": {
    tasks: [
      "reveal row actions on swipe",
      "swipe to archive message",
      "mobile inbox actions",
    ],
    description:
      "Reveal actions on a row with a horizontal touch swipe or a visible button.",
    code: `"use client";

import { SwipeActions } from "@zentauri-ui/zentauri-components/ui/swipe-actions";

export default function Demo({ onArchive }: { onArchive: () => void }) {
  return (
    <SwipeActions actions={[{ id: "archive", label: "Archive", onAction: onArchive }]}><span>Weekly dispatch</span></SwipeActions>
  );
}`,
  },
  "reaction-bar": {
    tasks: [
      "add emoji reactions to messages",
      "reaction counts and toggles",
      "chat emoji reaction picker",
    ],
    description:
      "Toggle and add emoji reactions with counts and selected states.",
    code: `"use client";

import { ReactionBar } from "@zentauri-ui/zentauri-components/ui/reaction-bar";

export default function Demo() {
  return (
    <ReactionBar reactions={[{ id: "like", label: "Like", emoji: "👍", count: 2 }, { id: "love", label: "Love", emoji: "❤️" }]} />
  );
}`,
  },
  "wheel-picker": {
    tasks: [
      "scrolling wheel time picker",
      "select duration with scroll wheel",
      "spin wheel listbox",
    ],
    description:
      "Choose one value from a scroll-snapping list using touch, a wheel, or a keyboard.",
    code: `"use client";

import { WheelPicker } from "@zentauri-ui/zentauri-components/ui/wheel-picker";

export default function Demo() {
  return (
    <WheelPicker label="Duration" options={[{ value: "15", label: "15 minutes" }, { value: "30", label: "30 minutes" }]} />
  );
}`,
  },
  "short-video-feed": {
    tasks: [
      "vertical short video feed",
      "swipe through short videos",
      "scroll snap video clips",
    ],
    description:
      "Browse stacked video clips with scroll snapping, native playback controls, and clip details.",
    code: `"use client";

import { ShortVideoFeed } from "@zentauri-ui/zentauri-components/ui/short-video-feed";

export default function Demo() {
  return (
    <ShortVideoFeed items={[{ id: "intro", title: "Introduction", src: "/intro.mp4" }, { id: "tour", title: "Tour", src: "/tour.mp4" }]} />
  );
}`,
  },
  "visual-preset-picker": {
    tasks: [
      "select visual preset thumbnails",
      "theme swatch chooser",
      "choose photo filter preview",
    ],
    description:
      "Select a preset from a thumbnail strip and use its value to update a live preview.",
    code: `"use client";

import { VisualPresetPicker } from "@zentauri-ui/zentauri-components/ui/visual-preset-picker";

export default function Demo() {
  return (
    <VisualPresetPicker label="Theme" options={[{ value: "blue", label: "Blue", thumbnail: <span className="block size-full bg-blue-700" /> }]} />
  );
}`,
  },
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
  "tool-run-card": {
    tasks: [
      "tool run card",
      "agent run inspector",
      "agent tool call status",
      "tool execution timeline",
      "show tool input and output",
      "pending running succeeded failed",
      "debug agent runs",
    ],
    description:
      "Inspect agent tool runs with pending, running, succeeded, and failed states. Show JSON inputs and outputs, a failure message, or a retry action.",
    code: `import {
  ToolRunCard,
  type ToolRunCardProps,
} from "@zentauri-ui/zentauri-components/ui/tool-run-card";

const runs: ToolRunCardProps[] = [
  {
    name: "Load order",
    status: "succeeded",
    input: { orderId: "ORD-1047" },
    output: { quantity: 4 },
  },
  {
    name: "Check inventory",
    status: "running",
    input: { item: "Packing boxes" },
  },
  {
    name: "Estimate shipping",
    status: "failed",
    errorMessage: "The shipping estimate timed out.",
  },
  {
    name: "Prepare fulfillment summary",
    status: "pending",
  },
];

export default function AgentRunInspector() {
  return (
    <ol aria-label="Order fulfillment tool runs" className="grid gap-3">
      {runs.map((run) => (
        <li key={run.name}>
          <ToolRunCard {...run} appearance="teal" />
        </li>
      ))}
    </ol>
  );
}`,
  },
  "number-field": {
    tasks: [
      "number field",
      "number input",
      "numeric input",
      "quantity input",
      "quantity stepper",
      "minimum maximum step",
      "seat count",
      "decimal input",
      "order quantity",
    ],
    description:
      "Enter or step through a numeric value with optional bounds. Use min, max, and step for order quantities, seat counts, or other numeric fields.",
    code: `"use client";

import { useState } from "react";
import { NumberField, type NumberFieldValue } from "@zentauri-ui/zentauri-components/ui/number-field";

export default function Quantity() {
  const [quantity, setQuantity] = useState<NumberFieldValue>(2);

  return (
    <NumberField
      appearance="teal"
      label="Quantity"
      description="Choose 1 to 12 whole boxes."
      name="quantity"
      inputMode="numeric"
      value={quantity}
      onValueChange={(next) => setQuantity(next === null ? null : Math.round(next))}
      min={1}
      max={12}
      step={1}
    />
  );
}`,
  },
  "tag-input": {
    tasks: [
      "tag input",
      "token field",
      "chips input",
      "paste email addresses",
      "paste to add",
      "multiple email addresses",
      "invite recipients",
      "bulk invite",
      "project labels",
      "add keywords",
    ],
    description:
      "Create removable tags from typed text or pasted values. Validate each entry independently and keep rejected values in the editor for correction.",
    code: `"use client";

import { TagInput } from "@zentauri-ui/zentauri-components/ui/tag-input";

const emailPattern = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;

export default function InviteRecipients() {
  return (
    <TagInput
      appearance="teal"
      label="Email addresses"
      name="recipients"
      inputMode="email"
      autoComplete="off"
      placeholder="Paste or type emails"
      getTagKey={(email) => email.toLowerCase()}
      validateTag={(email) =>
        emailPattern.test(email) ? undefined : "Enter a valid email address."
      }
    />
  );
}`,
  },
  "confirmation-dialog": {
    tasks: [
      "confirmation dialog",
      "alert dialog",
      "async delete",
      "confirm delete",
      "delete project",
      "remove member",
      "revoke api key",
      "discard changes",
      "destructive action",
    ],
    description:
      "Ask for confirmation before a destructive action. Await the operation, close on success, and show a retryable error on failure.",
    code: `"use client";

import { ConfirmationDialog } from "@zentauri-ui/zentauri-components/ui/confirmation-dialog";

export default function DeleteProject({ projectId }: { projectId: string }) {
  return (
    <ConfirmationDialog
      appearance="teal"
      triggerLabel="Delete project"
      title="Delete this project?"
      description="This permanently removes the project and its settings."
      confirmLabel="Delete project"
      pendingLabel="Deleting…"
      errorMessage="The project could not be deleted. Try again."
      onConfirm={async () => {
        const response = await fetch("/api/projects/" + encodeURIComponent(projectId), {
          method: "DELETE",
        });
        if (!response.ok) throw new Error("Delete failed");
      }}
    />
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
      "autocomplete",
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
      "data grid",
      "orders table",
      "sortable table",
      "searchable table",
      "paginated rows",
      "filterable data grid",
      "server-side pagination",
      "server side data table",
      "remote sorting",
    ],
    description:
      "Display rows with local or server-side sorting, search and pagination.",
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
