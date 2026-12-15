import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.env.VISUALGUARD_RESULTS_DIR;
if (!root) throw new Error("VISUALGUARD_RESULTS_DIR is required");
const report = JSON.parse(readFileSync(join(root, "results.json"), "utf8"));
const { expected, unexpected, skipped, flaky } = report.stats;
console.log(
  `VisualGuard: ${expected} passed, ${unexpected} failed, ${skipped} skipped, ${flaky} flaky.`,
);
const failures = [];
if (report.errors?.length) {
  const message = (report.errors[0].message ?? "See full log")
    .replace(/\x1b\[[0-9;]*m/g, "")
    .split("\n")
    .find((line) => line.trim());
  console.log(
    `  Setup error: ${(message ?? "See full log").trim().slice(0, 240)}`,
  );
}
function visit(suite) {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests ?? []) {
      if (test.status !== "unexpected" && test.status !== "flaky") continue;
      const result = test.results?.at(-1);
      const raw = result?.errors?.[0]?.message ?? "See full log and trace";
      const message =
        raw
          .replace(/\x1b\[[0-9;]*m/g, "")
          .split("\n")
          .find((line) => line.trim()) ?? raw;
      failures.push(
        `${test.projectName}: ${spec.title} — ${message.trim().slice(0, 240)}`,
      );
    }
  }
  for (const child of suite.suites ?? []) visit(child);
}
for (const suite of report.suites ?? []) visit(suite);
for (const failure of failures.slice(0, 5)) console.log(`  ${failure}`);
if (failures.length > 5)
  console.log(`  ... ${failures.length - 5} more; see the full report.`);
console.log(`Full log, reports and traces: ${root}`);
