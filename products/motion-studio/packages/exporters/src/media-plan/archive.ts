import { zipSync } from "fflate";
export function mediaArchive(files: Record<string, Uint8Array>) {
  const mtime = new Date(2026, 0, 1);
  return new Uint8Array(zipSync(files, { level: 0, mtime }));
}
