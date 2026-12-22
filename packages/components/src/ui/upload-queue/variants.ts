import { cva } from "class-variance-authority";
import {
  zuiUploadQueueBase,
  zuiUploadQueueRow,
} from "../../design-system/upload-queue";
export const uploadQueueVariants = cva(zuiUploadQueueBase);
export const uploadQueueRowVariants = cva(zuiUploadQueueRow);
