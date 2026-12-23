import type { ComponentPropsWithRef } from "react";
export type DateTimeValue = {
  /** Wall time in YYYY-MM-DDTHH:mm format, or an empty string. */
  local: string;
  /** Named IANA zone such as America/New_York. */
  timeZone: string;
  /** Which occurrence of a repeated clock time to use. */
  occurrence?: "earlier" | "later";
};
export type DateTimeResolution = {
  status: "empty" | "invalid" | "gap" | "ambiguous" | "valid";
  /** ISO UTC timestamp only when the choice is unambiguous. */
  instant?: string;
  /** Candidate instants in chronological order. */
  instants: string[];
};
export type DateTimePickerProps = Omit<
  ComponentPropsWithRef<"fieldset">,
  "children" | "onChange"
> & {
  /** Controlled wall time, zone and optional overlap choice. */
  value: DateTimeValue;
  /** Receives edits including invalid and incomplete selections. */
  onValueChange: (value: DateTimeValue, resolution: DateTimeResolution) => void;
  /** Zone choices. The current value is always included. */
  timeZones?: readonly string[];
  label?: string;
  required?: boolean;
};
