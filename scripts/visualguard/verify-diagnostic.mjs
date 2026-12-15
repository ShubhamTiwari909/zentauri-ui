import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.env.VISUALGUARD_RESULTS_DIR;
assert(root, "A separate diagnostic results directory is required");
const report = JSON.parse(readFileSync(join(root, "results.json"), "utf8"));
assert(
  report.stats.expected > 0,
  "The diagnostic must execute at least one test",
);
assert.equal(report.stats.unexpected, 0, "The diagnostic must pass");
assert.equal(report.stats.flaky, 0, "The diagnostic must not be flaky");
console.log(
  `Diagnostic passed ${report.stats.expected} case(s), skipped ${report.stats.skipped}; this is not a full-matrix result.`,
);
