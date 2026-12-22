import {
  matchesFilter,
  parseFilterGroup,
} from "@zentauri-ui/zentauri-components/ui/filter-builder/filters";
import {
  fields,
  records,
  readRecord,
} from "@/components/preview/filter-builder/records";

export async function POST(request: Request) {
  const tree = parseFilterGroup(await request.text(), fields);
  if (!tree) return Response.json({ error: "Invalid filter" }, { status: 400 });
  return Response.json(
    records.filter((row) =>
      matchesFilter(tree, (field) => readRecord(row, field), fields),
    ),
  );
}
