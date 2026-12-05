import { referenceFromDesignSystem } from "./reference-from-design-system";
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

import type { CssVariableReference } from "./reference-types";

export const cssVariableReferences = {
  "glass-shatter": referenceFromDesignSystem(
    "glass-shatter",
    "Glass Shatter",
    "Fragment a surface into glass shards and restore it with a button.",
  ),
  "silk-page": referenceFromDesignSystem(
    "silk-page",
    "Silk Page",
    "Pull a soft surface toward the pointer with a fabric-like tilt and skew.",
  ),
  "flashlight-mode": referenceFromDesignSystem(
    "flashlight-mode",
    "Flashlight Mode",
    "Move a spotlight across a scene to reveal its contents.",
  ),
  "pour-scroll": referenceFromDesignSystem(
    "pour-scroll",
    "Pour Scroll",
    "Fill a vessel as a scroll container advances.",
  ),
  "pond-ripple": referenceFromDesignSystem(
    "pond-ripple",
    "Pond Ripple",
    "Send concentric ripples across a surface from a tap or click.",
  ),
  "photo-trail": referenceFromDesignSystem(
    "photo-trail",
    "Photo Trail",
    "Stamp a short trail from caller-supplied images as a pointer moves.",
  ),
  "sunset-scroll": referenceFromDesignSystem(
    "sunset-scroll",
    "Sunset Scroll",
    "Crossfade a dusk scene into night as a scroll container advances.",
  ),
  "follow-text": referenceFromDesignSystem(
    "follow-text",
    "Follow Text",
    "Turn lettering toward the pointer with a short per-letter stagger.",
  ),
  "book-flip": referenceFromDesignSystem(
    "book-flip",
    "Book Flip",
    "Navigate React content with a page turn and accessible previous and next controls.",
  ),
  "liquid-glass": referenceFromDesignSystem(
    "liquid-glass",
    "Liquid Glass",
    "Place a translucent glass surface over a backdrop that moves with scroll progress.",
  ),
  accordion: accordionCssVariables,
  "activity-feed": activityFeedCssVariables,
  alert: alertCssVariables,
  "animated-number": animatedNumberCssVariables,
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
  "context-menu": contextMenuCssVariables,
  "copy-button": copyButtonCssVariables,
  "date-picker": datePickerCssVariables,
  "decrypted-text": decryptedTextCssVariables,
  divider: dividerCssVariables,
  drawer: drawerCssVariables,
  dropdown: dropdownCssVariables,
  "dynamic-stepper": dynamicStepperCssVariables,
  "empty-state": emptyStateCssVariables,
  "file-upload": fileUploadCssVariables,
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
  "scroll-area": scrollAreaCssVariables,
  "scroll-expand": scrollExpandCssVariables,
  "secret-reveal": secretRevealCssVariables,
  search: searchCssVariables,
  select: selectCssVariables,
  skeleton: skeletonCssVariables,
  "slide-to-complete": slideToCompleteCssVariables,
  slider: sliderCssVariables,
  "sortable-list": sortableListCssVariables,
  "speech-recognition": speechRecognitionCssVariables,
  "speech-synthesizer": speechSynthesizerCssVariables,
  spinner: spinnerCssVariables,
  table: tableCssVariables,
  tabs: tabsCssVariables,
  "time-travel-inspector": timeTravelInspectorCssVariables,
  timeline: timelineCssVariables,
  toast: toastCssVariables,
  toggle: toggleCssVariables,
  "change-impact-explorer": changeImpactExplorerCssVariables,
  toolbar: toolbarCssVariables,
  tooltip: tooltipCssVariables,
  "tree-view": treeViewCssVariables,
  "typing-indicator": typingIndicatorCssVariables,
  typography: typographyCssVariables,
} as const satisfies Record<string, CssVariableReference>;

export type CssVariableReferenceSlug = keyof typeof cssVariableReferences;
