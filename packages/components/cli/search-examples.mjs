// Each entry describes a specific capability and shows the public package API.
export const searchExamples = {
  sidebar: {
    tasks: [
      "app shell",
      "dashboard navigation",
      "responsive sidebar",
      "mobile navigation",
      "collapsible sidebar",
      "admin layout",
    ],
    description:
      "Build an app shell with a collapsible desktop sidebar and a mobile navigation drawer.",
    code: `import { Sidebar } from "@zentauri-ui/zentauri-components/ui/sidebar";

export default function OrdersLayout() {
  return (
    <div className="flex min-h-screen flex-col min-[48rem]:flex-row">
      <Sidebar
        title="Operations"
        appearance="teal"
        activeHref="/orders"
        groups={[{
          label: "Workspace",
          items: [
            { label: "Overview", href: "/overview" },
            { label: "Orders", href: "/orders" },
          ],
        }]}
      />
      <main className="min-w-0 flex-1 p-6">
        <h1>Orders</h1>
      </main>
    </div>
  );
}`,
  },
  "date-picker": {
    tasks: [
      "date range",
      "date filter",
      "start and end dates",
      "booking dates",
      "report period",
    ],
    description:
      "Select a single date or a start and end date. Use range mode for report filters.",
    code: `import { DatePicker } from "@zentauri-ui/zentauri-components/ui/date-picker";

export default function ReportDates() {
  return <DatePicker mode="range" aria-label="Report dates" placeholder="Choose a date range" />;
}`,
  },
  combobox: {
    tasks: [
      "multi select",
      "multiple teams",
      "multiple statuses",
      "searchable dropdown",
      "pick multiple options",
    ],
    description:
      "Search selectable options and use multiple to let users pick more than one.",
    code: `import {
  Combobox, ComboboxTrigger, ComboboxValue, ComboboxContent,
  ComboboxSearch, ComboboxList, ComboboxItem,
} from "@zentauri-ui/zentauri-components/ui/combobox";

export default function TeamPicker() {
  return (
    <Combobox multiple>
      <ComboboxTrigger aria-label="Teams">
        <ComboboxValue placeholder="Select teams" />
      </ComboboxTrigger>
      <ComboboxContent>
        <ComboboxSearch aria-label="Search teams" />
        <ComboboxList>
          <ComboboxItem value="design">Design</ComboboxItem>
          <ComboboxItem value="engineering">Engineering</ComboboxItem>
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}`,
  },
  inputs: {
    tasks: [
      "textarea",
      "multiline notes",
      "notes box",
      "long text field",
      "text input",
    ],
    description: 'Use Input with as="textarea" for multiline text.',
    code: `import { Input } from "@zentauri-ui/zentauri-components/ui/inputs";

export default function OrderNotes() {
  return (
    <label>
      Order notes
      <Input as="textarea" name="notes" rows={4} />
    </label>
  );
}`,
  },
  "data-table": {
    tasks: [
      "orders table",
      "sortable table",
      "searchable table",
      "paginated rows",
      "filterable data grid",
    ],
    description: "Display rows with column sorting, search, and pagination.",
    code: `import { DataTable } from "@zentauri-ui/zentauri-components/ui/data-table";

export default function OrdersTable() {
  return (
    <DataTable
      caption="Recent orders"
      appearance="default"
      size="md"
      stickyHeader={false}
      textAlign="left"
      data={[{ id: "ORD-1042", status: "Shipped" }]}
      columns={[
        { id: "id", header: "Order", accessor: "id", sortable: true },
        { id: "status", header: "Status", accessor: "status" },
      ]}
      getRowId={(row) => row.id}
      search={{ label: "Search orders" }}
      pagination={{ pageSize: 10 }}
    />
  );
}`,
  },
};
