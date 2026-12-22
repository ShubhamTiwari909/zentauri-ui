import CodeHighlight from "@/components/CodeHighlight";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ServerOrders } from "../components/server-orders";
import { Section } from "@/components/common/Section";
import { variantLeadComment } from "@/components/common/variant-code-prefix";
import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";

import { DataTableDemo } from "../components/data-table-demo";
import { DataTablePlayground } from "../components/data-table-playground";

const dataTableSnippet = `${variantLeadComment(
  "DataTable · search, selection, visibility, sorting, pagination",
)}
<DataTable
  aria-label="Team members"
  columns={columns}
  data={members}
  enableColumnVisibility
  enableRowSelection
  getRowId={(row) => row.id}
  pagination={{ pageSize: 2 }}
  search={{ placeholder: "Search members" }}
  bulkActions={[
    {
      label: "Invite selected",
      onSelect: (rows) => inviteMembers(rows),
    },
  ]}
/>`;

export function DataTableExamplesSection() {
  return (
    <Section>
      <h2 className="mt-3 text-2xl font-semibold text-slate-900 dark:text-white">
        Pro table workflow
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-900 dark:text-slate-400">
        Search records, sort columns, select rows for bulk actions, hide
        optional fields, and paginate processed results from one typed
        component.
      </p>
      <div className="mt-6">
        <PreviewCodeShowcase code={dataTableSnippet}>
          <DataTableDemo />
        </PreviewCodeShowcase>
      </div>
      <div className="mt-10 min-w-0 space-y-4" id="server-side">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
          Server-side pagination
        </h3>
        <p className="max-w-2xl text-sm leading-6 text-slate-900 dark:text-slate-400">
          Search the full order history, sort by total or change pages. Each
          request returns one page and the total matching count. Select orders
          across pages, then return to check their selections. Simulate an error
          to try the same query again.
        </p>
        <PreviewCodeShowcase
          code={readFileSync(
            join(
              process.cwd(),
              "components/preview/data-table/components/server-orders.tsx",
            ),
            "utf8",
          )}
        >
          <ServerOrders />
        </PreviewCodeShowcase>
        <details className="text-slate-900 dark:text-white">
          <summary className="cursor-pointer">
            Next.js route · app/api/demo-orders/route.ts
          </summary>
          <CodeHighlight
            codeString={readFileSync(
              join(process.cwd(), "app/api/demo-orders/route.ts"),
              "utf8",
            )}
          />
        </details>
      </div>
      <div className="mt-10">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
          Appearance playground
        </h3>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-900 dark:text-slate-400">
          Change the table appearance, size, sticky header, selection, and
          column visibility controls while the code snippet updates with the
          selected options.
        </p>
        <DataTablePlayground />
      </div>
    </Section>
  );
}
