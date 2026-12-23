import type { ComponentPropsWithRef, ReactNode } from "react";
export type AvailabilitySlot = {
  /** Unique and stable across refreshes. */
  id: string;
  /** Start and end are Unix milliseconds. */
  start: number;
  end: number;
  /** Optional detail such as a location or provider. */
  label?: string;
  /** Keep the slot visible but prevent selection. */
  disabled?: boolean;
};
export type AvailabilityPickerProps = Omit<
  ComponentPropsWithRef<"fieldset">,
  "children" | "onChange"
> & {
  /** Slots may arrive in any order. Nonpositive or invalid intervals are ignored. */
  slots: readonly AvailabilitySlot[];
  /** Selected slot ID. Pass null for no selection. */
  value: string | null;
  /** Called with the selected ID and original slot. */
  onValueChange: (id: string, slot: AvailabilitySlot) => void;
  /** IANA zone used for both grouping and display. Defaults to UTC. */
  timeZone?: string;
  locale?: string;
  label?: string;
  required?: boolean;
  emptyState?: ReactNode;
};
