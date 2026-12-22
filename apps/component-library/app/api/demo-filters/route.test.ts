import { expect, it } from "vitest";
import { initial } from "@/components/preview/filter-builder/records";
import { POST } from "./route";

function send(tree: unknown) {
  return POST(
    new Request("http://localhost/api/demo-filters", {
      method: "POST",
      body: JSON.stringify(tree),
    }),
  );
}

it("includes zero and the upper endpoint but excludes the cutoff day", async () => {
  const response = await send(initial);
  expect(await response.json()).toMatchObject([{ amount: 0 }, { amount: 500 }]);
  const invalid = await send({
    ...initial,
    children: [{ ...initial.children[0], valueTo: "-1" }],
  });
  expect(invalid.status).toBe(400);
});
