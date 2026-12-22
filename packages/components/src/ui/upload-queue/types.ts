export type UploadContext = {
  /** Stable across retries. Each attempt has a fresh signal. */
  id: string;
  signal: AbortSignal;
  /** Percentage from 0 to 100. Resolve the upload promise to finish. */
  onProgress: (percent: number) => void;
};

export type UploadQueueProps = {
  /** Called once per attempt. Reject to offer a retry. Honor the signal to stop network activity. */
  upload: (file: File, context: UploadContext) => Promise<void>;
  /** Comma-separated extensions and MIME types, including wildcards like image/*. */
  accept?: string;
  /** Maximum size of each file in bytes. */
  maxFileSize?: number;
  /** Maximum simultaneous attempts. Defaults to two. */
  concurrency?: number;
  /** Accessible name for the queue. */
  label?: string;
  className?: string;
};
