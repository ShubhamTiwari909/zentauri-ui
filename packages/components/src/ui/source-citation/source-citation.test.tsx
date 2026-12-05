import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  SourceCitation,
  SourceCitationList,
  sourceCitationAppearances,
} from ".";

describe("SourceCitation", () => {
  it("exposes 26 appearances and links a numbered citation to its source", () => {
    expect(sourceCitationAppearances).toHaveLength(26);
    const source = {
      id: "focus",
      title: "Focus guide",
      href: "/guide",
      description: "Keyboard navigation",
    };
    render(
      <>
        <SourceCitation source={source} number={1} />
        <SourceCitationList sources={[source]} />
      </>,
    );
    expect(
      screen.getByRole("link", { name: "Source 1: Focus guide" }),
    ).toHaveAttribute("href", "/guide");
    const sources = within(screen.getByRole("region", { name: "Sources" }));
    expect(sources.getByRole("link", { name: "Focus guide" })).toHaveAttribute(
      "href",
      "/guide",
    );
    expect(sources.getByText("Keyboard navigation")).toBeVisible();
  });
});
