const orders = Array.from({ length: 42 }, (_, index) => ({
  id: "ORD-" + (1042 + index),
  customer: ["Cedar Studio", "Atlas Labs", "Fieldwork", "Lumen", "Northstar"][
    index % 5
  ]!,
  total: 50 + ((index * 137) % 950),
}));

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const page = Number(params.get("page") ?? 1);
  const pageSize = Number(params.get("pageSize") ?? 5);
  if (!Number.isSafeInteger(page) || page < 1 || ![5, 10].includes(pageSize))
    return Response.json(
      { error: "Invalid page or page size" },
      { status: 400 },
    );
  if (params.get("fail") === "1")
    return Response.json({ error: "Simulated failure" }, { status: 503 });
  const search = (params.get("search") ?? "").trim().toLowerCase();
  const rows = orders.filter((row) =>
    (row.id + " " + row.customer).toLowerCase().includes(search),
  );
  const key = params.get("sortKey");
  const direction = params.get("sortDirection");
  if (
    (key === "customer" || key === "total") &&
    (direction === "ascending" || direction === "descending")
  ) {
    const sign = direction === "ascending" ? 1 : -1;
    rows.sort(
      (a, b) =>
        sign *
        (key === "total"
          ? a.total - b.total
          : a.customer.localeCompare(b.customer)),
    );
  }
  const start = (page - 1) * pageSize;
  return Response.json({
    rows: rows.slice(start, start + pageSize),
    totalRows: rows.length,
  });
}
