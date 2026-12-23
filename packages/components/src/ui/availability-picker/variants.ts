import { cva } from "class-variance-authority";
import {
  zuiAvailabilityPickerBase,
  zuiAvailabilityPickerSlot,
  zuiAvailabilityPickerSelected,
} from "../../design-system/availability-picker";
export const availabilityPickerVariants = cva(zuiAvailabilityPickerBase);
export const availabilitySlotVariants = cva(zuiAvailabilityPickerSlot, {
  variants: { selected: { true: zuiAvailabilityPickerSelected } },
});
