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
