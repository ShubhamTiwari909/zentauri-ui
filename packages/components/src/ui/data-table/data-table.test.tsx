import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DataTable } from "./data-table";
import type { DataTableColumn } from "./types";

type Person = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: "Active" | "Invited";
  score: number;
};

const people: Person[] = [
  {
    id: "ada",
    name: "Ada Lovelace",
    email: "ada@example.com",
    role: "Engineer",
    status: "Active",
    score: 92,
  },
  {
    id: "grace",
    name: "Grace Hopper",
    email: "grace@example.com",
    role: "Architect",
    status: "Invited",
    score: 98,
  },
  {
    id: "katherine",
    name: "Katherine Johnson",
    email: "katherine@example.com",
    role: "Analyst",
    status: "Active",
    score: 95,
  },
];

const columns: DataTableColumn<Person>[] = [
  {
    id: "name",
    header: "Name",
    accessor: "name",
    sortable: true,
    filterable: true,
    cell: ({ value }) => <strong>{String(value)}</strong>,
  },
  {
    id: "email",
    header: "Email",
    accessor: "email",
    filterable: true,
  },
  {
    id: "role",
    header: "Role",
    accessor: "role",
    filterable: true,
  },
  {
    id: "score",
    header: "Score",
    accessor: "score",
    sortable: true,
    textAlign: "right",
  },
];

function renderPeopleTable(
  props: Partial<React.ComponentProps<typeof DataTable<Person>>> = {},
) {
  return render(
    <DataTable
      aria-label="People"
      columns={columns}
      data={people}
      getRowId={(row) => row.id}
      {...props}
    />,
  );
}

function getBodyRows() {
  return screen
    .getAllByRole("row")
    .filter((row) => within(row).queryAllByRole("cell").length > 0);
}

describe("DataTable", () => {
  it("should expose a stable displayName", () => {
    expect(DataTable.displayName).toBe("DataTable");
  });

  it("should render typed columns and rows with custom cells", () => {
    renderPeopleTable();

    expect(screen.getByRole("table", { name: "People" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Name" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Email" })).toBeVisible();
    expect(
      screen.getByRole("rowheader", { name: "Ada Lovelace" }),
    ).toContainHTML("strong");
    expect(screen.getByRole("cell", { name: "Engineer" })).toBeVisible();
  });

  it("should filter rows through the built-in search control", async () => {
    const user = userEvent.setup();
    renderPeopleTable({ search: { placeholder: "Search people" } });

    await user.type(
      screen.getByRole("searchbox", { name: "Search table" }),
      "grace",
    );

    expect(
      screen.getByRole("rowheader", { name: "Grace Hopper" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("rowheader", { name: "Ada Lovelace" }),
    ).toBeNull();
    expect(
      screen.queryByRole("rowheader", { name: "Katherine Johnson" }),
    ).toBeNull();
  });

  it("should warn and fall back to all filterable columns when filterColumnIds is empty", async () => {
    const user = userEvent.setup();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    renderPeopleTable({
      search: { filterColumnIds: [], placeholder: "Search people" },
    });

    await user.type(
      screen.getByRole("searchbox", { name: "Search table" }),
      "grace",
    );

    expect(warn).toHaveBeenCalledWith(
      "DataTable search.filterColumnIds is empty. It should include at least one column id.",
    );
    expect(
      screen.getByRole("rowheader", { name: "Grace Hopper" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("rowheader", { name: "Ada Lovelace" }),
    ).toBeNull();

    warn.mockRestore();
  });

  it("should sort rows when sortable headers are activated", async () => {
    const user = userEvent.setup();
    renderPeopleTable();

    await user.click(screen.getByRole("columnheader", { name: "Score" }));
    expect(getBodyRows().map((row) => row.textContent)).toEqual([
      expect.stringContaining("Ada Lovelace"),
      expect.stringContaining("Katherine Johnson"),
      expect.stringContaining("Grace Hopper"),
    ]);

    await user.click(screen.getByRole("columnheader", { name: "Score" }));
    expect(getBodyRows().map((row) => row.textContent)).toEqual([
      expect.stringContaining("Grace Hopper"),
      expect.stringContaining("Katherine Johnson"),
      expect.stringContaining("Ada Lovelace"),
    ]);
  });

  it("should give duplicate rows distinct ids so selection does not collapse", async () => {
    const user = userEvent.setup();
    const handleSelectionChange = vi.fn();
    const dup: Person = {
      id: "dup",
      name: "Dup",
      email: "dup@example.com",
      role: "Engineer",
      status: "Active",
      score: 1,
    };
    render(
      <DataTable
        aria-label="Duplicates"
        columns={columns}
        data={[dup, dup]}
        enableRowSelection
        onRowSelectionChange={handleSelectionChange}
      />,
    );

    const checkboxes = screen.getAllByRole("checkbox", { name: "Select Dup" });
    expect(checkboxes).toHaveLength(2);

    const [firstCheckbox, secondCheckbox] = checkboxes;

    await user.click(firstCheckbox!);

    expect(firstCheckbox).toBeChecked();
    expect(secondCheckbox).not.toBeChecked();
    expect(handleSelectionChange).toHaveBeenLastCalledWith(["0"], [dup]);
  });

  it("should support row selection and bulk actions", async () => {
    const user = userEvent.setup();
    const handleArchive = vi.fn();
    renderPeopleTable({
      enableRowSelection: true,
      bulkActions: [{ label: "Archive selected", onSelect: handleArchive }],
    });

    await user.click(
      screen.getByRole("checkbox", { name: "Select Ada Lovelace" }),
    );
    const end = screen.getByRole("checkbox", {
      name: "Select Katherine Johnson",
    });
    await user.keyboard("{Shift>}");
    await user.click(end);
    await user.keyboard("{/Shift}");
    expect(end).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "Select Grace Hopper" }),
    ).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Archive selected" }));
    expect(handleArchive).toHaveBeenCalledWith(people);
  });

  it("should keep row selection stable across paginated fallback row ids", async () => {
    const user = userEvent.setup();
    const handleSelectionChange = vi.fn();
    const handleArchive = vi.fn();
    render(
      <DataTable
        aria-label="People"
        columns={columns}
        data={people}
        enableRowSelection
        pagination={{ pageSize: 2 }}
        onRowSelectionChange={handleSelectionChange}
        bulkActions={[{ label: "Archive selected", onSelect: handleArchive }]}
      />,
    );

    await user.click(
      screen.getByRole("checkbox", { name: "Select Ada Lovelace" }),
    );
    await user.click(screen.getByRole("button", { name: "Page 2" }));

    expect(
      screen.getByRole("checkbox", { name: "Select Katherine Johnson" }),
    ).not.toBeChecked();

    await user.click(screen.getByRole("button", { name: "Archive selected" }));

    expect(handleSelectionChange).toHaveBeenLastCalledWith(
      ["0"],
      [expect.objectContaining({ name: "Ada Lovelace" })],
    );
    expect(handleArchive).toHaveBeenCalledWith([
      expect.objectContaining({ name: "Ada Lovelace" }),
    ]);
  });

  it("should let users hide optional columns", async () => {
    const user = userEvent.setup();
    renderPeopleTable({ enableColumnVisibility: true });

    await user.click(screen.getByRole("button", { name: "Columns" }));
    await user.click(screen.getByRole("checkbox", { name: "Email column" }));

    expect(screen.queryByRole("columnheader", { name: "Email" })).toBeNull();
    expect(screen.queryByRole("cell", { name: "ada@example.com" })).toBeNull();
    expect(screen.getByRole("columnheader", { name: "Name" })).toBeVisible();
  });

  it("should paginate processed rows", async () => {
    const user = userEvent.setup();
    renderPeopleTable({ pagination: { pageSize: 2 } });

    expect(
      screen.getByRole("rowheader", { name: "Ada Lovelace" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("rowheader", { name: "Katherine Johnson" }),
    ).toBeNull();

    await user.click(screen.getByRole("button", { name: "Page 2" }));

    expect(
      screen.getByRole("rowheader", { name: "Katherine Johnson" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("rowheader", { name: "Ada Lovelace" }),
    ).toBeNull();
  });

  it("should hide the row count when showRowCount is false", () => {
    renderPeopleTable({ pagination: { pageSize: 2 }, showRowCount: false });

    expect(screen.queryByText("Showing 2 of 3")).toBeNull();
    expect(screen.getByRole("button", { name: "Page 2" })).toBeVisible();
  });

  it("should offset virtualized rows while scrolling", () => {
    const descriptor = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "clientHeight",
    );
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.getAttribute("data-slot") === "data-table-virtual-scroll"
          ? 80
          : 0;
      },
    });
    const rows = Array.from({ length: 20 }, (_, index) => ({
      id: `person-${index}`,
      name: `Person ${index}`,
      email: `person-${index}@example.com`,
      role: "Engineer",
      status: "Active" as const,
      score: index,
    }));

    try {
      render(
        <DataTable
          aria-label="People"
          columns={columns}
          data={rows}
          getRowId={(row) => row.id}
          virtualization={{
            enabled: true,
            rowHeight: 40,
            height: 80,
            overscan: 0,
          }}
        />,
      );
      const scrollArea = document.querySelector(
        '[data-slot="data-table-virtual-scroll"]',
      );
      expect(scrollArea).not.toBeNull();

      act(() => {
        if (scrollArea) {
          scrollArea.scrollTop = 200;
          fireEvent.scroll(scrollArea);
        }
      });

      const offset = document.querySelector(
        '[data-slot="data-table-virtual-offset"]',
      );
      expect(offset).toHaveStyle({ transform: "translateY(200px)" });
      expect(screen.getByRole("rowheader", { name: "Person 5" })).toBeVisible();
    } finally {
      if (descriptor) {
        Object.defineProperty(
          HTMLElement.prototype,
          "clientHeight",
          descriptor,
        );
      } else {
        delete (HTMLElement.prototype as { clientHeight?: number })
          .clientHeight;
      }
    }
  });

  it("should render loading and empty states", () => {
    const { rerender } = render(
      <DataTable
        columns={columns}
        data={[]}
        loading
        loadingContent="Loading people"
      />,
    );

    expect(screen.getByText("Loading people")).toBeVisible();

    rerender(
      <DataTable columns={columns} data={[]} emptyContent="No people found" />,
    );

    expect(screen.getByText("No people found")).toBeVisible();
  });
});

describe("server-side DataTable", () => {
  const query = {
    page: 2,
    pageSize: 2,
    search: "remote",
    sortKey: "name",
    sortDirection: "ascending" as const,
  };
  it("preserves the supplied page and emits one complete query per interaction", () => {
    const onQueryChange = vi.fn();
    renderPeopleTable({
      data: people.slice(0, 2).reverse(),
      search: true,
      serverSide: { query, totalRows: 21, onQueryChange },
    });
    expect(getBodyRows()[0]).toHaveTextContent("Grace Hopper");
    expect(screen.getByText("Showing 2 of 21")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Page 3" }));
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "Ada" },
    });
    fireEvent.click(screen.getByRole("columnheader", { name: "Name" }));
    expect(onQueryChange.mock.calls).toEqual([
      [{ ...query, page: 3 }],
      [{ ...query, page: 1, search: "Ada" }],
      [{ ...query, page: 1, sortDirection: "descending" }],
    ]);
    expect(screen.getByRole("searchbox")).toHaveValue("remote");
  });

  it("retains stable IDs across pages but limits bulk actions to loaded rows", () => {
    const onSelect = vi.fn();
    const onRowSelectionChange = vi.fn();
    const page = (number: number, loading = false) => (
      <DataTable
        columns={columns}
        data={people.slice(number - 1, number)}
        serverSide={{
          query: { ...query, page: number, pageSize: 1 },
          totalRows: 3,
          onQueryChange: vi.fn(),
        }}
        getRowId={(row) => row.id}
        enableRowSelection
        loading={loading}
        onRowSelectionChange={onRowSelectionChange}
        bulkActions={[{ label: "Archive", onSelect }]}
      />
    );
    const { rerender } = render(page(1));
    fireEvent.click(screen.getByLabelText("Select Ada Lovelace"));
    rerender(page(2));
    expect(screen.getByText("Archive")).toBeDisabled();
    fireEvent.click(screen.getByLabelText("Select all rows on this page"));
    expect(onRowSelectionChange).toHaveBeenLastCalledWith(
      ["ada", "grace"],
      [people[1]],
    );
    fireEvent.click(screen.getByText("Archive"));
    expect(onSelect).toHaveBeenCalledWith([people[1]]);
    rerender(page(1, true));
    expect(screen.getByText("Loading data")).toBeVisible();
    expect(screen.getByText("Archive")).toBeDisabled();
    rerender(page(1));
    expect(screen.getByLabelText("Select Ada Lovelace")).toBeChecked();
  });

  it("shows empty results without an extra page or a query callback", () => {
    const onQueryChange = vi.fn();
    renderPeopleTable({
      data: [],
      serverSide: { query: { ...query, page: 1 }, totalRows: 0, onQueryChange },
    });
    expect(screen.getByText("No results found")).toBeVisible();
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(onQueryChange).not.toHaveBeenCalled();
  });
});
