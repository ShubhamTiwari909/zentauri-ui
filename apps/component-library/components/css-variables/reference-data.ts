import { DesignSystem } from "@zentauri-ui/zentauri-components/design-system/facade";

import { decryptedTextCssVariables } from "./data/decrypted-text";
import { scrollExpandCssVariables } from "./data/scroll-expand";
import { electricBorderCssVariables } from "./data/electric-border";
import { glassCardCssVariables } from "./data/glass-card";
import { maskedHeadingCssVariables } from "./data/masked-heading";
import { accordionCssVariables } from "./data/accordion";
import { activityFeedCssVariables } from "./data/activity-feed";
import { apiEndpointCardCssVariables } from "./data/api-endpoint-card";
import { alertCssVariables } from "./data/alert";
import { animatedNumberCssVariables } from "./data/animated-number";
import { avatarCssVariables } from "./data/avatar";
import { badgeCssVariables } from "./data/badge";
import { bentoGridCssVariables } from "./data/bento-grid";
import { resizablePanelsCssVariables } from "./data/resizable-panels";
import { fieldCssVariables } from "./data/field";
import { gridCssVariables } from "./data/grid";
import { breadcrumbCssVariables } from "./data/breadcrumb";
import { buttonsCssVariables } from "./data/buttons";
import { calendarCssVariables } from "./data/calendar";
import { cardCssVariables } from "./data/card";
import { carouselCssVariables } from "./data/carousel";
import { checkboxCssVariables } from "./data/checkbox";
import { circularMenuCssVariables } from "./data/circular-menu";
import { codeBlockCssVariables } from "./data/code-block";
import { codeDiffCssVariables } from "./data/code-diff";
import { consoleViewerCssVariables } from "./data/console-viewer";
import { comboboxCssVariables } from "./data/combobox";
import { commandCssVariables } from "./data/command";
import { contextMenuCssVariables } from "./data/context-menu";
import { copyButtonCssVariables } from "./data/copy-button";
import { datePickerCssVariables } from "./data/date-picker";
import { dividerCssVariables } from "./data/divider";
import { drawerCssVariables } from "./data/drawer";
import { dropdownCssVariables } from "./data/dropdown";
import { dynamicStepperCssVariables } from "./data/dynamic-stepper";
import { emptyStateCssVariables } from "./data/empty-state";
import { fileUploadCssVariables } from "./data/file-upload";
import { gaugeCssVariables } from "./data/gauge";
import { hashGeneratorCssVariables } from "./data/hash-generator";
import { inputsCssVariables } from "./data/inputs";
import { jsonViewerCssVariables } from "./data/json-viewer";
import { terminalEmulatorCssVariables } from "./data/terminal-emulator";
import { apiResponseViewerCssVariables } from "./data/api-response-viewer";
import { httpRequestViewerCssVariables } from "./data/http-request-viewer";
import { httpStatusBadgeCssVariables } from "./data/http-status-badge";
import { imageCompareCssVariables } from "./data/image-compare";
import { requestTimelineViewerCssVariables } from "./data/request-timeline-viewer";
import { kbdCssVariables } from "./data/kbd";
import { logViewerCssVariables } from "./data/log-viewer";
import { marqueeCssVariables } from "./data/marquee";
import { modalCssVariables } from "./data/modal";
import { networkStatusCssVariables } from "./data/network-status";
import { neuralGraphCssVariables } from "./data/neural-graph";
import { orbitSystemCssVariables } from "./data/orbit-system";
import { otpInputCssVariables } from "./data/otp-input";
import { packageInstallCommandCssVariables } from "./data/package-install-command";
import { paginationCssVariables } from "./data/pagination";
import { passwordStrengthMeterCssVariables } from "./data/password-strength-meter";
import { popoverCssVariables } from "./data/popover";
import { progressCssVariables } from "./data/progress";
import { product3DCssVariables } from "./data/product-3d";
import { qrCodeCssVariables } from "./data/qr-code";
import { qrScannerCssVariables } from "./data/qr-scanner";
import { radioGroupCssVariables } from "./data/radio-group";
import { ratingCssVariables } from "./data/rating";
import { scrollAreaCssVariables } from "./data/scroll-area";
import { secretRevealCssVariables } from "./data/secret-reveal";
import { searchCssVariables } from "./data/search";
import { selectCssVariables } from "./data/select";
import { skeletonCssVariables } from "./data/skeleton";
import { slideToCompleteCssVariables } from "./data/slide-to-complete";
import { sliderCssVariables } from "./data/slider";
import { sortableListCssVariables } from "./data/sortable-list";
import { speechRecognitionCssVariables } from "./data/speech-recognition";
import { speechSynthesizerCssVariables } from "./data/speech-synthesizer";
import { spinnerCssVariables } from "./data/spinner";
import { tableCssVariables } from "./data/table";
import { tabsCssVariables } from "./data/tabs";
import { timeTravelInspectorCssVariables } from "./data/time-travel-inspector";
import { timelineCssVariables } from "./data/timeline";
import { toastCssVariables } from "./data/toast";
import { toggleCssVariables } from "./data/toggle";
import { changeImpactExplorerCssVariables } from "./data/change-impact-explorer";
import { toolbarCssVariables } from "./data/toolbar";
import { tooltipCssVariables } from "./data/tooltip";
import { treeViewCssVariables } from "./data/tree-view";
import { typingIndicatorCssVariables } from "./data/typing-indicator";
import { typographyCssVariables } from "./data/typography";

import type { CssVariableReference, CssVariableToken } from "./reference-types";

function referenceFromDesignSystem(
  slug: string,
  description: string,
): CssVariableReference {
  const component = DesignSystem.getComponent(slug);
  if (!component) {
    throw new Error(
      `Missing design system component for CSS variables: ${slug}`,
    );
  }

  const lightVariables: CssVariableToken[] = [];
  const darkExamples: CssVariableToken[] = [];

  for (const { name, fallback, theme } of component.variables()) {
    if (!name.startsWith(`--zui-${slug}-`)) continue;

    const variables = theme === "dark" ? darkExamples : lightVariables;
    variables.push([name.slice("--zui-".length), fallback]);
  }

  return {
    title: `${component.title} CSS variables`,
    description,
    lightVariables,
    darkExamples,
    darkVariableCount: darkExamples.length,
  };
}

export const cssVariableReferences = {
  "activity-heatmap": referenceFromDesignSystem(
    "activity-heatmap",
    "Explore daily counts in a calendar grid. Select a cell or navigate between dates with the arrow keys.",
  ),
  "timeline-scrubber": referenceFromDesignSystem(
    "timeline-scrubber",
    "Preview chapters and seek through recordings using a pointer or keyboard. Pointer changes commit when you release the control.",
  ),
  "kanban-board": referenceFromDesignSystem(
    "kanban-board",
    "Organize and move tasks across project columns. Drag a card, use its Move control, or switch to a list while keeping the selected task in view.",
  ),
  "glass-shatter": referenceFromDesignSystem(
    "glass-shatter",
    "Fragment a surface into glass shards and restore it with a button.",
  ),
  "silk-page": referenceFromDesignSystem(
    "silk-page",
    "Pull a soft surface toward the pointer with a fabric-like tilt and skew.",
  ),
  "flashlight-mode": referenceFromDesignSystem(
    "flashlight-mode",
    "Move a spotlight across a scene to reveal its contents.",
  ),
  "pour-scroll": referenceFromDesignSystem(
    "pour-scroll",
    "Fill a vessel as a scroll container advances.",
  ),
  "pond-ripple": referenceFromDesignSystem(
    "pond-ripple",
    "Send concentric ripples across a surface from a tap or click.",
  ),
  "photo-trail": referenceFromDesignSystem(
    "photo-trail",
    "Stamp a short trail from caller-supplied images as a pointer moves.",
  ),
  "sunset-scroll": referenceFromDesignSystem(
    "sunset-scroll",
    "Crossfade a dusk scene into night as a scroll container advances.",
  ),
  "follow-text": referenceFromDesignSystem(
    "follow-text",
    "Turn lettering toward the pointer with a short per-letter stagger.",
  ),
  "book-flip": referenceFromDesignSystem(
    "book-flip",
    "Navigate React content with a page turn and accessible previous and next controls.",
  ),
  "liquid-glass": referenceFromDesignSystem(
    "liquid-glass",
    "Place a translucent glass surface over a backdrop that moves with scroll progress.",
  ),
  accordion: accordionCssVariables,
  "activity-feed": activityFeedCssVariables,
  alert: alertCssVariables,
  "animated-number": animatedNumberCssVariables,
  "audio-player": referenceFromDesignSystem(
    "audio-player",
    "Theme the player surface, playback controls, waveform, and time labels.",
  ),
  avatar: avatarCssVariables,
  badge: badgeCssVariables,
  "bento-grid": bentoGridCssVariables,
  field: fieldCssVariables,
  grid: gridCssVariables,
  "resizable-panels": resizablePanelsCssVariables,
  breadcrumb: breadcrumbCssVariables,
  buttons: buttonsCssVariables,
  calendar: calendarCssVariables,
  card: cardCssVariables,
  "electric-border": electricBorderCssVariables,
  "glass-card": glassCardCssVariables,
  carousel: carouselCssVariables,
  checkbox: checkboxCssVariables,
  "circular-menu": circularMenuCssVariables,
  "code-block": codeBlockCssVariables,
  "code-diff": codeDiffCssVariables,
  "console-viewer": consoleViewerCssVariables,
  combobox: comboboxCssVariables,
  command: commandCssVariables,
  "confirmation-dialog": referenceFromDesignSystem(
    "confirmation-dialog",
    "Theme confirmation surfaces, action buttons, and focus states across appearances.",
  ),
  "context-menu": contextMenuCssVariables,
  "copy-button": copyButtonCssVariables,
  "data-table": referenceFromDesignSystem(
    "data-table",
    "Theme the toolbar, column controls, and table status messages. The table cells use the Table component tokens.",
  ),
  "date-picker": datePickerCssVariables,
  "decrypted-text": decryptedTextCssVariables,
  divider: dividerCssVariables,
  drawer: drawerCssVariables,
  dropdown: dropdownCssVariables,
  "dynamic-stepper": dynamicStepperCssVariables,
  "empty-state": emptyStateCssVariables,
  "file-upload": fileUploadCssVariables,
  "response-actions": referenceFromDesignSystem(
    "response-actions",
    "Customize action text, hover backgrounds, selected ratings and clipboard errors.",
  ),
  "streaming-response": referenceFromDesignSystem(
    "streaming-response",
    "Style response text, inline code and code blocks.",
  ),
  "date-time-picker": referenceFromDesignSystem(
    "date-time-picker",
    "Customize the control surface, borders, text and validation color.",
  ),
  "availability-picker": referenceFromDesignSystem(
    "availability-picker",
    "Style slot borders, selection backgrounds, labels and radio indicators.",
  ),
  "agenda-list": referenceFromDesignSystem(
    "agenda-list",
    "Style date headings, event borders and the active event highlight.",
  ),
  "validation-summary": referenceFromDesignSystem(
    "validation-summary",
    "Customize the error panel, text and focus ring.",
  ),
  "upload-queue": referenceFromDesignSystem(
    "upload-queue",
    "Theme queue rows, file picker focus and errors.",
  ),
  gauge: gaugeCssVariables,
  "hash-generator": hashGeneratorCssVariables,
  inputs: inputsCssVariables,
  "json-viewer": jsonViewerCssVariables,
  "terminal-emulator": terminalEmulatorCssVariables,
  "api-endpoint-card": apiEndpointCardCssVariables,
  "api-response-viewer": apiResponseViewerCssVariables,
  "http-request-viewer": httpRequestViewerCssVariables,
  "http-status-badge": httpStatusBadgeCssVariables,
  "image-compare": imageCompareCssVariables,
  "request-timeline-viewer": requestTimelineViewerCssVariables,
  kbd: kbdCssVariables,
  "log-viewer": logViewerCssVariables,
  marquee: marqueeCssVariables,
  "masked-heading": maskedHeadingCssVariables,
  modal: modalCssVariables,
  "network-status": networkStatusCssVariables,
  "neural-graph": neuralGraphCssVariables,
  "prompt-composer": referenceFromDesignSystem(
    "prompt-composer",
    "Theme the prompt composer surface, focus, and appearance palettes.",
  ),
  "conversation-thread": referenceFromDesignSystem(
    "conversation-thread",
    "Theme the conversation thread surface, focus, and appearance palettes.",
  ),
  "tool-approval-card": referenceFromDesignSystem(
    "tool-approval-card",
    "Theme the tool approval card surface, focus, and appearance palettes.",
  ),
  "source-citation": referenceFromDesignSystem(
    "source-citation",
    "Theme the source citation surface, focus, and appearance palettes.",
  ),
  "time-field": referenceFromDesignSystem(
    "time-field",
    "Theme the time field surface, focus, and appearance palettes.",
  ),
  "color-picker": referenceFromDesignSystem(
    "color-picker",
    "Theme the color picker surface, focus, and appearance palettes.",
  ),
  "input-group": referenceFromDesignSystem(
    "input-group",
    "Theme the input group surface, interactive states, and appearance palettes.",
  ),
  "mention-input": referenceFromDesignSystem(
    "mention-input",
    "Theme the mention input surface, interactive states, and appearance palettes.",
  ),
  "toggle-group": referenceFromDesignSystem(
    "toggle-group",
    "Theme the toggle group surface, interactive states, and appearance palettes.",
  ),
  "month-picker": referenceFromDesignSystem(
    "month-picker",
    "Theme the month picker surface, interactive states, and appearance palettes.",
  ),
  menubar: referenceFromDesignSystem(
    "menubar",
    "Theme the menubar surface, interactive states, and appearance palettes.",
  ),
  "bottom-navigation": referenceFromDesignSystem(
    "bottom-navigation",
    "Theme the bottom navigation surface, interactive states, and appearance palettes.",
  ),
  "story-viewer": referenceFromDesignSystem(
    "story-viewer",
    "Theme the story viewer surface and interactive states.",
  ),
  "swipe-actions": referenceFromDesignSystem(
    "swipe-actions",
    "Theme the swipe actions surface and interactive states.",
  ),
  "reaction-bar": referenceFromDesignSystem(
    "reaction-bar",
    "Theme the reaction bar surface and interactive states.",
  ),
  "wheel-picker": referenceFromDesignSystem(
    "wheel-picker",
    "Theme the wheel picker surface and interactive states.",
  ),
  "short-video-feed": referenceFromDesignSystem(
    "short-video-feed",
    "Theme the short video feed surface and interactive states.",
  ),
  "visual-preset-picker": referenceFromDesignSystem(
    "visual-preset-picker",
    "Theme the visual preset picker surface and interactive states.",
  ),
  "number-field": referenceFromDesignSystem(
    "number-field",
    "Theme the number editor, increment and decrement controls, and validation messages.",
  ),
  "filter-builder": referenceFromDesignSystem(
    "filter-builder",
    "Theme rule groups and the filter controls.",
  ),
  "rich-text-field": referenceFromDesignSystem(
    "rich-text-field",
    "Theme the editor surface, formatting toolbar, links, placeholder, and focus state.",
  ),
  "orbit-system": orbitSystemCssVariables,
  "otp-input": otpInputCssVariables,
  "package-install-command": packageInstallCommandCssVariables,
  pagination: paginationCssVariables,
  "password-strength-meter": passwordStrengthMeterCssVariables,
  popover: popoverCssVariables,
  progress: progressCssVariables,
  "product-3d": product3DCssVariables,
  "qr-code": qrCodeCssVariables,
  "qr-scanner": qrScannerCssVariables,
  "radio-group": radioGroupCssVariables,
  rating: ratingCssVariables,
  "release-beacon": referenceFromDesignSystem(
    "release-beacon",
    "Theme the panel or customize the accent, tint, outline, and fill for each palette.",
  ),
  "relative-time": referenceFromDesignSystem(
    "relative-time",
    "Theme the relative timestamp badge and its appearance variants.",
  ),
  "scroll-area": scrollAreaCssVariables,
  "scroll-expand": scrollExpandCssVariables,
  "secret-reveal": secretRevealCssVariables,
  search: searchCssVariables,
  select: selectCssVariables,
  sidebar: referenceFromDesignSystem(
    "sidebar",
    "Theme the sidebar surface, group labels, and navigation links in their default, hover, and active states.",
  ),
  skeleton: skeletonCssVariables,
  "slide-to-complete": slideToCompleteCssVariables,
  slider: sliderCssVariables,
  "sortable-list": sortableListCssVariables,
  "speech-recognition": speechRecognitionCssVariables,
  "speech-synthesizer": speechSynthesizerCssVariables,
  "split-button": referenceFromDesignSystem(
    "split-button",
    "Theme the divider and menu width. Use the Button and Dropdown variables to theme the underlying controls.",
  ),
  spinner: spinnerCssVariables,
  table: tableCssVariables,
  tabs: tabsCssVariables,
  "tag-input": referenceFromDesignSystem(
    "tag-input",
    "Theme the input surface, tag chips, remove buttons, and validation messages.",
  ),
  "time-travel-inspector": timeTravelInspectorCssVariables,
  timeline: timelineCssVariables,
  "timezone-select": referenceFromDesignSystem(
    "timezone-select",
    "Theme the trigger, searchable menu, timezone options, and UTC offset chips.",
  ),
  toast: toastCssVariables,
  toggle: toggleCssVariables,
  "tool-run-card": referenceFromDesignSystem(
    "tool-run-card",
    "Theme tool run surfaces, detail controls, and pending, running, succeeded, and failed status badges.",
  ),
  "change-impact-explorer": changeImpactExplorerCssVariables,
  toolbar: toolbarCssVariables,
  tooltip: tooltipCssVariables,
  "tree-view": treeViewCssVariables,
  "typing-indicator": typingIndicatorCssVariables,
  typography: typographyCssVariables,
  wizard: referenceFromDesignSystem(
    "wizard",
    "Theme wizard appearance palettes, progress indicators, and sidebar steps.",
  ),
  "world-clock": referenceFromDesignSystem(
    "world-clock",
    "Theme clock cards, time and date labels, UTC offsets, and day or night indicators.",
  ),
} as const satisfies Record<string, CssVariableReference>;

export type CssVariableReferenceSlug = keyof typeof cssVariableReferences;
