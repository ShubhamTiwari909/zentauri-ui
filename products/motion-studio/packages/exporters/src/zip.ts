import { strToU8, zipSync, type Zippable } from "fflate";
import type { ExportBundle } from "./types";

/**
 * The bundle as a ZIP: every file inside one folder named after the bundle, so unzipping gives
 * `hero-entrance-react-css-gsap-js/package.json` and so on. Timestamps are fixed, so the same
 * export always makes the same bytes.
 */
export function zipBundle(bundle: ExportBundle): Uint8Array<ArrayBuffer> {
  const mtime = new Date(2026, 0, 1);
  const files: Zippable = {};
  for (const file of bundle.files) {
    files[`${bundle.name}/${file.path}`] = [strToU8(file.contents), { mtime }];
  }
  for (const asset of bundle.imageAssets?.files ?? []) {
    files[`${bundle.name}/${asset.path}`] = [asset.bytes, { mtime }];
  }
  // A copy backed by a plain ArrayBuffer, which Blob accepts.
  return new Uint8Array(zipSync(files, { level: 6 }));
}
