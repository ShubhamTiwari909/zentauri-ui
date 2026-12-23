# @zentauri-ui/zentauri-components Changelog

## 3.5.0

### Minor Changes

- 7444b3f: Add the Account Recovery recipe to the CLI and interactive docs. Walk through a password reset, handle an expired link and confirm a replacement password.
- 9b6f326: Add Agenda List to the component package, CLI and interactive docs. Show scheduled events in chronological order with local day headings, overnight end dates and optional actions.
- 1b14c15: Add the Analytics Dashboard recipe to the CLI and interactive docs. Explore daily revenue, average order value and sortable orders with one shared date range.

  Initialize responsive charts with the measured frame size to prevent invalid dimensions on first render.

- 074e993: Add the API Explorer recipe to the CLI and interactive docs. Inspect HTTP requests, response headers, status codes and timing using local job fixtures.
- 1972bde: Add the Appointment Booking recipe to the CLI and interactive docs. Find a consultation across time zones, reserve a slot and manage your bookings in a local agenda.
- e14c90c: Add Availability Picker to the component package, CLI and interactive docs. Choose one appointment slot from a list grouped by local day, with unavailable times clearly marked.
- 13f4507: Add Date Time Picker to the component package, CLI and interactive docs. Choose a local date, time and named time zone, then resolve the selection to a UTC instant.
- 20b0a3f: Install editable TSX with `zentauri-ui add recipe <name>`. Preview files with `--dry-run` or copy dependencies with `--vendor`. Existing edits are protected.
- 92c42e0: Add the Live Job Monitor recipe to the CLI and interactive docs. Track catalog indexing with progress updates, searchable worker logs and a retry action.
- d619a31: Add the Login and OTP recipe to the CLI and interactive docs. Try passwordless sign-in with an email address and a six-digit demo code.
- f761af6: Add the Onboarding Wizard recipe to the CLI and interactive docs. Set up a profile and workspace in three steps with inline validation and a final review.
- d6e584f: Add Release Beacon, a responsive deployment confirmation with an optional animated entry, emerald, blue, violet, and slate appearances, light and dark tokens, and CLI vendoring support.
- ea7b9e8: Add Response Actions to the component package, CLI and interactive docs. Copy an assistant reply, retry generation, stop a stream or rate an answer.
- d10b5ba: Control DataTable search, sorting, page and page size with a server-side query. Supply one page and the matching total, retain selected IDs across pages and apply bulk actions to the loaded page.
- 8f6a787: Add Streaming Response to the component package, CLI and interactive docs. Render partial assistant replies as formatted text with numbered citations or switch to the original plain text.
- 8cc2aa4: Add the Support Assistant recipe to the CLI and interactive docs. Compose a support chat with streamed replies, numbered sources, plain text and per-answer feedback.
- b371559: Add numeric comparisons, calendar dates, inclusive ranges and empty checks to Filter Builder. Pass the field definitions as the third argument to `matchesFilter` for typed evaluation. Existing text and choice filters remain compatible.
- 847c36b: Add Upload Queue with bounded concurrency, per-file progress, cancellation, retry, size and type constraints, and an app-owned transfer callback. Explore folder navigation and queued uploads in the File Manager recipe.
- 3094a0e: Add Validation Summary with linked field errors, form-wide messages and opt-in focus on failed submissions.
- 7fae80b: Add the Workspace Settings recipe to the CLI and interactive docs. Autosave a workspace name and weekly digest preference, preview viewer access and confirm a reset.

### Patch Changes

- 1ca6888: Keep Filter Builder dropdown arrows centered alongside range inputs and validation messages. Stack controls in narrow filter groups to keep labels readable.
- 681521c: Balance response actions on narrow screens, align availability slots across dates, and keep agenda times with their offsets. Improve responsive layouts in the support assistant and appointment booking recipes.
- 5045ac2: Find Toggle, Breadcrumb, Data Table and Combobox by searching for switch, breadcrumbs, data grid and autocomplete in the CLI.

## 3.4.0

### Minor Changes

- f6c52b5: Add Filter Builder with nested AND and OR groups, configurable text and choice fields, and helpers to validate and apply saved filter trees. Add an Issue Triage recipe that demonstrates drawer-based editing, shareable filters, and locally saved views.

## 3.3.1

### Patch Changes

- Refresh Accordion disclosure styling with clearer state indicators and improved spacing. Refine SearchBar and SearchSuggestionList with direction-aware alignment, clearer result groups, and more visible keyboard selection. The docs alphabetize navigation and catalog cards, add five recipe cards after Motion Lab, and fix the Bento Grid preview at narrow widths.

## 3.3.0

### Minor Changes

- Add Rich Text Field with configurable formatting, H1–H6, text size and color, KaTeX equations, and code highlighting with a language picker. Store and validate versioned JSON, render it with the server-compatible RichTextContent component, or export HTML or plain text. The docs include Edit, Preview, and JSON tabs and a Markdown route.

### Patch Changes

- Fix Gallery Lightbox slides displaying blank when navigating between images.

## 3.2.0

### Minor Changes

- Add token-based appearance options to Kanban Board, Timeline Scrubber, and Activity Heatmap, with live controls in their previews.

  Refresh the Inbox, Saved Views, and Gallery Lightbox recipes. The CLI reports recipe peer dependencies and chart prop metadata. If you copied these recipes into your project, review and apply the updates to your local source.

## 3.1.0

### Minor Changes

- a126cc4: Add Kanban Board, Timeline Scrubber, Activity Heatmap, and ToolbarOverflow. Add useSelection, useQueryState, useOverflowItems, and usePanZoom. Data Table now supports shift-click range selection across visible rows. The Filter Bar recipe now preserves filters in shareable URLs. Explore the inbox, saved views, gallery lightbox, and animated list-to-board examples in the docs.

## 3.0.1

### Patch Changes

- Add npm keywords for React 19, Tailwind CSS v4, Framer Motion, motion primitives, UI components, and React hooks. Include a typography usage example in CLI search and info output.

## 3.0.0

### Major Changes

- deb4cc1: Zentauri UI 3.0 adds 34 UI entries, four hooks, and four animation entries since 2.18.0.
  - **Workflow and AI UI:** Conversation Thread, Prompt Composer, Source Citation, Time Field, Tool Approval Card, and Color Picker. The Agent Workspace recipe shows how to compose these primitives into a complete workflow.
  - **Form and navigation primitives:** Input Group, Mention Input, Toggle Group, Month Picker, Menubar, and Bottom Navigation.
  - **Motion Lab:** Book Flip, Flashlight Mode, Follow Text, Glass Shatter, Liquid Glass, Photo Trail, Pond Ripple, Pour Scroll, Silk Page, and Sunset Scroll.
  - **Workflow hooks:** `useAbortableTask`, `useAutosave`, `useEventSource`, and `useScrollAnchor`.
  - **Animation entries:** List Presence, Shared Layout Transition, Auto Height Collapse, and Status Transition.
  - **CLI and docs:** Search the component catalog by task, get structured results from `search --json` and `info --json`, and find recipe dependencies and component CSS variables from the docs.

  Update with `pnpm add @zentauri-ui/zentauri-components@3.0.0`. If you vendor source with the CLI, review and apply updates to your local copies separately.

### Minor Changes

- aa26e5b: Add Story Viewer, Swipe Actions, Reaction Bar, Wheel Picker, Short Video Feed, and Visual Preset Picker with theme tokens, keyboard controls, interactive examples, and CLI support.
- e4600ca: Add Confirmation Dialog with 26 appearances, accessible keyboard behavior, and pending and retry states for async actions. Include a task-based CLI entry and an interactive async delete example.
- d7d12bc: Add the Filter Bar recipe for filtering an orders table by date range and multiple statuses. Expose the copyable example and dependency information through CLI search and info.

  Add spacing to the built-in Confirmation Dialog trigger.

- db8a05e: Add Number Field with 26 light and dark appearances, optional bounds, keyboard and button stepping, and controlled or uncontrolled values. Include an interactive quantity example and task-based CLI discovery.
- 6e642fd: Add a responsive Sidebar with 26 light and dark appearances and an interactive App Shell example. Add task-based CLI search and machine-readable component details with usage examples.
- 653a3e1: Add ZuiElectricBorder, an original SVG electric frame with theme-aware appearances, cursor surges, activation pulses, bounded sparks, and a static reduced-motion fallback. Include CLI installation, public types and tokens, and the interactive documentation preview.
- 0c61ad2: Add Tag Input with 26 light and dark appearances, keyboard removal, paste-to-add, and validation for individual tags. Include an interactive email example and task-based CLI discovery.
- 809c0f7: Add Tool Run Card with 26 light and dark appearances, four tool execution states, expandable input and output, and an optional retry action. Include an Agent Run Inspector example and task-based CLI discovery.

  Give the Filter Bar status menu more room and stack the filters on small screens.

## 2.18.0

### Minor Changes

- 97b0e7d: Add `DecryptedText` (`@zentauri-ui/zentauri-components/ui/decrypted-text`): text that cycles random glyphs and resolves into the real string without shifting the line. It decodes on mount, in view, or on hover and keyboard focus. Letters resolve from the start, end, centre or at random, or all together after a set number of steps, and land with a scramble, fade or flip effect. The real text stays in a visually hidden copy for assistive tech, and the server HTML is deterministic. Reduced motion and no-script environments show the final text. No animation dependency is required.
- 1f99485: Add `MaskedHeading` (`@zentauri-ui/zentauri-components/ui/masked-heading`): a semantic `h1`–`h6` whose words act as windows onto an image, a muted looping video, or a token-driven gradient mesh. Words rise out of their own line masks, or the media wipes or fades in, on mount or once the heading scrolls into view. Afterwards the media drifts slowly and slides under the letters with a mouse or pen. The entrance runs on one dependency-free animation loop that pauses off-screen. Reduced-motion preferences, forced colors and no-script environments all fall back to the final, readable heading.
- 97b0e7d: Add `ScrollExpand` (`@zentauri-ui/zentauri-components/ui/scroll-expand`): a sticky section whose rounded image or video frame grows to full bleed as the page, or the component itself, scrolls. Its headline lifts away and overlay content fades in, then holds before the section releases. The layout is pure CSS, so there is no shift after hydration. One time-smoothed animation loop writes only clip-path, transforms and opacity, and stops once settled. Hidden overlay content stays inert, video plays only on screen, and reduced motion shows the expanded composition without pinning or scroll-linked movement.

## 2.17.0

### Minor Changes

- e043423: Add useDebouncedCallback with stable trailing-edge scheduling, cancel/flush controls, reactive pending state and automatic unmount cleanup. Includes typed argument/result inference, an autosave preview and source vendoring through the hooks entry.
- b5bd94a: Add typography scale, font, rhythm and code-surface tokens while preserving default styles. Extend Heading and Text with display/fluid sizing, alignment, weight, leading, tracking, wrapping, readable widths, text presets, mono fonts and tabular numerals. Add Strong, Emphasis, Small and VisuallyHidden with native semantics and ref support.
- 5dd8867: Add Mark and literal Unicode-aware HighlightText, CSS-only TruncateText, and native ExpandableText disclosure. Introduce useTextOverflow with callback refs, collapsed-state measurement, resize/font observation and deterministic initial output. Includes paired theme tokens, typography/hook previews and transitive source-vendoring support.
- ffaa8b3: Add useNumberFormat with deterministic locale defaults, native Intl format/parts output and a bounded formatter cache. Add static NumberText with native refs/attributes, tabular typography, separate Intl formatting options and optional part styling. Includes numeric/hook previews and transitive source-vendoring support without a Motion dependency.
- 0308a38: Add Time Travel Inspector with checkpoint-based history, synchronized state and visual previews, snapshot comparison, bookmarks, and historical-state callbacks.

  Expose the pure history helpers through the server-safe `ui/time-travel-inspector/history` entry, with immutable snapshot types, typed change variants, and nonempty removal paths.

- 9b039a2: Add Change Impact Explorer with cycle-safe dependency traversal, explanation paths, before/after comparisons, accessible selection, bounded rendering, and a server-safe graph helper entry.
- 1710882: Add Prose for scoped rendered HTML/MDX styling, TextLink for native navigation with underline/focus styles and external indicators, and responsive DescriptionList compound primitives. Includes paired theme tokens, content previews and source-vendoring support in the existing typography entry.
- 1f6b562: Add scoped native Footnotes with explicit references and backlinks, a plain-text reading-time estimator with configurable speed and locale-aware/approximate counting, and exported heading-permalink/drop-cap class recipes. Includes paired theme tokens, article examples and source-vendoring coverage in the existing typography entry. CMS extraction/editor integration remains separate.

## 2.16.0

### Minor Changes

- cbff7f0: Add accessible Form and Field primitives with connected labels, descriptions, errors, native field groups, responsive layouts, and paired theme tokens.
- dfe95a4: Add ResizablePanels, ResizablePanel, and ResizableHandle for nested horizontal and vertical workspaces, with controlled percentages, constraints, collapse and restore, pointer and keyboard resizing, RTL support, paired theme tokens, and source vendoring.
- f5fb240: Add Grid and GridItem for responsive fixed, auto-fit/auto-fill, and named-area CSS layouts. Includes one-item-per-row mobile stacking by default with a stackOnMobile opt-out, mobile-safe spans, independent spacing, semantic wrappers, themeable item surfaces, and source-vendoring support without an animation dependency.
- 2df603f: Add accessible Toolbar primitives with roving keyboard navigation, horizontal and vertical layouts, RTL support, formatting toggles, composable controls, and paired light/dark theme tokens.

## 2.15.0

### Minor Changes

- 5603eb1: Add a data-driven Activity Feed component with grouped actor, verb, and object events, themeable appearances, and preview documentation.
- bd5d9c4: Add Product 3D with GLB and glTF viewing, lighting presets, hotspots, camera controls, fullscreen, and poster fallback.
- 86205a5: Add the interactive Orbit System compound component with layered orbital rings, camera controls, selection, and themeable appearances.
- c9c7934: Add ZuiGlassCard with glass, crystal, and frosted materials, pointer tilt, dynamic glare, composable content, motion preferences, and preview documentation.
- f2c0482: Add an interactive Neural Graph component with 3D projection, clustering, selection, camera controls, and animated data flow.

## 2.15.0

### Minor Changes

- 22c9191: Add the accessible Gauge component with radial and dial variants, custom ranges and value formatting, tokenized appearances, and documentation.
- e68b87e: Add an accessible Image Compare component with pointer and keyboard controls, controlled and uncontrolled positions, tokenized appearances, and documentation.

## 2.14.0

### Minor Changes

- 774da04: Add the SortableList component: a reorderable list with native drag-and-drop, accessible move buttons, and modifier+arrow keyboard reordering that stays available when the buttons are hidden. Ships the `--zui-sortable-list-*` token contract across 15 appearances plus `glass` and three gradients, in sm/md/lg sizes.

## 2.2.0

### Minor Changes

- 398393d: Add compact global theme tokens and generated theme CSS support for the Zentauri UI token system.

## 2.0.0

### Major Changes

#### Extender hooks list

- useEventListener Fundamental utility — safely attach/remove any DOM event
- usePrevious Track previous value across renders — very common pattern
- useInterval / useTimeout Safe, cleanup-aware timer hooks
- useCountdown Countdown timer with pause/resume
- useKeyPress / useHotkeys Keyboard shortcut management
- useScrollPosition Track scroll X/Y (differs from useInView)
- useCookie Cookie read/write with reactive updates
- useGeolocation Browser geolocation with permission state
- useLongPress Long-press gesture support
- useVirtualList Virtual scrolling for large lists (critical for performance)
- useIdleTimeout Detect user inactivity (session management)

## 1.9.0

### Minor Changes

- introduced dark variant checker script and minor codebase changes

## 1.8.42

### Patch Changes

- 74403ce: Add npm trust metadata, package license/changelog files, and Changesets release infrastructure.

All notable changes to this package will be documented in this file.

This project uses [Changesets](https://github.com/changesets/changesets) for versioning and release notes. Add a changeset with `pnpm changeset` for every user-facing package change.

## 1.8.41

Initial changelog baseline for the published package. Earlier release history is available on GitHub Releases:

<https://github.com/ShubhamTiwari909/zentauri-ui/releases>
