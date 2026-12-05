export const example = `"use client";

import { BookFlip } from "@zentauri-ui/zentauri-components/ui/book-flip";

export default function Demo() {
  return (
    <BookFlip
      pages={[
        <p key="tokens">Design tokens</p>,
        <p key="components">React components</p>,
        <p key="motion">Motion effects</p>,
      ]}
    />
  );
}`;
