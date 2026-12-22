import type {
  FilterField,
  FilterGroup,
} from "@zentauri-ui/zentauri-components/ui/filter-builder";

export const fields: FilterField[] = [
  { id: "amount", label: "Amount (USD)", type: "number" },
  { id: "due", label: "Due date", type: "date" },
  { id: "title", label: "Title" },
  {
    id: "status",
    label: "Status",
    options: [
      { value: "open", label: "Open" },
      { value: "closed", label: "Closed" },
    ],
  },
];
export const initial: FilterGroup = {
  id: "root",
  kind: "group",
  combinator: "and",
  children: [
    {
      id: "range",
      kind: "rule",
      field: "amount",
      operator: "between",
      value: "0",
      valueTo: "500",
    },
    {
      id: "date",
      kind: "rule",
      field: "due",
      operator: "before",
      value: "2027-03-01",
    },
  ],
};
export const records = [
  { title: "Design review", amount: 0, due: "2027-01-15", status: "closed" },
  { title: "Prototype", amount: 500, due: "2027-02-28", status: "open" },
  { title: "User research", amount: 760, due: "2027-02-05", status: "open" },
  { title: "Hosting", amount: 120, due: "2027-03-01", status: "open" },
  { title: "Maintenance", amount: 250, due: null, status: "open" },
];

export function readRecord(row: (typeof records)[number], field: string) {
  return row[field as keyof typeof row];
}
