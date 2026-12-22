import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import AnalyticsDashboard from "../../../packages/components/cli/recipes/analytics-dashboard";
import { getSiteSearchEntries } from "./site-search-entries";

vi.mock("@zentauri-ui/zentauri-components/charts/bar", () => ({
  BarChart: ({ data }: { data: { sales: number }[] }) => (
    <output aria-label="Daily sales">
      {data.map((d) => d.sales).join(",")}
    </output>
  ),
}));

it("keeps the chart, metrics and table on the same inclusive range", () => {
  render(<AnalyticsDashboard />);
  expect(screen.getByText("$4,860.00")).toBeVisible();
  fireEvent.click(screen.getByText("First week"));
  expect(screen.getByText("$3,000.00")).toBeVisible();
  expect(screen.getByText("$500.00")).toBeVisible();
  expect(screen.getByLabelText("Daily sales")).toHaveTextContent(
    "320,920,0,520,760,480,0",
  );
  expect(screen.queryByText("Paper Kite")).toBeNull();
  fireEvent.click(screen.getByText("Reset range"));
  expect(screen.getByText("Paper Kite")).toBeVisible();
  expect(getSiteSearchEntries()).toContainEqual(
    expect.objectContaining({ href: "/preview/recipes/analytics-dashboard" }),
  );
});
