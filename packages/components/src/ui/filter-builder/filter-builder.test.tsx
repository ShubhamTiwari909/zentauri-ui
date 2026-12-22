import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  FilterBuilder,
  emptyFilterGroup,
  matchesFilter,
  parseFilterGroup,
  type FilterField,
  type FilterGroup,
} from ".";

afterEach(cleanup);

const fields: readonly FilterField[] = [
  { id: "title", label: "Title" },
  {
    id: "status",
    label: "Status",
    options: [{ value: "open", label: "Open" }],
  },
];
const tree: FilterGroup = {
  ...emptyFilterGroup,
  children: [
    {
      id: "status",
      kind: "rule",
      field: "status",
      operator: "equals",
      value: "open",
    },
    {
      id: "any",
      kind: "group",
      combinator: "or",
      children: [
        {
          id: "one",
          kind: "rule",
          field: "title",
          operator: "contains",
          value: "mobile",
        },
        {
          id: "two",
          kind: "rule",
          field: "title",
          operator: "equals",
          value: "  Search ",
        },
        {
          id: "blank",
          kind: "rule",
          field: "title",
          operator: "equals",
          value: "",
        },
      ],
    },
  ],
};

it("evaluates AND and OR groups while ignoring unfinished rules", () => {
  const check = (status: string, title: string) =>
    matchesFilter(tree, (field) => (field === "status" ? status : title));
  expect(check("open", "Mobile layout")).toBe(true);
  expect(check("open", "SEARCH")).toBe(true);
  expect(check("open", "Unrelated")).toBe(false);
  expect(check("closed", "Mobile layout")).toBe(false);
  expect(matchesFilter(emptyFilterGroup, () => "")).toBe(true);
});

it("rejects invalid serialized trees and values outside the configured field", () => {
  expect(parseFilterGroup(JSON.stringify(tree), fields)).toEqual(tree);
  expect(parseFilterGroup("invalid JSON", fields)).toBeNull();
  const choice = "project/".repeat(30);
  const configuredFields: FilterField[] = [
    {
      id: "path",
      label: "Path",
      options: [{ value: choice, label: "Project" }],
    },
  ];
  const choiceTree: FilterGroup = {
    ...emptyFilterGroup,
    children: [
      {
        id: "path",
        kind: "rule",
        field: "path",
        operator: "equals",
        value: choice,
      },
    ],
  };
  expect(
    parseFilterGroup(JSON.stringify(choiceTree), configuredFields),
  ).toEqual(choiceTree);
  expect(
    parseFilterGroup(JSON.stringify({ ...tree, children: [tree] }), fields),
  ).toBeNull();
  expect(
    parseFilterGroup(
      JSON.stringify({
        ...tree,
        children: [{ ...tree.children[0], value: "unknown" }],
      }),
      fields,
    ),
  ).toBeNull();
});

it("edits a nested rule without mutating the other branch", () => {
  const onValueChange = vi.fn();
  render(
    <FilterBuilder
      fields={fields}
      value={tree}
      onValueChange={onValueChange}
    />,
  );
  const nested = screen.getByRole("group", { name: "Nested filter group" });
  const rule = within(nested).getByRole("group", { name: "Rule 1" });
  fireEvent.change(within(rule).getByRole("textbox", { name: "Value" }), {
    target: { value: "keyboard" },
  });
  const next = onValueChange.mock.lastCall?.[0] as FilterGroup;
  expect(next.children[0]).toBe(tree.children[0]);
  expect(next.children[1]).toMatchObject({
    children: [{ value: "keyboard" }, { value: "  Search " }, { value: "" }],
  });
});

const typedFields: FilterField[] = [
  ...fields,
  { id: "amount", label: "Amount", type: "number" },
  { id: "due", label: "Due date", type: "date" },
];
function ruleTree(
  operator: import("./types").FilterOperator,
  value: string,
  valueTo?: string,
  field = "amount",
): FilterGroup {
  return {
    ...emptyFilterGroup,
    children: [{ kind: "rule", id: "rule", field, operator, value, valueTo }],
  };
}

it("compares numbers including zero and both ends of an inclusive range", () => {
  const range = ruleTree("between", "0", "10.5");
  expect(parseFilterGroup(JSON.stringify(range), typedFields)).toEqual(range);
  for (const n of [0, 10.5, "0.00"])
    expect(matchesFilter(range, () => n, typedFields)).toBe(true);
  for (const n of [-1, 11, null, undefined, "", Infinity])
    expect(matchesFilter(range, () => n, typedFields)).toBe(false);
  expect(matchesFilter(ruleTree("equals", "0.00"), () => 0, typedFields)).toBe(
    true,
  );
  expect(matchesFilter(ruleTree("less-than", "2"), () => 10, typedFields)).toBe(
    false,
  );
  expect(
    matchesFilter(ruleTree("greater-than", "-1"), () => 0, typedFields),
  ).toBe(true);
});

it("compares calendar days without accepting instants or impossible dates", () => {
  const before = ruleTree("before", "2024-03-01", undefined, "due");
  expect(matchesFilter(before, () => "2024-02-29", typedFields)).toBe(true);
  expect(matchesFilter(before, () => "2024-02-29T23:00:00Z", typedFields)).toBe(
    false,
  );
  const range = ruleTree("between", "2024-02-29", "2024-03-01", "due");
  expect(matchesFilter(range, () => "2024-03-01", typedFields)).toBe(true);
  for (const invalid of [
    ruleTree("after", "2023-02-29", undefined, "due"),
    ruleTree("between", "2", "1"),
    ruleTree("between", "2"),
    ruleTree("before", "2024-01-01"),
    ruleTree("equals", "1e999"),
    ruleTree("equals", "2", "4"),
  ]) {
    expect(parseFilterGroup(JSON.stringify(invalid), typedFields)).toBeNull();
  }
});

it("distinguishes missing values from zero and keeps legacy trees compatible", () => {
  const empty = ruleTree("is-empty", "");
  expect(matchesFilter(empty, () => null, typedFields)).toBe(true);
  expect(matchesFilter(empty, () => "  ", typedFields)).toBe(true);
  expect(matchesFilter(empty, () => 0, typedFields)).toBe(false);
  expect(
    matchesFilter(ruleTree("is-not-empty", ""), () => 0, typedFields),
  ).toBe(true);
  expect(parseFilterGroup(JSON.stringify(tree), typedFields)).toEqual(tree);
});

it("exposes labeled bounds, validates reversed ranges and clears incompatible values", () => {
  const change = vi.fn();
  const view = (value: FilterGroup) => (
    <FilterBuilder value={value} fields={typedFields} onValueChange={change} />
  );
  const { rerender } = render(view(ruleTree("between", "9", "1")));
  expect(screen.getByRole("alert")).toHaveTextContent("upper bound");
  expect(screen.getByLabelText("Lower bound")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  fireEvent.change(screen.getByLabelText("Upper bound"), {
    target: { value: "12" },
  });
  rerender(view(change.mock.lastCall![0]));
  expect(screen.queryByRole("alert")).toBeNull();
  fireEvent.change(screen.getByLabelText("Field"), {
    target: { value: "due" },
  });
  rerender(view(change.mock.lastCall![0]));
  expect(screen.getByLabelText("Value")).toHaveAttribute("type", "date");
  fireEvent.change(screen.getByLabelText("Operator"), {
    target: { value: "is-empty" },
  });
  rerender(view(change.mock.lastCall![0]));
  expect(screen.queryByLabelText("Value")).toBeNull();
});
