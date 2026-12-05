import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import homeSeo from "@/content/seo/home.json";
import type { PreviewSeoDocument } from "@/lib/preview-seo";

import { HomeHero } from "./hero";

vi.mock("next/image", () => ({
  default: ({
    alt,
    ...props
  }: {
    alt: string;
    fill?: boolean;
    preload?: boolean;
    [key: string]: unknown;
  }) => {
    const { fill, preload, ...imgProps } = props;
    void fill;
    void preload;

    return <img alt={alt} {...imgProps} />;
  },
}));

describe("HomeHero", () => {
  it("introduces the React component library and its Tailwind features", () => {
    render(<HomeHero seo={homeSeo as PreviewSeoDocument} />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Open-source React component library for Tailwind CSS",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Token-first theming")).toBeInTheDocument();
    expect(screen.getByText("Optional motion")).toBeInTheDocument();
  });
});
