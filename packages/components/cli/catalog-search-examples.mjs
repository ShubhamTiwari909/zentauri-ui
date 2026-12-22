const packageName = "@zentauri-ui/zentauri-components";

function example(description, tasks, imports, jsx, options = {}) {
  return { description, tasks, imports, jsx, ...options };
}

const examples = {
  "release-beacon": example(
    "Confirm a successful deployment with its environment and version.",
    [
      "release beacon",
      "deployment success card",
      "show a successful deployment",
      "release status notification",
    ],
    "ReleaseBeacon",
    '<ReleaseBeacon appearance="blue" environment="Production" version="v2.8.1" liveLabel="Live" />',
  ),
  "charts/activity-heatmap": example(
    "Chart dated activity in a keyboard-navigable heatmap.",
    ["activity heatmap", "contribution calendar", "show daily activity"],
    "ActivityHeatmap",
    '<ActivityHeatmap data={[{ date: "2026-12-10", value: 7 }]} />',
    { entry: "charts/activity-heatmap" },
  ),
  "kanban-board": example(
    "Move cards between controlled workflow columns.",
    ["kanban board", "task board", "move cards between columns"],
    "KanbanBoard, type KanbanColumn, type KanbanMove",
    "<KanbanBoard columns={columns} onMove={onMove} />",
    {
      params:
        "{ columns, onMove }: { columns: KanbanColumn[]; onMove: (move: KanbanMove) => void }",
    },
  ),
  "timeline-scrubber": example(
    "Preview and seek through a timeline with chapter markers.",
    ["timeline scrubber", "video seek bar", "chapter preview"],
    "TimelineScrubber",
    '<TimelineScrubber duration={90} value={time} onSeek={setTime} chapters={[{ time: 24, label: "Overview" }]} />',
    { react: "useState", state: "const [time, setTime] = useState(0);" },
  ),

  "input-group": example(
    "Place a prefix, suffix, or action inside a field that shares an outline.",
    [
      "add a prefix or suffix to an input",
      "copy an API endpoint",
      "put an action inside a text field",
    ],
    "InputGroup, InputGroupInput, InputGroupAddon, InputGroupButton",
    `<InputGroup>
  <InputGroupInput aria-label="Orders endpoint" value={endpoint} readOnly />
  <InputGroupAddon align="inline-start">GET</InputGroupAddon>
  <InputGroupButton onClick={() => void navigator.clipboard.writeText(endpoint)}>Copy URL</InputGroupButton>
</InputGroup>`,
    { state: 'const endpoint = "https://api.example.com/v1/orders";' },
  ),
  "mention-input": example(
    "Insert @mentions or #topics in a textarea and capture their stable IDs.",
    [
      "mention teammates in a comment",
      "async @mentions",
      "suggest users when typing @",
      "insert a topic with #",
    ],
    "MentionInput, type MentionInputValue",
    `<MentionInput
  aria-label="Follow-up"
  placeholder="Type @ to mention a teammate"
  value={draft}
  onValueChange={setDraft}
  loadOptions={async (query, signal) => {
    const response = await fetch("/api/people?q=" + encodeURIComponent(query), { signal });
    if (!response.ok) throw new Error("Lookup failed");
    return response.json();
  }}
/>`,
    {
      react: "useState",
      state:
        'const [draft, setDraft] = useState<MentionInputValue>({ text: "", mentions: [] });',
    },
  ),
  "toggle-group": example(
    "Choose one view or several independent toggles with shared pressed state.",
    [
      "make a segmented control",
      "select multiple toolbar toggles",
      "switch table and grid views",
      "group pressed buttons",
    ],
    "ToggleGroup",
    `<ToggleGroup
  aria-label="Report view"
  selectionMode="single"
  requireSelection
  defaultValue={["table"]}
  options={[{ value: "table", label: "Table" }, { value: "grid", label: "Grid" }]}
  onValueChange={(values) => console.log(values[0])}
/>`,
  ),
  "month-picker": example(
    "Choose a single month or a whole-month range for reports and billing.",
    [
      "pick a billing month",
      "filter a report by month range",
      "select a month without a day",
      "month year picker",
    ],
    "MonthPicker, type MonthRange",
    `<MonthPicker
  mode="range"
  value={range}
  onValueChange={setRange}
  min="2026-01"
  max="2027-12"
  name="billing"
/>`,
    {
      react: "useState",
      state: "const [range, setRange] = useState<MonthRange | null>(null);",
    },
  ),
  menubar: example(
    "Build a persistent keyboard-navigable application menu for commands.",
    [
      "make a File Edit View menu",
      "add a desktop application menubar",
      "application menu commands with keyboard navigation",
    ],
    "Menubar",
    `<Menubar
  aria-label="Editor commands"
  menus={[
    { id: "file", label: "File", items: [{ id: "save", label: "Save" }] },
    { id: "view", label: "View", items: [{ id: "outline", label: "Show outline" }] },
  ]}
  onAction={(command) => console.log(command)}
/>`,
  ),
  "bottom-navigation": example(
    "Place primary app links at the bottom of a mobile layout and mark the current page.",
    [
      "add mobile bottom tabs",
      "create bottom navigation for a mobile app",
      "safe area bottom nav",
      "add a navigation dock",
    ],
    "BottomNavigation",
    `<BottomNavigation
  aria-label="Workspace"
  activeId="inbox"
  items={[
    { id: "home", href: "/home", label: "Home" },
    { id: "inbox", href: "/inbox", label: "Inbox" },
    { id: "settings", href: "/settings", label: "Settings" },
  ]}
/>`,
  ),
  useScrollAnchor: example(
    "Follow a growing chat or log while the reader is near the bottom.",
    [
      "anchor chat scroll",
      "follow new chat messages",
      "pin live logs",
      "preserve scroll position during streaming",
    ],
    "useScrollAnchor",
    `<div ref={anchor.viewportRef} onScroll={anchor.onScroll} className="max-h-64 overflow-auto">
  <ol ref={anchor.contentRef}>{entries.map((entry) => <li key={entry.id}>{entry.text}</li>)}</ol>
</div>`,
    {
      entry: "hooks/useScrollAnchor",
      params: "{ entries }: { entries: { id: string; text: string }[] }",
      state: "const anchor = useScrollAnchor({ changeKey: entries });",
    },
  ),
  useAbortableTask: example(
    "Run a cancellable request and retry the last arguments.",
    [
      "cancel an async request",
      "abort a fetch",
      "retry a failed async task",
      "cancel an upload preview",
    ],
    "useAbortableTask",
    `<div>
  <button onClick={() => void task.run("invoice")}>Load</button>
  <button disabled={task.status !== "pending"} onClick={task.cancel}>Cancel</button>
  <button disabled={task.status !== "error"} onClick={() => void task.retry()}>Retry</button>
  <p role="status">{task.status}</p>
</div>`,
    {
      entry: "hooks/useAbortableTask",
      state: `const task = useAbortableTask(async (signal, id: string) => {
    const response = await fetch("/api/previews/" + encodeURIComponent(id), { signal });
    if (!response.ok) throw new Error("Preview failed");
    return response.json();
  });`,
    },
  ),
  useAutosave: example(
    "Debounce and serialize draft saves while keeping failures available to retry.",
    [
      "autosave a draft",
      "debounced draft saving",
      "retry a failed save",
      "save form as the user types",
    ],
    "useAutosave",
    `<div>
  <textarea aria-label="Draft" value={draft} onChange={(event) => setDraft(event.target.value)} />
  <p role="status">{autosave.status}</p>
  {autosave.status === "failed" && <button onClick={autosave.retry}>Retry save</button>}
</div>`,
    {
      entry: "hooks/useAutosave",
      react: "useState",
      state: `const [draft, setDraft] = useState("");
  const autosave = useAutosave(draft, {
    async save(value, signal) {
      const response = await fetch("/api/draft", { method: "PUT", body: value, signal });
      if (!response.ok) throw new Error("Could not save draft");
    },
  });`,
    },
  ),
  useEventSource: example(
    "Subscribe to a server-sent event stream and show the latest message or connection status.",
    [
      "subscribe to server sent events",
      "stream job progress with sse",
      "subscribe to live logs",
      "eventsource",
    ],
    "useEventSource",
    `<p role="status">{stream.data ?? stream.status}</p>`,
    {
      entry: "hooks/useEventSource",
      state:
        'const stream = useEventSource("/api/job-events", { event: "progress" });',
    },
  ),
  "animations/list-presence": example(
    "Animate keyed list items as they enter, leave, and move.",
    [
      "list presence",
      "animate filter chips entering and leaving",
      "animate list insertion and removal",
      "animate notification list",
    ],
    "ListPresence",
    `<ListPresence items={filters} getKey={(filter) => filter}>{(filter) => filter}</ListPresence>`,
    {
      entry: "animations/list-presence",
      params: "{ filters }: { filters: string[] }",
    },
  ),
  "animations/shared-layout-transition": example(
    "Move a shared layout element between destinations within a named group.",
    [
      "shared layout transition",
      "animate active tab indicator",
      "move a selection highlight",
      "shared layout id",
    ],
    "SharedLayoutGroup, SharedLayoutTransition",
    `<SharedLayoutGroup>
  {["Inbox", "Review"].map((tab) => (
    <button key={tab} type="button" aria-pressed={selected === tab} onClick={() => setSelected(tab)} className="relative">
      {tab}
      {selected === tab && <SharedLayoutTransition layoutId="selected-tab" aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-current" />}
    </button>
  ))}
</SharedLayoutGroup>`,
    {
      entry: "animations/shared-layout-transition",
      react: "useState",
      state: 'const [selected, setSelected] = useState("Inbox");',
    },
  ),
  "animations/auto-height-collapse": example(
    "Animate disclosure height as its content grows or shrinks.",
    [
      "auto height collapse",
      "animate dynamic content height",
      "expand streamed tool output",
      "animate disclosure panel",
    ],
    "AutoHeightCollapse",
    `<div>
  <button aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>Details</button>
  <AutoHeightCollapse id={id} open={open}>Tool output</AutoHeightCollapse>
</div>`,
    {
      entry: "animations/auto-height-collapse",
      react: "useId, useState",
      state: "const id = useId();\n  const [open, setOpen] = useState(false);",
    },
  ),
  "animations/status-transition": example(
    "Animate status swaps while a live region announces the latest message.",
    [
      "status transition",
      "animate save status",
      "swap pending success and error indicators",
      "animate loading to success",
    ],
    "StatusTransition",
    `<StatusTransition status={status} label={labels[status]} />`,
    {
      entry: "animations/status-transition",
      params: '{ status }: { status: "pending" | "success" | "error" }',
      state:
        'const labels = { pending: "Saving", success: "Saved", error: "Save failed" };',
    },
  ),
  "prompt-composer": example(
    "Compose a prompt with multiline text, attachments, and send and stop controls.",
    [
      "chat input with attachments",
      "write and send a prompt",
      "stop streaming a response",
    ],
    "PromptComposer, type PromptComposerDraft, type PromptComposerStatus",
    `<PromptComposer label="Message" files={files} onFilesChange={setFiles}
  status={status} onSend={send} onStop={stop} />`,
    {
      react: "useState",
      state: "const [files, setFiles] = useState<readonly File[]>([]);",
      params:
        "{ status, send, stop }: { status: PromptComposerStatus; send: (draft: PromptComposerDraft) => void; stop: () => void }",
    },
  ),
  "conversation-thread": example(
    "Render a conversation with rich messages and scroll following for streaming replies.",
    [
      "stream chat messages",
      "render assistant transcript",
      "follow streaming replies",
    ],
    "ConversationThread, type ConversationMessage",
    `<ConversationThread label="Support conversation" messages={messages} streaming={streaming} />`,
    {
      params:
        "{ messages, streaming }: { messages: ConversationMessage[]; streaming: boolean }",
    },
  ),
  "tool-approval-card": example(
    "Review proposed tool calls with structured input and explicit approve or deny actions.",
    [
      "review agent tool call",
      "approve or deny a tool action",
      "human in the loop approval",
    ],
    "ToolApprovalCard, type ToolApprovalDecision, type ToolApprovalStatus",
    `<ToolApprovalCard action="Send delivery update" input={{ orderId: "ORD-1047" }}
  status={status} onDecision={recordDecision} />`,
    {
      params:
        "{ status, recordDecision }: { status: ToolApprovalStatus; recordDecision: (decision: ToolApprovalDecision) => void }",
    },
  ),
  "source-citation": example(
    "Link assertions to numbered citations and render a matching list of sources.",
    [
      "inline source citation",
      "show references for an answer",
      "numbered citations",
    ],
    "SourceCitation, SourceCitationList",
    `<>
  <p>Move focus into the dialog when it opens <SourceCitation source={source} number={1} />.</p>
  <SourceCitationList sources={[source]} />
</>`,
    {
      state:
        'const source = { id: "dialog", title: "WAI-ARIA Dialog Pattern", href: "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/" };',
    },
  ),
  "time-field": example(
    "Collect a local time with native form validation and seconds-based stepping.",
    [
      "pick an appointment time",
      "time input with min max",
      "book a pickup time",
    ],
    "TimeField",
    `<TimeField label="Pickup time" name="pickup" defaultValue="09:30"
  min="09:00" max="17:00" step={900} required />`,
  ),
  "color-picker": example(
    "Pick a hex color with a native picker, editable text, and reusable swatches.",
    [
      "pick a theme color",
      "hex color input with swatches",
      "preview a design token",
    ],
    "ColorPicker",
    `<ColorPicker label="Accent color" value={color} onValueChange={setColor}
  swatches={["#2563eb", "#7c3aed", "#047857"]} />`,
    {
      react: "useState",
      state: 'const [color, setColor] = useState("#2563eb");',
    },
  ),
  accordion: example(
    "Organize frequently asked questions into expandable sections.",
    ["expandable faq", "collapse sections", "show and hide answers"],
    "Accordion, AccordionItem, AccordionTrigger, AccordionContent",
    `<Accordion>
  <AccordionItem value="shipping">
    <AccordionTrigger>When will my order ship?</AccordionTrigger>
    <AccordionContent>Within two business days.</AccordionContent>
  </AccordionItem>
</Accordion>`,
  ),
  "activity-feed": example(
    "Show who did what in a chronological feed, with optional grouping of repeated events.",
    ["audit activity feed", "group repeated activity", "recent team activity"],
    "ActivityFeed",
    `<ActivityFeed events={[{
  id: "evt-1",
  actor: { id: "sam", name: "Sam Rivera" },
  verb: "approved",
  object: { id: "order-42", label: "Order #42" },
  timestamp: "Just now",
}]} />`,
  ),
  alert: example(
    "Display an inline status message alongside the affected content.",
    [
      "inline status message",
      "show warning banner",
      "display a form error summary",
    ],
    "Alert",
    `<Alert appearance="red" role="alert">We couldn't save your changes. Try again.</Alert>`,
  ),
  "animated-number": example(
    "Animate a changing numeric metric in a dashboard.",
    ["animate a metric", "count up a number", "rolling digits"],
    "AnimatedNumber",
    `<p>Orders this month <AnimatedNumber number={orders} /></p>`,
    { params: "{ orders }: { orders: number }" },
  ),
  "api-endpoint-card": example(
    "Describe an API endpoint with its HTTP method and route.",
    [
      "document rest endpoint",
      "display http method and path",
      "api reference endpoint",
    ],
    "ApiEndpointCard",
    `<ApiEndpointCard method="GET" path="/api/orders" />`,
  ),
  "api-response-viewer": example(
    "Show an HTTP response with a status code and structured payload.",
    [
      "inspect api response",
      "response body and status code",
      "preview json api output",
    ],
    "ApiResponseViewer",
    `<ApiResponseViewer status={200} body={{ orderId: "ORD-1047", shipped: true }} />`,
  ),
  "audio-player": example(
    "Embed playback controls for an audio recording.",
    ["play audio recording", "play a podcast", "audio playback controls"],
    "AudioPlayer",
    `<AudioPlayer src={recordingUrl} aria-label="Meeting recording" />`,
    { params: "{ recordingUrl }: { recordingUrl: string }" },
  ),
  avatar: example(
    "Show a user's profile photo with initials as a fallback.",
    [
      "user profile image",
      "avatar fallback initials",
      "display team member photo",
    ],
    "Avatar, AvatarImage, AvatarFallback",
    `<Avatar>
  <AvatarImage src={photoUrl} alt="Sam Rivera" />
  <AvatarFallback>SR</AvatarFallback>
</Avatar>`,
    { params: "{ photoUrl }: { photoUrl: string }" },
  ),
  badge: example(
    "Attach a short status or category label to content.",
    ["small status badge", "label a record", "pill category label"],
    "Badge",
    `<Badge appearance="green">Paid</Badge>`,
  ),
  "bento-grid": example(
    "Lay out dashboard panels with tiles that can span multiple columns.",
    ["bento dashboard tiles", "feature tile grid", "grid with spanning cards"],
    "BentoGrid, BentoGridItem",
    `<BentoGrid>
  <BentoGridItem id="overview" className="md:col-span-2">Sales overview</BentoGridItem>
  <BentoGridItem id="queue">Orders awaiting shipment</BentoGridItem>
</BentoGrid>`,
  ),
  breadcrumb: example(
    "Show where the current page sits in a navigation hierarchy.",
    [
      "breadcrumbs",
      "breadcrumb navigation",
      "show parent pages",
      "hierarchical navigation trail",
    ],
    "Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator",
    `<Breadcrumb>
  <BreadcrumbList>
    <BreadcrumbItem><BreadcrumbLink href="/orders">Orders</BreadcrumbLink></BreadcrumbItem>
    <BreadcrumbSeparator />
    <BreadcrumbItem><BreadcrumbPage>Order #42</BreadcrumbPage></BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>`,
  ),
  buttons: example(
    "Render an action with button styling and native button behavior.",
    [
      "submit form button",
      "primary call to action",
      "disable an action button",
    ],
    "Button",
    `<Button type="submit" appearance="blue" disabled={saving}>
  {saving ? "Saving…" : "Save changes"}
</Button>`,
    { params: "{ saving }: { saving: boolean }" },
  ),
  calendar: example(
    "Show an inline calendar for selecting a day.",
    [
      "pick a day inline",
      "inline month calendar",
      "select a date on a calendar",
    ],
    "Calendar",
    `<Calendar mode="single" />`,
  ),
  card: example(
    "Group a heading, description, and related content in a card.",
    ["content card", "dashboard summary card", "group related content"],
    "Card, CardTitle, CardDescription",
    `<Card>
  <CardTitle>Orders awaiting shipment</CardTitle>
  <CardDescription>3 orders are ready to pack.</CardDescription>
</Card>`,
  ),
  carousel: example(
    "Page through a series of slides with navigation controls.",
    [
      "product image carousel",
      "carousel with next and previous controls",
      "scroll through slides",
    ],
    "Carousel, CarouselItem",
    `<Carousel arrows="outside">
  <CarouselItem><p>Front view</p></CarouselItem>
  <CarouselItem><p>Side view</p></CarouselItem>
</Carousel>`,
  ),
  "change-impact-explorer": example(
    "Trace the downstream impact of a proposed change through a dependency graph.",
    [
      "trace downstream dependencies",
      "dependency blast radius",
      "analyze impact of a change",
    ],
    "ChangeImpactExplorer",
    `<ChangeImpactExplorer
  nodes={[{ id: "api", label: "Orders API" }, { id: "store", label: "Storefront" }]}
  edges={[{ id: "api-store", source: "api", target: "store" }]}
  changes={[{ id: "v2", label: "Update orders response", nodeIds: ["api"] }]}
/>`,
  ),
  checkbox: example(
    "Collect an independent yes-or-no choice in a form.",
    ["opt in checkbox", "accept terms checkbox", "checkbox with label"],
    "Checkbox",
    `<Checkbox label="Email me order updates" name="orderUpdates" />`,
  ),
  "circular-menu": example(
    "Arrange a few navigation shortcuts in a radial menu.",
    ["radial action menu", "circular navigation shortcuts", "wheel menu"],
    "CircularMenu, CircularMenuTrigger, CircularMenuList, CircularMenuItem",
    `<CircularMenu>
  <CircularMenuTrigger>Explore</CircularMenuTrigger>
  <CircularMenuList>
    <CircularMenuItem href="/orders">Orders</CircularMenuItem>
    <CircularMenuItem href="/settings">Settings</CircularMenuItem>
  </CircularMenuList>
</CircularMenu>`,
  ),
  "code-block": example(
    "Display a syntax-highlighted code sample with a copy control.",
    [
      "syntax highlight source code",
      "copyable code snippet",
      "show a code block",
    ],
    "CodeBlock",
    `<CodeBlock language="javascript" code="const total = items.length;" />`,
  ),
  "code-diff": example(
    "Compare two versions of a snippet in a diff view.",
    ["compare old and new source", "display git diff", "show code changes"],
    "CodeDiff",
    `<CodeDiff oldCode="const limit = 10;" newCode="const limit = 25;" />`,
  ),
  command: example(
    "Offer searchable shortcuts in a command palette.",
    ["keyboard command palette", "quick action search", "search commands"],
    "Command, CommandTrigger, CommandContent, CommandInput, CommandList, CommandItem",
    `<Command>
  <CommandTrigger>Open commands</CommandTrigger>
  <CommandContent>
    <CommandInput placeholder="Find an action…" />
    <CommandList>
      <CommandItem value="orders" onSelect={openOrders}>View orders</CommandItem>
    </CommandList>
  </CommandContent>
</Command>`,
    { params: "{ openOrders }: { openOrders: () => void }" },
  ),
  "console-viewer": example(
    "Present console messages with their severity and optional filtering.",
    [
      "view browser console messages",
      "filter console errors",
      "display console warnings",
    ],
    "ConsoleViewer",
    `<ConsoleViewer enableFilter entries={[
  { type: "info", message: "Order list loaded" },
  { type: "warn", message: "Slow response from inventory" },
]} />`,
  ),
  "context-menu": example(
    "Reveal actions when the user opens a context menu on a target.",
    ["right click actions", "item context menu", "right click to rename"],
    "ContextMenu, ContextMenuTrigger, ContextMenuContent, ContextMenuItem",
    `<ContextMenu>
  <ContextMenuTrigger>Quarterly report</ContextMenuTrigger>
  <ContextMenuContent>
    <ContextMenuItem onSelect={rename}>Rename report</ContextMenuItem>
  </ContextMenuContent>
</ContextMenu>`,
    { params: "{ rename }: { rename: () => void }" },
  ),
  "copy-button": example(
    "Copy a predefined value to the clipboard and show feedback.",
    ["copy to clipboard button", "copy order id", "copy a share link"],
    "CopyButton",
    `<CopyButton value={shareUrl} aria-label="Copy share link" />`,
    { params: "{ shareUrl }: { shareUrl: string }" },
  ),
  "decrypted-text": example(
    "Reveal text with a character-scramble animation.",
    [
      "scramble text reveal",
      "decrypt headline animation",
      "animate scrambled letters",
    ],
    "DecryptedText",
    `<DecryptedText>Shipment confirmed</DecryptedText>`,
  ),
  divider: example(
    "Separate content with a themeable horizontal or vertical rule.",
    ["horizontal separator", "divide sections", "visual section divider"],
    "Divider",
    `<div>
  <p>Billing address</p>
  <Divider />
  <p>Shipping address</p>
</div>`,
  ),
  drawer: example(
    "Open supplementary content in a panel that slides in from the edge.",
    ["slide out panel", "open a side sheet", "show settings in drawer"],
    "Drawer, DrawerTrigger, DrawerContent",
    `<Drawer>
  <DrawerTrigger>Delivery details</DrawerTrigger>
  <DrawerContent aria-label="Delivery details">
    <p>Ships within two business days.</p>
  </DrawerContent>
</Drawer>`,
  ),
  dropdown: example(
    "Group secondary actions behind a menu trigger.",
    ["actions dropdown menu", "overflow menu button", "show more actions"],
    "Dropdown, DropdownTrigger, DropdownContent, DropdownItem",
    `<Dropdown>
  <DropdownTrigger>More actions</DropdownTrigger>
  <DropdownContent>
    <DropdownItem onSelect={exportOrder}>Export order</DropdownItem>
  </DropdownContent>
</Dropdown>`,
    { params: "{ exportOrder }: { exportOrder: () => void }" },
  ),
  "dynamic-stepper": example(
    "Let a user move through a sequence with numbered progress indicators.",
    [
      "numbered checkout steps",
      "previous next step indicator",
      "show sequential progress",
    ],
    "DynamicStepper",
    `<DynamicStepper steps={[
  { id: "address", title: "Address" },
  { id: "delivery", title: "Delivery" },
  { id: "review", title: "Review" },
]} />`,
  ),
  "electric-border": example(
    "Add an animated electric outline to a content panel.",
    [
      "electric outline animation",
      "highlight a card with glowing border",
      "animated electric frame",
    ],
    "ZuiElectricBorder",
    `<ZuiElectricBorder><p className="p-4">Priority shipment</p></ZuiElectricBorder>`,
  ),
  "empty-state": example(
    "Explain why a list is empty and offer a relevant next action.",
    ["empty list placeholder", "zero results message", "first run empty state"],
    "EmptyState, EmptyStateTitle, EmptyStateDescription, EmptyStateAction",
    `<EmptyState>
  <EmptyStateTitle>No orders yet</EmptyStateTitle>
  <EmptyStateDescription>New orders will appear here.</EmptyStateDescription>
  <EmptyStateAction><a href="/products">Browse products</a></EmptyStateAction>
</EmptyState>`,
  ),
  field: example(
    "Associate form controls with labels, descriptions, and validation messages.",
    [
      "form label and validation",
      "associate input description",
      "accessible form field",
    ],
    "Field, FieldLabel, FieldControl, FieldDescription",
    `<Field>
  <FieldLabel>Work email</FieldLabel>
  <FieldControl><input type="email" name="email" required /></FieldControl>
  <FieldDescription>We'll send order updates to this address.</FieldDescription>
</Field>`,
  ),
  "file-upload": example(
    "Collect attachments using a file picker or drop zone.",
    [
      "drag and drop file upload",
      "pick pdf attachments",
      "upload multiple files",
    ],
    "FileUpload",
    `<FileUpload accept="application/pdf" multiple onFiles={setFiles} />`,
    { params: "{ setFiles }: { setFiles: (files: File[]) => void }" },
  ),
  gauge: example(
    "Show a numeric measurement against a bounded scale.",
    [
      "capacity gauge",
      "radial percentage meter",
      "show utilization on a gauge",
    ],
    "Gauge",
    `<Gauge value={72} max={100} label="Storage used" />`,
  ),
  "glass-card": example(
    "Place content on a translucent panel with backdrop blur.",
    ["glassmorphism panel", "glass card overlay", "translucent surface"],
    "ZuiGlassCard, GlassCardContent",
    `<ZuiGlassCard>
  <GlassCardContent><p>Order summary</p></GlassCardContent>
</ZuiGlassCard>`,
  ),
  grid: example(
    "Align panels in a responsive column grid.",
    [
      "responsive columns layout",
      "align dashboard panels",
      "grid layout primitives",
    ],
    "Grid, GridItem",
    `<Grid className="grid-cols-1 gap-4 md:grid-cols-2">
  <GridItem>Inventory</GridItem>
  <GridItem>Recent orders</GridItem>
</Grid>`,
  ),
  "hash-generator": example(
    "Generate a digest from text for checksums and comparison.",
    [
      "generate sha256 hash",
      "calculate a text checksum",
      "hash text in browser",
    ],
    "HashGenerator",
    `<HashGenerator />`,
  ),
  "http-request-viewer": example(
    "Display the method, URL, and headers of an HTTP request.",
    [
      "inspect request headers",
      "show http request details",
      "view request payload",
    ],
    "HttpRequestViewer",
    `<HttpRequestViewer method="GET" url="/api/orders" headers={{ Accept: "application/json" }} />`,
  ),
  "http-status-badge": example(
    "Present an HTTP response code in a status-colored badge.",
    ["badge for http status code", "show 404 status", "label an http response"],
    "HttpStatusBadge",
    `<HttpStatusBadge status={404} />`,
  ),
  "image-compare": example(
    "Compare two images with a draggable before-and-after divider.",
    [
      "before after picture slider",
      "compare two images",
      "drag image comparison handle",
    ],
    "ImageCompare",
    `<ImageCompare
  before={<img src={beforeUrl} alt="Warehouse before renovation" />}
  after={<img src={afterUrl} alt="Warehouse after renovation" />}
/>`,
    {
      params:
        "{ beforeUrl, afterUrl }: { beforeUrl: string; afterUrl: string }",
    },
  ),
  "json-viewer": example(
    "Inspect nested JSON in an expandable tree.",
    ["expandable json tree", "browse json payload", "inspect nested object"],
    "JsonViewer",
    `<JsonViewer data={{ orderId: "ORD-1047", items: [{ name: "Box", count: 4 }] }} />`,
  ),
  kbd: example(
    "Format keyboard keys in shortcut documentation.",
    ["display keyboard shortcut", "keycap labels", "show keyboard key"],
    "Kbd",
    `<p>Press <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd> to open commands.</p>`,
  ),
  "log-viewer": example(
    "View timestamped application logs with filtering and search.",
    [
      "search application logs",
      "filter log levels",
      "view timestamped server logs",
    ],
    "LogViewer",
    `<LogViewer enableSearch entries={[
  { level: "info", timestamp: "2026-01-05T12:00:00Z", message: "Import started" },
  { level: "error", timestamp: "2026-01-05T12:00:02Z", message: "Row 8 is invalid" },
]} />`,
  ),
  marquee: example(
    "Loop a row of text or logos across a banner.",
    [
      "loop scrolling logos",
      "horizontal scrolling banner",
      "moving message ticker",
    ],
    "Marquee",
    `<Marquee><span>Northwind</span><span>Studio Finch</span><span>Alder Supply</span></Marquee>`,
  ),
  "masked-heading": example(
    "Apply a decorative mask to a display heading.",
    [
      "masked hero heading",
      "decorative headline mask",
      "style a display title",
    ],
    "MaskedHeading",
    `<MaskedHeading>Built for the next shipment</MaskedHeading>`,
  ),
  modal: example(
    "Open a dialog for focused content or a short form.",
    ["open modal form", "focus trap dialog", "show a dialog overlay"],
    "Modal, ModalTrigger, ModalContent",
    `<Modal>
  <ModalTrigger>Shipping policy</ModalTrigger>
  <ModalContent aria-label="Shipping policy">
    <p>Standard delivery takes three to five business days.</p>
  </ModalContent>
</Modal>`,
  ),
  "network-status": example(
    "Show connectivity changes when an application goes online or offline.",
    [
      "offline connection indicator",
      "show internet connection status",
      "warn when network disconnects",
    ],
    "NetworkStatus",
    `<NetworkStatus />`,
  ),
  "neural-graph": example(
    "Draw positioned nodes and edges to explain a relationship or graph.",
    [
      "visualize nodes and edges",
      "draw a dependency diagram",
      "neural network visualization",
    ],
    "ZuiNeuralGraph",
    `<ZuiNeuralGraph
  nodes={[{ id: "input", label: "Input", position: [-2, 0, 0] },
    { id: "output", label: "Output", position: [2, 0, 0] }]}
  edges={[{ from: "input", to: "output" }]}
/>`,
  ),
  "orbit-system": example(
    "Arrange items on an animated orbit around a central element.",
    ["orbit around a center", "rotating orbit animation", "orbiting icons"],
    "ZuiOrbitSystem, ZuiOrbit, ZuiOrbitItem",
    `<ZuiOrbitSystem>
  <ZuiOrbit radius={80}>
    <ZuiOrbitItem>Store</ZuiOrbitItem>
    <ZuiOrbitItem>Warehouse</ZuiOrbitItem>
  </ZuiOrbit>
</ZuiOrbitSystem>`,
  ),
  "otp-input": example(
    "Collect a one-time verification code in a segmented input.",
    ["six digit verification code", "enter one time passcode", "pin input"],
    "OTPInput",
    `<OTPInput length={6} aria-label="Verification code" />`,
  ),
  "package-install-command": example(
    "Show copyable install commands for a package.",
    [
      "copy npm install command",
      "show pnpm and npm commands",
      "package installation snippet",
    ],
    "PackageInstallCommand",
    `<PackageInstallCommand packageName="@zentauri-ui/zentauri-components" />`,
  ),
  pagination: example(
    "Navigate pages of results and update the visible page.",
    [
      "paginate list results",
      "jump between pages",
      "previous and next page links",
    ],
    "Pagination",
    `<Pagination pageCount={12} page={page} onPageChange={setPage} />`,
    { state: "const [page, setPage] = useState(1);", react: "useState" },
  ),
  "password-strength-meter": example(
    "Show a visual strength score when a user chooses a password.",
    [
      "visualize password strength",
      "show password strength score",
      "password feedback meter",
    ],
    "PasswordStrengthMeter",
    `<PasswordStrengthMeter value={strength} aria-label="Password strength" />`,
    { params: "{ strength }: { strength: number }" },
  ),
  permission: example(
    "Gate UI actions with permissions and roles. Check authorization again on the server.",
    [
      "permission system",
      "role based access control",
      "hide actions without permission",
      "gate an admin action",
    ],
    "Can, PermissionProvider",
    `<PermissionProvider permissions={permissions}>
  <Can permission="orders.export">
    <button type="button" onClick={exportOrders}>Export orders</button>
  </Can>
</PermissionProvider>`,
    {
      entry: "permission",
      packageOnly: true,
      params:
        "{ permissions, exportOrders }: { permissions: string[]; exportOrders: () => void }",
    },
  ),
  popover: example(
    "Show contextual content in a floating panel anchored to its trigger.",
    [
      "floating help panel",
      "anchor a popover to a button",
      "show contextual information",
    ],
    "Popover, PopoverTrigger, PopoverContent",
    `<Popover>
  <PopoverTrigger>Delivery estimate</PopoverTrigger>
  <PopoverContent>Usually delivered in three to five business days.</PopoverContent>
</Popover>`,
  ),
  "product-3d": example(
    "Embed an interactive 3D model that users can rotate and zoom.",
    [
      "rotate a 3d product model",
      "show glb model",
      "interactive 3d product viewer",
      "product 3d",
    ],
    "ZuiProduct3D",
    `<ZuiProduct3D model={modelUrl} alt="3D view of the product" cameraControls />`,
    { params: "{ modelUrl }: { modelUrl: string }" },
  ),
  progress: example(
    "Show how much of an upload or long-running task is complete.",
    [
      "show upload progress bar",
      "determinate progress",
      "display completion percentage",
    ],
    "Progress",
    `<Progress value={percent} max={100} aria-label="Upload progress" />`,
    { params: "{ percent }: { percent: number }" },
  ),
  "qr-code": example(
    "Render a QR code for a URL or short text.",
    [
      "generate qr code for a link",
      "create scannable qr code",
      "show a qr code",
    ],
    "QrCode",
    `<QrCode value={shareUrl} />`,
    { params: "{ shareUrl }: { shareUrl: string }" },
  ),
  "qr-scanner": example(
    "Decode QR codes using a device camera and handle the result.",
    [
      "scan qr with camera",
      "decode a qr code",
      "receive a qr scan result",
      "qr code scanner",
    ],
    "QrScanner",
    `<QrScanner onResult={onScan} />`,
    { params: "{ onScan }: { onScan: (value: string) => void }" },
  ),
  "radio-group": example(
    "Let a user choose one option from a labeled group.",
    [
      "pick one radio option",
      "choose a shipping method",
      "single choice radio buttons",
    ],
    "RadioGroup, RadioGroupItem",
    `<RadioGroup name="shipping" defaultValue="standard" aria-label="Shipping speed">
  <RadioGroupItem value="standard" label="Standard" />
  <RadioGroupItem value="express" label="Express" />
</RadioGroup>`,
  ),
  rating: example(
    "Collect a star rating within a bounded scale.",
    [
      "star rating control",
      "collect a product rating",
      "pick a satisfaction score",
    ],
    "Rating",
    `<Rating defaultValue={4} aria-label="Delivery rating" />`,
  ),
  "relative-time": example(
    "Format a timestamp as a relative label such as “5 minutes ago.”",
    ["format time ago", "show relative timestamp", "display event age"],
    "RelativeTime",
    `<RelativeTime date={updatedAt} />`,
    { params: "{ updatedAt }: { updatedAt: string }" },
  ),
  "request-timeline-viewer": example(
    "Visualize the elapsed time of each phase of a network request.",
    [
      "request timing waterfall",
      "visualize dns and tls timing",
      "show network request phases",
    ],
    "RequestTimelineViewer",
    `<RequestTimelineViewer phases={[
  { label: "DNS", duration: 12, tone: "dns" },
  { label: "Waiting", duration: 120, tone: "wait" },
  { label: "Download", duration: 28, tone: "receive" },
]} />`,
  ),
  "resizable-panels": example(
    "Split a view into panes that can be resized with a keyboard or pointer.",
    [
      "resizable split view",
      "drag to resize panes",
      "editor and preview split panels",
    ],
    "ResizablePanels, ResizablePanel, ResizableHandle",
    `<ResizablePanels aria-label="Editor and preview">
  <ResizablePanel id="editor">Editor</ResizablePanel>
  <ResizableHandle />
  <ResizablePanel id="preview">Preview</ResizablePanel>
</ResizablePanels>`,
  ),
  "scroll-area": example(
    "Constrain a long list or panel to its own scrollable viewport.",
    [
      "scrollable content panel",
      "custom scrollbar for a list",
      "limit list height with scrolling",
    ],
    "ScrollArea",
    `<ScrollArea className="h-48">
  <ul>{orders.map((order) => <li key={order}>{order}</li>)}</ul>
</ScrollArea>`,
    { params: "{ orders }: { orders: string[] }" },
  ),
  "scroll-expand": example(
    "Expand an image or video as the user scrolls through a section.",
    [
      "expand hero image on scroll",
      "scroll driven media reveal",
      "grow video while scrolling",
    ],
    "ScrollExpand",
    `<ScrollExpand src={imageUrl} alt="Warehouse aisle" />`,
    { params: "{ imageUrl }: { imageUrl: string }" },
  ),
  search: example(
    "Collect a query in a search form and submit it to your application.",
    [
      "site search box",
      "submit a text search",
      "search input with suggestions",
    ],
    "SearchBar",
    `<form action="/search">
  <SearchBar name="q" value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
  <button type="submit">Search</button>
</form>`,
    { state: 'const [query, setQuery] = useState("");', react: "useState" },
  ),
  "secret-reveal": example(
    "Mask a sensitive value until the user chooses to reveal it.",
    ["reveal masked api token", "show and hide secret", "mask a credential"],
    "SecretReveal",
    `<SecretReveal value={token} />`,
    { params: "{ token }: { token: string }" },
  ),
  select: example(
    "Select a single value from a dropdown field.",
    [
      "single select with placeholder",
      "pick one option from list",
      "choose a project from a select",
    ],
    "Select, SelectTrigger, SelectValue, SelectContent, SelectItem",
    `<Select defaultValue={["north"]}>
  <SelectTrigger aria-label="Region"><SelectValue placeholder="Choose a region" /></SelectTrigger>
  <SelectContent>
    <SelectItem value="north">North</SelectItem>
    <SelectItem value="south">South</SelectItem>
  </SelectContent>
</Select>`,
  ),
  skeleton: example(
    "Reserve space for content with a placeholder while data loads.",
    [
      "loading content placeholder",
      "skeleton screen for a list",
      "prevent loading layout shift",
    ],
    "Skeleton",
    `<div aria-busy="true" aria-label="Loading order details">
  <Skeleton className="mb-2 h-6 w-40" />
  <Skeleton className="h-4 w-64" />
</div>`,
  ),
  "slide-to-complete": example(
    "Ask the user to drag a control to complete an action.",
    ["swipe to confirm action", "drag to complete", "slide to approve"],
    "SlideToComplete",
    `<SlideToComplete label="Slide to acknowledge" onComplete={acknowledge} />`,
    { params: "{ acknowledge }: { acknowledge: () => void }" },
  ),
  slider: example(
    "Adjust a numeric value continuously or in fixed steps.",
    [
      "adjust volume with a slider",
      "numeric range slider",
      "slider with min max step",
    ],
    "Slider",
    `<Slider aria-label="Volume" defaultValue={40} min={0} max={100} step={5} />`,
  ),
  "sortable-list": example(
    "Let users reorder a list with keyboard or drag controls.",
    [
      "drag to reorder list",
      "sortable priorities",
      "reorder items with keyboard",
    ],
    "SortableList",
    `<SortableList
  items={items}
  getItemId={(item) => item.id}
  renderItem={(item) => item.label}
  onItemsChange={setItems}
/>`,
    {
      react: "useState",
      state:
        'const [items, setItems] = useState([{ id: "pack", label: "Pack order" }, { id: "ship", label: "Ship order" }]);',
    },
  ),
  "speech-recognition": example(
    "Transcribe speech from the microphone in supported browsers.",
    ["speech to text", "transcribe microphone input", "dictate into browser"],
    "SpeechRecognition",
    `<SpeechRecognition />`,
  ),
  "speech-synthesizer": example(
    "Read text aloud using browser speech synthesis.",
    ["text to speech", "read an article aloud", "synthesize a voice"],
    "SpeechSynthesizer",
    `<SpeechSynthesizer text="Your order is ready to collect." />`,
  ),
  spinner: example(
    "Indicate that work is in progress when completion time is unknown.",
    [
      "indeterminate loading spinner",
      "show activity indicator",
      "spinning loading icon",
    ],
    "Spinner",
    `<div role="status"><Spinner /> Loading orders…</div>`,
    { entry: "ui/spinner/animated" },
  ),
  "split-button": example(
    "Pair a primary action with a menu of related alternatives.",
    [
      "primary action with alternatives",
      "split save button",
      "show options beside a button",
    ],
    "SplitButton",
    `<SplitButton
  label="Save"
  onClick={save}
  items={[{ id: "draft", label: "Save as draft", onSelect: saveDraft }]}
/>`,
    {
      params:
        "{ save, saveDraft }: { save: () => void; saveDraft: () => void }",
    },
  ),
  table: example(
    "Lay out row and column data with semantic table headers.",
    [
      "simple semantic table",
      "render rows and column headers",
      "static data table markup",
    ],
    "Table, TableHead, TableBody, TableRow, TableHeader, TableCell",
    `<Table>
  <TableHeader><TableRow><TableHead scope="col">Order</TableHead></TableRow></TableHeader>
  <TableBody><TableRow><TableCell>ORD-1047</TableCell></TableRow></TableBody>
</Table>`,
  ),
  tabs: example(
    "Switch between related views within the same page.",
    [
      "switch between panels",
      "tabbed settings sections",
      "keyboard accessible tabs",
    ],
    "Tabs, TabsList, TabsTrigger, TabsContent",
    `<Tabs defaultValue="orders">
  <TabsList aria-label="Account">
    <TabsTrigger value="orders">Orders</TabsTrigger>
    <TabsTrigger value="billing">Billing</TabsTrigger>
  </TabsList>
  <TabsContent value="orders">Recent orders</TabsContent>
  <TabsContent value="billing">Saved payment methods</TabsContent>
</Tabs>`,
  ),
  "terminal-emulator": example(
    "Render a terminal session with distinct commands and output.",
    [
      "display terminal session",
      "show shell command transcript",
      "mock a command line window",
    ],
    "TerminalEmulator",
    `<TerminalEmulator lines={[
  { type: "command", text: "pnpm install" },
  { type: "output", text: "Dependencies installed." },
]} />`,
  ),
  "time-travel-inspector": example(
    "Step through application snapshots and compare changes over time.",
    [
      "replay state history",
      "compare application snapshots",
      "debug past state changes",
    ],
    "TimeTravelInspector",
    `<TimeTravelInspector snapshots={[
  { id: "start", label: "Cart opened", timestamp: 0, kind: "checkpoint", state: { count: 0 } },
  { id: "add", label: "Item added", timestamp: 1000, kind: "delta",
    changes: [{ op: "set", path: ["count"], value: 1 }] },
]} />`,
  ),
  timeline: example(
    "Present a sequence of dated events or milestones.",
    [
      "order status timeline",
      "show chronological milestones",
      "display delivery history",
    ],
    "Timeline, TimelineItem, TimelineIndicator, TimelineContent, TimelineTitle, TimelineDescription",
    `<Timeline>
  <TimelineItem>
    <TimelineIndicator />
    <TimelineContent>
      <TimelineTitle>Order placed</TimelineTitle>
      <TimelineDescription>January 5 at 09:00</TimelineDescription>
    </TimelineContent>
  </TimelineItem>
</Timeline>`,
  ),
  "timezone-select": example(
    "Let users search and choose an IANA timezone.",
    [
      "pick an iana timezone",
      "search timezones by city",
      "select timezone for scheduling",
    ],
    "TimezoneSelect",
    `<TimezoneSelect defaultValue="America/New_York" aria-label="Time zone" />`,
  ),
  toast: example(
    "Announce a short notification after an action completes.",
    [
      "toast after saving",
      "show transient notification",
      "success toast with provider",
    ],
    "ToastProvider, ToastViewport, useToast",
    `<ToastProvider>
  <SavedNotification />
  <ToastViewport />
</ToastProvider>`,
    {
      extra: `function SavedNotification() {
  const { toast } = useToast();
  return <button type="button" onClick={() => toast({ title: "Draft saved" })}>Show notification</button>;
}`,
    },
  ),
  toggle: example(
    "Turn a setting on or off with a switch.",
    [
      "switch",
      "on off switch",
      "toggle notification setting",
      "boolean setting control",
    ],
    "Toggle",
    `<Toggle aria-label="Order notifications" defaultChecked />`,
  ),
  toolbar: example(
    "Group common operations into a keyboard-navigable toolbar.",
    [
      "keyboard navigable action toolbar",
      "group editor controls",
      "toolbar with grouped buttons",
      "responsive toolbar overflow",
      "move excess actions into a menu",
    ],
    "Toolbar, ToolbarGroup, ToolbarButton, ToolbarOverflow",
    `<div className="space-y-4">
<Toolbar aria-label="Order actions">
  <ToolbarGroup>
    <ToolbarButton onClick={refresh}>Refresh</ToolbarButton>
    <ToolbarButton onClick={exportOrder}>Export</ToolbarButton>
  </ToolbarGroup>
</Toolbar>
<ToolbarOverflow
  aria-label="Responsive order actions"
  actions={[
    { id: "refresh", label: "Refresh orders", priority: 1, onAction: refresh },
    { id: "export", label: "Export order data", onAction: exportOrder },
  ]}
/>
</div>`,
    {
      params:
        "{ refresh, exportOrder }: { refresh: () => void; exportOrder: () => void }",
    },
  ),
  tooltip: example(
    "Explain an unfamiliar control on hover or keyboard focus.",
    [
      "show helper text on hover",
      "tooltip for an icon button",
      "help text on focus",
    ],
    "Tooltip, TooltipTrigger, TooltipContent",
    `<Tooltip>
  <TooltipTrigger><button type="button" aria-label="Delivery help">?</button></TooltipTrigger>
  <TooltipContent>Delivery times vary by destination.</TooltipContent>
</Tooltip>`,
  ),
  "tree-view": example(
    "Browse expandable hierarchical data such as folders.",
    [
      "folder tree navigation",
      "expand nested tree nodes",
      "display a file explorer tree",
    ],
    "TreeView",
    `<TreeView
  aria-label="Project files"
  defaultExpanded={["docs"]}
  data={[{ id: "docs", label: "docs", children: [{ id: "readme", label: "README.md" }] }]}
/>`,
  ),
  "typing-indicator": example(
    "Tell users when someone is composing a chat reply.",
    ["typing dots in chat", "show someone is typing", "chat reply indicator"],
    "TypingIndicator",
    `<div role="status" aria-label="Sam is typing"><TypingIndicator /></div>`,
  ),
  wizard: example(
    "Split a form into steps with content, progress, and navigation.",
    [
      "multi step form wizard",
      "guided onboarding form",
      "show wizard progress and steps",
    ],
    "Wizard, WizardContent, WizardNavigation, WizardProgress, WizardStep",
    `<Wizard>
  <WizardProgress />
  <WizardContent>
    <WizardStep id="contact" title="Contact">
      <label>Email <input type="email" name="email" /></label>
    </WizardStep>
    <WizardStep id="review" title="Review">Review your information.</WizardStep>
  </WizardContent>
  <WizardNavigation />
</Wizard>`,
  ),
  "world-clock": example(
    "Display the local time for a set of cities or IANA timezones.",
    [
      "world clock for multiple cities",
      "compare local times across timezones",
      "show office time zones",
    ],
    "WorldClock",
    `<WorldClock zones={["America/New_York", "Europe/London", "Asia/Kolkata"]} />`,
  ),
};

export const catalogSearchExamples = Object.fromEntries(
  Object.entries(examples).map(
    ([
      name,
      {
        description,
        tasks,
        imports,
        jsx,
        entry,
        packageOnly,
        params = "",
        react,
        state,
        extra,
      },
    ]) => {
      const packageImport = `${packageName}/${entry ?? `ui/${name}`}`;
      const importLines = [
        react && `import { ${react} } from "react";`,
        `import { ${imports} } from "${packageImport}";`,
      ].filter(Boolean);
      const jsxLines = jsx
        .split("\n")
        .map((line) => `    ${line}`)
        .join("\n");
      const code = [
        '"use client";',
        importLines.join("\n"),
        extra,
        `export default function Example(${params}) {\n${state ? `  ${state}\n\n` : ""}  return (\n${jsxLines}\n  );\n}`,
      ]
        .filter(Boolean)
        .join("\n\n");

      return [
        name,
        { description, tasks, code, ...(packageOnly && { packageImport }) },
      ];
    },
  ),
);
