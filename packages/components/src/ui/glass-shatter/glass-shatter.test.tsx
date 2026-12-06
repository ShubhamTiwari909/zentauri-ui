import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { GlassShatter } from "./index";

describe("GlassShatter", () => {
  it("fragments and restores a surface while keeping the original mounted", () => {
    const { container } = render(
      <GlassShatter renderFragment={() => <span>Artwork</span>}>
        <input aria-label="Caption" defaultValue="Original" />
      </GlassShatter>,
    );
    const original = screen.getByRole("textbox");
    fireEvent.change(original, { target: { value: "Edited" } });
    fireEvent.click(screen.getByRole("button", { name: "Shatter glass" }));
    const fragments = container.querySelectorAll('[data-slot="fragment"]');
    expect(fragments).toHaveLength(8);
    expect(fragments[0]?.parentElement).toHaveAttribute("inert");
    expect(original.parentElement).toHaveAttribute("inert");
    fireEvent.click(screen.getByRole("button", { name: "Restore glass" }));
    expect(container.querySelector('[data-slot="fragment"]')).toBeNull();
    expect(original).toHaveValue("Edited");
    expect(original.parentElement).not.toHaveAttribute("inert");
  });
  it("renders a deterministic intact surface to HTML", () => {
    const html = renderToString(<GlassShatter>Field notes</GlassShatter>);
    expect(html).toContain('data-shattered="false"');
    expect(html).not.toContain('data-slot="fragment"');
  });
});
