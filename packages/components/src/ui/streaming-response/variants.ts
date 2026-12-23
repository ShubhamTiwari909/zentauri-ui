import { cva } from "class-variance-authority";
import {
  zuiStreamingResponseBase,
  zuiStreamingResponseCode,
  zuiStreamingResponseBlock,
} from "../../design-system/streaming-response";
export const streamingResponseVariants = cva(zuiStreamingResponseBase);
export const streamingResponseCodeVariants = cva(zuiStreamingResponseCode, {
  variants: { block: { true: zuiStreamingResponseBlock } },
});
