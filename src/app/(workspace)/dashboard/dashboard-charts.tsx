"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  type FindingGroup,
  type FindingGroupBy,
  type StatusCount,
} from "@/lib/dashboardMetrics";

const chartColors: Record<StatusCount["status"], string> = {
  Nihil: "var(--chart-nihil)",
  "N/A": "var(--chart-na)",
  Open: "var(--chart-open)",
  Closed: "var(--chart-closed)",
};

export function DashboardCharts({
  statusCounts,
  findingGroups,
  groupBy,
  onGroupByChange,
}: {
  statusCounts: StatusCount[];
  findingGroups: FindingGroup[];
  groupBy: FindingGroupBy;
  onGroupByChange: (groupBy: FindingGroupBy) => void;
}) {
  const totalChecked = statusCounts.reduce((total, item) => total + item.jumlah, 0);

  return (
    <div className="grid gap-8 xl:grid-cols-2">
      <section className="min-w-0 border-y border-outline-variant py-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-secondary">
            Progres Periode
          </p>
          <h2 className="mt-2 font-display text-headline-md text-on-surface">
            Rasio status pemeriksaan
          </h2>
        </div>
        {totalChecked ? (
          <div className="mt-5 grid items-center gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,0.8fr)]">
            <div
              className="h-64 min-w-0"
              role="img"
              aria-label={`Diagram status pemeriksaan. ${statusCounts.map((item) => `${item.status}: ${item.jumlah}`).join(", ")}`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusCounts}
                    dataKey="jumlah"
                    nameKey="status"
                    innerRadius="62%"
                    outerRadius="88%"
                    paddingAngle={2}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {statusCounts.map((item) => (
                      <Cell key={item.status} fill={chartColors[item.status]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [value, name]}
                    contentStyle={{
                      border: "1px solid var(--chart-axis)",
                      borderRadius: 6,
                      fontSize: 12,
                      backgroundColor: "var(--chart-tooltip-bg)",
                      color: "var(--chart-tooltip-text)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="grid gap-3">
              {statusCounts.map((item) => (
                <li key={item.status} className="flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-2 text-sm text-on-surface-variant">
                    <span
                      aria-hidden="true"
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: chartColors[item.status] }}
                    />
                    {item.status}
                  </span>
                  <span className="font-mono text-sm font-medium text-on-surface">
                    {item.jumlah}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-8 border border-dashed border-outline-variant px-4 py-10 text-center text-sm text-on-surface-variant">
            Belum ada pemeriksaan pada periode ini.
          </p>
        )}
      </section>

      <section className="min-w-0 border-y border-outline-variant py-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-secondary">
              Sebaran Temuan
            </p>
            <h2 className="mt-2 font-display text-headline-md text-on-surface">
              Temuan per {groupBy}
            </h2>
          </div>
          <div
            aria-label="Kelompokkan temuan"
            className="inline-flex rounded-md border border-outline-variant p-1"
            role="group"
          >
            {(["Maker", "Unit"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => onGroupByChange(option)}
                aria-pressed={groupBy === option}
                className={`min-h-8 rounded-sm px-3 text-xs font-medium ${
                  groupBy === option
                    ? "bg-secondary-container text-on-secondary-container"
                    : "text-on-surface-variant hover:bg-surface-container"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        {findingGroups.length ? (
          <div className="mt-5 h-[19rem] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={findingGroups}
                layout="vertical"
                margin={{ top: 4, right: 18, bottom: 4, left: 8 }}
              >
                <CartesianGrid stroke="var(--chart-grid)" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: "var(--chart-tick)", fontSize: 11 }}
                  axisLine={{ stroke: "var(--chart-axis)" }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="nama"
                  width={116}
                  tick={{ fill: "var(--chart-tick)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [`${value} temuan`, "Jumlah"]}
                  contentStyle={{
                    border: "1px solid var(--chart-axis)",
                    borderRadius: 6,
                    fontSize: 12,
                    backgroundColor: "var(--chart-tooltip-bg)",
                    color: "var(--chart-tooltip-text)",
                  }}
                />
                <Bar
                  dataKey="jumlah"
                  name="Temuan"
                  fill="var(--chart-bar)"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={24}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="mt-8 border border-dashed border-outline-variant px-4 py-10 text-center text-sm text-on-surface-variant">
            Belum ada temuan tercatat pada periode ini.
          </p>
        )}
      </section>
    </div>
  );
}
