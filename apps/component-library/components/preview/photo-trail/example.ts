export const example = `"use client";

import { PhotoTrail } from "@zentauri-ui/zentauri-components/ui/photo-trail";

export default function Demo() {
  return (
    <PhotoTrail
      images={[
        "/mountain-space-bg.jpg",
        "/models/product-3d/forest-environment.jpg",
        "/models/product-3d/sheen-chair-poster.jpg",
      ]}
    >
      <span className="font-serif text-4xl italic">In passing.</span>
    </PhotoTrail>
  );
}`;
