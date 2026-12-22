import { cva } from "class-variance-authority";
import {
  zuiValidationSummaryBase,
  zuiValidationSummaryHeading,
  zuiValidationSummaryList,
  zuiValidationSummaryLink,
} from "../../design-system/validation-summary";
export const validationSummaryVariants = cva(zuiValidationSummaryBase);
export const validationSummaryHeadingVariants = cva(
  zuiValidationSummaryHeading,
);
export const validationSummaryListVariants = cva(zuiValidationSummaryList);
export const validationSummaryLinkVariants = cva(zuiValidationSummaryLink);
