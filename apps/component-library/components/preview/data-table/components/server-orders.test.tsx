import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/demo-orders/route";
import { ServerOrders } from "./server-orders";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("filters and sorts before taking the requested page", async () => {
  const get = (params: string) =>
    GET(new Request("http://localhost/api/demo-orders?" + params));
  const params =
    "search=cedar&sortKey=total&sortDirection=descending&pageSize=5";
  const first = await get(params).json();
  const second = await get(params + "&page=2").json();
  expect(first.totalRows).toBe(9);
  expect(second.rows).toHaveLength(4);
  expect(first.rows[4].total).toBeGreaterThan(second.rows[0].total);
  expect(get("pageSize=0").status).toBe(400);
});

it("ignores late responses and retries the current query after failure", async () => {
  const requests: ((response: Response) => void)[] = [];
  const fetchPage = vi.fn(
    () => new Promise<Response>((resolve) => requests.push(resolve)),
  );
  vi.stubGlobal("fetch", fetchPage);
  render(<ServerOrders />);
  expect(screen.getByText("Loading orders…")).toBeVisible();
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "Atlas" },
  });
  const result = (customer: string) =>
    Response.json({ rows: [{ id: "1", customer, total: 20 }], totalRows: 1 });
  await act(async () => requests[1]!(result("Atlas")));
  await act(async () => requests[0]!(result("Stale")));
  expect(screen.getByText("Atlas")).toBeVisible();
  expect(screen.queryByText("Stale")).toBeNull();
  fireEvent.click(screen.getByText("Simulate error"));
  await act(async () => requests[2]!(new Response(null, { status: 503 })));
  fireEvent.click(screen.getByText("Retry"));
  expect(fetchPage).toHaveBeenLastCalledWith(
    expect.stringContaining("search=Atlas"),
    expect.anything(),
  );
  await act(async () =>
    requests[3]!(Response.json({ rows: [], totalRows: 0 })),
  );
  expect(screen.getByText("No matching orders.")).toBeVisible();
});
