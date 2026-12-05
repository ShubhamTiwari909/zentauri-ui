"use client";

import { AreaChart } from "@zentauri-ui/zentauri-components/charts/area";
import {
  PieChart,
  chartPalette,
} from "@zentauri-ui/zentauri-components/charts/pie";
import { RadarChart } from "@zentauri-ui/zentauri-components/charts/radar";
import { StackedBarChart } from "@zentauri-ui/zentauri-components/charts/stacked-bar";
import {
  Card,
  CardBody,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@zentauri-ui/zentauri-components/ui/card";
import { useDashboard } from "./dashboard-context";
import { useDashboardTheme } from "@/components/dashboard/theme/theme-context";
import { sliceSeries } from "@/components/dashboard/lib/date-range";
import {
  categoryPerformance,
  channelSeries,
  revenueSeries,
  trafficSplit,
} from "@/components/dashboard/lib/mock-data";

const trafficColors = ["violet", "amber", "emerald", "rose"] as const;
const totalVisitors = trafficSplit.reduce(
  (total, item) => total + item.visitors,
  0,
);
const percent = new Intl.NumberFormat("en", { style: "percent" });
const traffic = trafficSplit.map((item, index) => {
  const color = trafficColors[index % trafficColors.length] ?? "violet";
  return { ...item, color };
});
const trafficLegend = traffic.map(({ source, visitors, color }) => ({
  name: `${source} ${percent.format(visitors / totalVisitors)}`,
  color: chartPalette[color].fill,
}));

function ChartCard({
  title,
  description,
  legend,
  children,
}: {
  title: string;
  description: string;
  legend: readonly { name: string; color: string }[];
  children: React.ReactNode;
}) {
  return (
    <Card appearance="glass" className="min-w-0 p-3 sm:p-5">
      <CardHeader>
        <CardTitle as="h2" className="text-base font-semibold">
          {title}
        </CardTitle>
        <CardDescription className="text-sm">{description}</CardDescription>
      </CardHeader>
      <CardBody className="mt-3 min-w-0 space-y-3">
        {children}
        <ul
          aria-label={`${title} legend`}
          className="flex flex-wrap gap-x-4 gap-y-2 text-xs"
        >
          {legend.map(({ name, color }) => (
            <li key={name} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-sm"
                style={{ backgroundColor: color }}
              />
              {name}
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}

export function ChartsGrid() {
  const { dateRange } = useDashboard();
  const { theme, mode, chartAppearance } = useDashboardTheme();
  const accent =
    mode === "dark" ? theme.swatch : (theme.tokens["--zui-brand"] ?? "#4f46e5");
  const neutral = mode === "dark" ? "#94a3b8" : "#475569";
  const chart = {
    appearance: chartAppearance,
    density: "compact",
    height: 280,
    showLegend: false,
    showTooltip: true,
  } as const;
  const revenueSeriesStyles = [
    { dataKey: "revenue", name: "Revenue", color: accent },
    { dataKey: "expenses", name: "Expenses", color: neutral },
  ];
  const channelSeriesStyles = [
    { dataKey: "organic", name: "Organic", color: accent },
    {
      dataKey: "paid",
      name: "Paid",
      color:
        theme.accentChart === "violet"
          ? mode === "dark"
            ? "#f9a8d4"
            : "#be185d"
          : mode === "dark"
            ? "#c084fc"
            : "#7c3aed",
    },
    {
      dataKey: "referral",
      name: "Referral",
      color:
        theme.accentChart === "amber"
          ? mode === "dark"
            ? "#67e8f9"
            : "#0e7490"
          : mode === "dark"
            ? "#fbbf24"
            : "#b45309",
    },
  ];
  const scoreSeriesStyles = [
    { dataKey: "score", name: "Score", color: accent },
    { dataKey: "benchmark", name: "Benchmark", color: neutral },
  ];

  return (
    <section
      aria-label="Charts"
      className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2"
    >
      <ChartCard
        title="Revenue vs Expenses"
        description="Monthly performance ($K)"
        legend={revenueSeriesStyles}
      >
        <AreaChart
          {...chart}
          data={sliceSeries(revenueSeries, dateRange)}
          xKey="month"
          showGrid
          series={revenueSeriesStyles}
        />
      </ChartCard>

      <ChartCard
        title="Acquisition Channels"
        description="Sessions by channel, per quarter"
        legend={channelSeriesStyles}
      >
        <StackedBarChart
          {...chart}
          data={sliceSeries(channelSeries, dateRange)}
          xKey="channel"
          showGrid
          series={channelSeriesStyles}
        />
      </ChartCard>

      <ChartCard
        title="Traffic Sources"
        description="Share of total visitors"
        legend={trafficLegend}
      >
        <PieChart
          {...chart}
          data={traffic}
          dataKey="visitors"
          nameKey="source"
          colorKey="color"
          innerRadius="48%"
          outerRadius="78%"
        />
      </ChartCard>

      <ChartCard
        title="Category Performance"
        description="Score vs benchmark by product line"
        legend={scoreSeriesStyles}
      >
        <RadarChart
          {...chart}
          data={categoryPerformance}
          xKey="category"
          showGrid
          series={scoreSeriesStyles}
        />
      </ChartCard>
    </section>
  );
}
