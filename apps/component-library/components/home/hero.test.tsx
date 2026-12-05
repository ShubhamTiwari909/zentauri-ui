import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HomeHero } from "./hero";
import { SitePaletteProvider } from "@zentauri-ui/shared/site-palette";

describe("HomeHero", () => {
  it("shows the React and Tailwind v4 product story with links to the library", () => {
    render(
      <SitePaletteProvider>
        <HomeHero />
      </SitePaletteProvider>,
    );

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
    const anthracite = screen.getByRole("radio", { name: "Anthracite" });
    const tahini = screen.getByRole("radio", { name: "Tahini" });

    expect(screen.getAllByRole("radio")).toEqual([anthracite, tahini]);
    expect(anthracite).toBeChecked();

    fireEvent.click(tahini);
    expect(tahini).toBeChecked();
    expect(
      screen.getByText("Tahini Cream / Thunder Navy / Tangerine Blitz"),
    ).toBeVisible();
    fireEvent.click(anthracite);
    expect(anthracite).toBeChecked();
  });
});
