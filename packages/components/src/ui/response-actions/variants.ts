import { cva } from "class-variance-authority";
import {
  zuiResponseActionsBase,
  zuiResponseActionsButton,
  zuiResponseActionsNotice,
} from "../../design-system/response-actions";
export const responseActionsVariants = cva(zuiResponseActionsBase);
export const responseActionButtonVariants = cva(zuiResponseActionsButton);
export const responseActionNoticeVariants = cva(zuiResponseActionsNotice);
