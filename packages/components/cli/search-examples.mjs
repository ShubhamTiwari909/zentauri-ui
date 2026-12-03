import { catalogSearchExamples } from "./catalog-search-examples.mjs";

// Each entry describes a specific capability and shows the public package API.
export const searchExamples = {
  ...catalogSearchExamples,
  "tool-run-card": {
    tasks: [
      "tool run card",
      "agent run inspector",
      "agent tool call status",
      "tool execution timeline",
      "show tool input and output",
      "pending running succeeded failed",
      "debug agent runs",
    ],
    description:
      "Inspect agent tool runs with pending, running, succeeded, and failed states. Show JSON inputs and outputs, a failure message, or a retry action.",
    code: `import {
  ToolRunCard,
  type ToolRunCardProps,
} from "@zentauri-ui/zentauri-components/ui/tool-run-card";

const runs: ToolRunCardProps[] = [
  {
    name: "Load order",
    status: "succeeded",
    input: { orderId: "ORD-1047" },
    output: { quantity: 4 },
  },
  {
    name: "Check inventory",
    status: "running",
    input: { item: "Packing boxes" },
  },
  {
    name: "Estimate shipping",
    status: "failed",
    errorMessage: "The shipping estimate timed out.",
  },
  {
    name: "Prepare fulfillment summary",
    status: "pending",
  },
];

export default function AgentRunInspector() {
  return (
    <ol aria-label="Order fulfillment tool runs" className="grid gap-3">
      {runs.map((run) => (
        <li key={run.name}>
          <ToolRunCard {...run} appearance="teal" />
        </li>
      ))}
    </ol>
  );
}`,
  },
  "number-field": {
    tasks: [
      "number field",
      "number input",
      "numeric input",
      "quantity input",
      "quantity stepper",
      "minimum maximum step",
      "seat count",
      "decimal input",
      "order quantity",
    ],
    description:
      "Enter or step through a numeric value with optional bounds. Use min, max, and step for order quantities, seat counts, or other numeric fields.",
    code: `"use client";

import { useState } from "react";
import { NumberField, type NumberFieldValue } from "@zentauri-ui/zentauri-components/ui/number-field";

export default function Quantity() {
  const [quantity, setQuantity] = useState<NumberFieldValue>(2);

  return (
    <NumberField
      appearance="teal"
      label="Quantity"
      description="Choose 1 to 12 whole boxes."
      name="quantity"
      inputMode="numeric"
      value={quantity}
      onValueChange={(next) => setQuantity(next === null ? null : Math.round(next))}
      min={1}
      max={12}
      step={1}
    />
  );
}`,
  },
  "tag-input": {
    tasks: [
      "tag input",
      "token field",
      "chips input",
      "paste email addresses",
      "paste to add",
      "multiple email addresses",
      "invite recipients",
      "bulk invite",
      "project labels",
      "add keywords",
    ],
    description:
      "Create removable tags from typed text or pasted values. Validate each entry independently and keep rejected values in the editor for correction.",
    code: `"use client";

import { TagInput } from "@zentauri-ui/zentauri-components/ui/tag-input";

const emailPattern = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;

export default function InviteRecipients() {
  return (
    <TagInput
      appearance="teal"
      label="Email addresses"
      name="recipients"
      inputMode="email"
      autoComplete="off"
      placeholder="Paste or type emails"
      getTagKey={(email) => email.toLowerCase()}
      validateTag={(email) =>
        emailPattern.test(email) ? undefined : "Enter a valid email address."
      }
    />
  );
}`,
  },
  "confirmation-dialog": {
    tasks: [
      "confirmation dialog",
      "alert dialog",
      "async delete",
      "confirm delete",
      "delete project",
      "remove member",
      "revoke api key",
      "discard changes",
      "destructive action",
    ],
    description:
      "Ask for confirmation before a destructive action. Await the operation, close on success, and show a retryable error on failure.",
    code: `"use client";

import { ConfirmationDialog } from "@zentauri-ui/zentauri-components/ui/confirmation-dialog";

export default function DeleteProject({ projectId }: { projectId: string }) {
  return (
    <ConfirmationDialog
      appearance="teal"
      triggerLabel="Delete project"
      title="Delete this project?"
      description="This permanently removes the project and its settings."
      confirmLabel="Delete project"
      pendingLabel="Deleting…"
      errorMessage="The project could not be deleted. Try again."
      onConfirm={async () => {
        const response = await fetch("/api/projects/" + encodeURIComponent(projectId), {
          method: "DELETE",
        });
        if (!response.ok) throw new Error("Delete failed");
      }}
    />
  );
}`,
  },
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
