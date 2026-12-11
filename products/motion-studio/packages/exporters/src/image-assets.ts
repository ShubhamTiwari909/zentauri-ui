import type { Project } from "@motion-studio/core";
import { strToU8 } from "fflate";
import { SaxesParser } from "saxes";
import type { ExportImageAsset, ExportImageAssets } from "./types";

const extensions = new Map([
  ["image/apng", "apng"],
  ["image/avif", "avif"],
  ["image/bmp", "bmp"],
  ["image/gif", "gif"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/svg+xml", "svg"],
  ["image/webp", "webp"],
  ["image/x-icon", "ico"],
  ["image/vnd.microsoft.icon", "ico"],
]);

const svgNamespace = "http://www.w3.org/2000/svg";
const staticElements = new Set([
  "svg",
  "g",
  "defs",
  "symbol",
  "use",
  "title",
  "desc",
  "circle",
  "ellipse",
  "line",
  "path",
  "polygon",
  "polyline",
  "rect",
  "clipPath",
  "mask",
  "pattern",
  "linearGradient",
  "radialGradient",
  "stop",
  "text",
  "tspan",
  "textPath",
]);
const fragment = /^#[\w.:-]+$/;

// SVGs served as files can also be opened directly as documents. Leave anything that could
// execute code or load external content embedded in the original <img> image context.
function isStaticSvg(bytes: Uint8Array): boolean {
  let root = false;
  const parser = new SaxesParser({ xmlns: true });
  const reject = () => {
    throw new Error("Unsupported standalone SVG");
  };
  parser.on("doctype", reject);
  parser.on("processinginstruction", reject);
  parser.on("opentag", ({ local, uri, attributes }) => {
    if (uri !== svgNamespace || !staticElements.has(local) || (!root && local !== "svg")) reject();
    root = true;
    for (const { local: name, value } of Object.values(attributes)) {
      if (/^(?:on|style$|base$)/i.test(name) || /[\\]/.test(value)) reject();
      if (name === "href" && !fragment.test(value.trim())) reject();
      // Allow paint servers and clip paths within the image only.
      for (const url of value.matchAll(/url\s*\(\s*([^)]*)\)/gi)) {
        if (!fragment.test(url[1]!.trim().replace(/^(['"])(.*)\1$/, "$2"))) reject();
      }
    }
  });
  try {
    parser.write(new TextDecoder("utf-8", { fatal: true }).decode(bytes)).close();
    return root;
  } catch {
    return false;
  }
}

function decodePercentEncoded(payload: string): Uint8Array<ArrayBuffer> {
  const encoded = strToU8(payload);
  const output = new Uint8Array(encoded.length);
  let written = 0;
  for (let index = 0; index < encoded.length; index++) {
    if (encoded[index] === 37 && index + 2 < encoded.length) {
      const pair = String.fromCharCode(encoded[index + 1]!, encoded[index + 2]!);
      if (/^[\da-f]{2}$/i.test(pair)) {
        output[written++] = Number.parseInt(pair, 16);
        index += 2;
        continue;
      }
    }
    output[written++] = encoded[index]!;
  }
  return output.subarray(0, written);
}

function imageData(src: string) {
  const match = /^data:([^,]*),([\s\S]*)$/i.exec(src);
  if (!match) return;
  const [mimeType, ...parameters] = match[1]!.toLowerCase().split(";");
  const extension = extensions.get(mimeType!);
  if (!extension) return;
  try {
    const payload = match[2]!;
    const bytes =
      parameters.at(-1) === "base64"
        ? Uint8Array.from(atob(decodeURIComponent(payload)), (character) => character.charCodeAt(0))
        : decodePercentEncoded(payload);
    if (!bytes.length || (extension === "svg" && !isStaticSvg(bytes))) return;
    return { mimeType: mimeType!, extension, bytes };
  } catch {
    return;
  }
}

export function separateImages(project: Project, directory: string, buildFree: boolean) {
  const files: ExportImageAsset[] = [];
  const kept: string[] = [];
  const urls = new Map<string, string>();
  const elements = project.elements.map((element) => {
    if (element.type !== "image") return element;
    const existing = urls.get(element.src);
    if (existing) return { ...element, src: existing };
    const image = imageData(element.src);
    if (!image) {
      kept.push(element.name);
      return element;
    }

    const path = `${directory}/${element.id}.${image.extension}`;
    const src = buildFree ? `./${path}` : `/${path}`;
    files.push({
      path: buildFree ? path : `public/${path}`,
      mimeType: image.mimeType,
      bytes: image.bytes,
    });
    urls.set(element.src, src);
    return { ...element, src };
  });
  const imageAssets: ExportImageAssets = { files, kept };
  return { project: { ...project, elements }, imageAssets };
}
