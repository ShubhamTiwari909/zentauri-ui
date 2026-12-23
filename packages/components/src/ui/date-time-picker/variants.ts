import { cva } from "class-variance-authority";
import {
  zuiDateTimePickerBase,
  zuiDateTimePickerControl,
  zuiDateTimePickerZone,
} from "../../design-system/date-time-picker";
export const dateTimePickerVariants = cva(zuiDateTimePickerBase);
export const dateTimeControlVariants = cva(zuiDateTimePickerControl, {
  variants: { zone: { true: zuiDateTimePickerZone } },
});
