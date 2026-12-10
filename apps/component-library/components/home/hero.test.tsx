import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HomeHero } from "./hero";

describe("HomeHero", () => {
  it("shows the React and Tailwind v4 product story with links to the library", () => {
    render(<HomeHero />);

    expect(
      screen.getByRole("heading", { name: "Build UI. Make it yours." }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/React components for Tailwind CSS v4/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Get started" })).toHaveAttribute(
      "href",
      "/preview/installation",
    );
    expect(
      screen.getByRole("link", { name: "Browse components" }),
    ).toHaveAttribute("href", "/preview/components");
    expect(screen.getByRole("link", { name: "Browse hooks" })).toHaveAttribute(
      "href",
      "/preview/hooks",
    );

    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });
});
