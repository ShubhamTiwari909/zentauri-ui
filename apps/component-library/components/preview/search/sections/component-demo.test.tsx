import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { SearchExamplesSection } from "./component-demo";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("lets users try the search demo and copy its usage example", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal(
    "navigator",
    Object.assign(Object.create(navigator), {
      clipboard: { writeText },
    }),
  );

  const { container } = render(<SearchExamplesSection />);

  const field = screen.getByRole("combobox", {
    name: "Filter demo suggestions",
  });
  fireEvent.change(field, { target: { value: "install" } });
  fireEvent.keyDown(field, { key: "Enter" });
  expect(screen.getByText("Last selected id:")).toHaveTextContent(
    "/preview/installation",
  );

  fireEvent.click(screen.getByRole("button", { name: "Show code" }));
  const code = container.querySelector("pre code");
  expect(code).toHaveTextContent("export default function DocumentationSearch");
  fireEvent.click(screen.getAllByRole("button", { name: /^Copy$/ })[0]!);
  await waitFor(() =>
    expect(writeText).toHaveBeenCalledWith(code?.textContent),
  );
});
