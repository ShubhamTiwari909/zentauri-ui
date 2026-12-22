import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import ApiExplorer from "../../../packages/components/cli/recipes/api-explorer";
import { getSiteSearchEntries } from "./site-search-entries";

it("keeps request, timing and response together when switching fixtures", () => {
  render(<ApiExplorer />);
  const click = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  click("Run sample");
  expect(screen.getByText(/HTTP 200 · 38 ms/)).toBeVisible();
  click("Create job");
  expect(screen.queryByText(/HTTP 200/)).toBeNull();
  expect(screen.getByText(/csv/)).toBeVisible();
  click("Run sample");
  expect(screen.getByText(/HTTP 202 · 64 ms/)).toBeVisible();
  click("Missing job");
  click("Run sample");
  expect(screen.getByText(/HTTP 404 · 12 ms/)).toBeVisible();
  fireEvent.click(screen.getByText("Explore JSON"));
  expect(screen.getAllByText(/job_missing/).length).toBeGreaterThan(1);
  click("Clear response");
  expect(screen.queryByText("Explore JSON")).toBeNull();
  expect(getSiteSearchEntries()).toContainEqual(
    expect.objectContaining({ href: "/preview/recipes/api-explorer" }),
  );
});
