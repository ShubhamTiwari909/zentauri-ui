import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@zentauri-ui/zentauri-components/ui/table";
import { FiCheckCircle, FiFileText, FiGrid, FiPackage } from "react-icons/fi";

import { PACKAGE_TEST_HEALTH } from "./package-health-data";
import { SectionShell } from "./section-shell";
import content from "../home-content.module.css";

const TEST_TOTALS = [
  {
    label: "Test files",
    value: String(PACKAGE_TEST_HEALTH.files.total),
    detail: `${PACKAGE_TEST_HEALTH.files.passed} passed`,
    icon: FiFileText,
  },
  {
    label: "Assertions",
    value: String(PACKAGE_TEST_HEALTH.tests.total),
    detail: `${PACKAGE_TEST_HEALTH.tests.passed} passed`,
    icon: FiCheckCircle,
  },
  {
    label: "Areas",
    value: String(PACKAGE_TEST_HEALTH.areas.length),
    detail: "Tracked coverage areas",
    icon: FiGrid,
  },
  {
    label: "Package",
    value: "npm",
    detail: "@zentauri-ui/zentauri-components",
    icon: FiPackage,
  },
] as const;

const TEST_AREAS = PACKAGE_TEST_HEALTH.areas;

export function HomePackageHealth() {
  return (
    <SectionShell
      title="Published on npm and covered by Vitest"
      lead="The component package is tracked with live npm badges and a current test snapshot across UI primitives, hooks, and CLI behavior."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://img.shields.io/npm/v/@zentauri-ui/zentauri-components"
            alt="@zentauri-ui/zentauri-components npm version"
            width="184"
            height="20"
            loading="lazy"
            decoding="async"
            className="h-5 w-auto"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://img.shields.io/npm/dm/@zentauri-ui/zentauri-components"
            alt="@zentauri-ui/zentauri-components monthly npm downloads"
            width="214"
            height="20"
            loading="lazy"
            decoding="async"
            className="h-5 w-auto"
          />
        </div>

        <div className={content.metrics}>
          {TEST_TOTALS.map(({ label, value, detail, icon: Icon }) => (
            <article key={label} className="min-w-0">
              <div className="flex items-center gap-3">
                <span className="text-[color:var(--accent-text)]">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">
                    {label}
                  </p>
                  <p className="text-2xl font-semibold tracking-tight">
                    {value}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-sm leading-6 text-[color:var(--muted)]">
                {detail}
              </p>
            </article>
          ))}
        </div>

        <div className={content.tableWrap}>
          <Table appearance="sky" className="border-0">
            <TableHeader>
              <TableRow>
                <TableHead className="p-5">Area</TableHead>
                <TableHead className="p-5 text-right">Files</TableHead>
                <TableHead className="p-5 text-right">Tests</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {TEST_AREAS.map((row) => (
                <TableRow key={row.area}>
                  <TableCell className="p-5 font-medium">{row.area}</TableCell>
                  <TableCell className="p-5 text-right">{row.files}</TableCell>
                  <TableCell className="p-5 text-right">{row.tests}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </SectionShell>
  );
}
