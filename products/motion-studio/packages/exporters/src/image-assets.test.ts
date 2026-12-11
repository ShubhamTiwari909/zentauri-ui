import { loadProject } from "@motion-studio/core";
import { productCard } from "@motion-studio/fixtures";
import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { exportProject, formatBundle, zipBundle, type ExportOptions } from "./index";

const options = {
  framework: "react",
  styling: "tailwind",
  engine: "motion",
  language: "ts",
} satisfies ExportOptions;

function load() {
  const loaded = loadProject(productCard);
  if (!loaded.ok) throw loaded.error;
  return loaded.project;
}

describe("separate image assets", () => {
  it("puts SVG bytes beside the generated React code while preserving the original project", async () => {
    const project = load();
    const photo = project.elements.find((element) => element.type === "image")!;
    const originalSource = photo.src;
    const inline = exportProject(project, options);
    expect(inline.imageAssets).toBeUndefined();
    expect(inline.files[0]?.contents).toContain("data:image/svg+xml,");
    const bundle = await formatBundle(exportProject(project, { ...options, images: "separate" }));
    const path = "public/assets/motion-studio-product-card/photo.svg";
    const [asset] = bundle.imageAssets!.files;
    expect(asset).toMatchObject({ path, mimeType: "image/svg+xml" });
    expect(bundle.imageAssets?.kept).toEqual([]);
    expect(bundle.files[0]?.contents).toContain(
      'src="/assets/motion-studio-product-card/photo.svg"',
    );
    expect(bundle.files[0]?.contents).not.toContain("data:image/");
    expect(bundle.files[0]?.contents).toContain(
      "A blue trail running shoe on a pale blue background",
    );
    const source = decodeURIComponent(originalSource.split(",")[1]!);
    expect(strFromU8(unzipSync(zipBundle(bundle))[`${bundle.name}/${path}`]!)).toBe(source);
    expect(photo.src).toBe(originalSource);
  });

  it("uses a relative URL for build-free HTML", () => {
    const bundle = exportProject(load(), {
      ...options,
      framework: "vanilla",
      language: "js",
      styling: "css",
      images: "separate",
    });
    const path = "assets/motion-studio-product-card/photo.svg";
    expect(bundle.imageAssets?.files[0]?.path).toBe(path);
    expect(bundle.files.find((file) => file.path === "index.html")?.contents).toContain(
      `src="./${path}"`,
    );
  });

  it("preserves binary image bytes, deduplicates visible sources and skips hidden layers", () => {
    const project = load();
    const photo = project.elements.find((element) => element.type === "image")!;
    const png =
      "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGP4z8DwHwQZGAAAKOoE/HqBKOMAAAAASUVORK5CYII=";
    photo.src = `data:image/png;base64,${png}`;
    project.elements.push({ ...photo, id: "copy" }, { ...photo, id: "hidden", hidden: true });
    const bundle = exportProject(project, { ...options, images: "separate" });
    const path = "public/assets/motion-studio-product-card/photo.png";
    expect(bundle.imageAssets?.files.map((asset) => asset.path)).toEqual([path]);
    expect(bundle.leftOut.layers).toHaveLength(1);
    expect(unzipSync(zipBundle(bundle))[`${bundle.name}/${path}`]).toEqual(
      Uint8Array.from(atob(png), (letter) => letter.charCodeAt(0)),
    );
    const code = bundle.files[0]!.contents;
    expect(code.match(/src="\/assets\/motion-studio-product-card\/photo\.png"/g)).toHaveLength(2);
  });

  it("keeps external sources and SVG outside the static subset in the original image context", () => {
    const project = load();
    const photo = project.elements.find((element) => element.type === "image")!;
    photo.src = "https://example.invalid/photo.png";
    project.elements.push({
      ...photo,
      id: "mixed-svg",
      name: "Mixed SVG",
      src:
        "data:image/svg+xml," +
        encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"><foreignObject/></svg>'),
    });
    const bundle = exportProject(project, { ...options, images: "separate" });
    expect(bundle.imageAssets).toEqual({ files: [], kept: ["Photo", "Mixed SVG"] });
    expect(bundle.files[0]?.contents).toContain(photo.src);
    expect(bundle.files[0]?.contents).toContain("data:image/svg+xml,");
  });
});
