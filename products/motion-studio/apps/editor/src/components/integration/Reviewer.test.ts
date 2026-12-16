import { expect, it } from "vitest";
import { readReport } from "./report";
it("requires the exact review widths even when no issues were reported", () => {
  const report = {
    status: "passed",
    browser: "chromium",
    artifactDigest: "proof",
    scenario: "button-rows-v1",
    reduced: false,
    issues: [],
  };
  const read = (widths: number[]) => readReport(JSON.stringify({ ...report, widths }), "proof");
  expect(read([375, 768, 1440]).status).toBe("passed");
  for (const widths of [[375], [375, 768, 768], [375, 768, 1920]])
    expect(() => read(widths)).toThrow(/matching/);
});
