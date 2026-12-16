import { REVIEW_WIDTHS } from "@motion-studio/exporters";
export type Issue = { width: number; time: number; message: string };
export type Evidence = { status: string; browser: string; reduced: boolean; issues: Issue[] };
export function readReport(text: string, digest: string): Evidence {
  const data = JSON.parse(text);
  if (
    data?.artifactDigest !== digest ||
    JSON.stringify(data.widths) !== JSON.stringify(REVIEW_WIDTHS) ||
    data.scenario !== "button-rows-v1" ||
    typeof data.browser !== "string" ||
    typeof data.reduced !== "boolean" ||
    !Array.isArray(data.issues) ||
    !["failed", "incomplete", "passed"].includes(data.status) ||
    data.issues.length > 96
  )
    throw Error("Choose a matching inspection report for these exact files.");
  const issues: Issue[] = [];
  for (const item of data.issues) {
    if (
      !REVIEW_WIDTHS.some((w) => w === item.width) ||
      !Number.isFinite(item.time) ||
      typeof item.message !== "string"
    )
      throw Error("Choose a report for the standard review widths.");
    issues.push({
      width: item.width,
      time: item.time,
      message: [
        item.slot,
        item.property,
        item.message,
        typeof item.deviation === "number" ? "Deviation " + item.deviation.toFixed(3) : "",
      ]
        .filter((v) => typeof v === "string" && v)
        .join(" · "),
    });
  }
  return { status: data.status, browser: data.browser, reduced: data.reduced, issues };
}
