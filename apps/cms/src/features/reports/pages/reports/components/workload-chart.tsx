import { useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TeamReport } from "@/data/models/report/report.model";
import { STATUS_META } from "@/lib/constants/task";
import { cn } from "@/lib/utils";
import { CHART_STATUS_ORDER } from "./status-breakdown";

const KEY = { done: "done", in_progress: "inProgress", blocked: "blocked", todo: "todo" } as const;
const COLOR = {
  done: "var(--status-done)",
  in_progress: "var(--status-progress)",
  blocked: "var(--status-blocked)",
  todo: "var(--status-todo)",
} as const;

type Row = TeamReport["workload"][number];

/** Who is carrying what: a stacked bar per person, or the same numbers as a table. */
export function WorkloadChart({ workload }: { workload: Row[] }) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const height = Math.max(160, workload.length * 44 + 30);

  return (
    <section className="rounded-lg border bg-card shadow-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-sans text-sm font-semibold tracking-normal">Workload by person</h2>
          <p className="text-xs text-muted-foreground">All tasks assigned to each member</p>
        </div>
        <Tabs value={view} onValueChange={(v) => setView(v as "chart" | "table")}>
          <TabsList>
            <TabsTrigger value="chart">Chart</TabsTrigger>
            <TabsTrigger value="table">Table</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* legend: identity is never colour-alone */}
      <ul className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
        {CHART_STATUS_ORDER.map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-sm", STATUS_META[s].dot)} />
            {STATUS_META[s].label}
          </li>
        ))}
      </ul>

      {workload.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">No members with tasks yet.</p>
      ) : view === "chart" ? (
        <div className="mt-3" style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={workload} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 0 }} barSize={16}>
              <XAxis type="number" allowDecimals={false} hide />
              <YAxis
                type="category"
                dataKey="displayName"
                width={110}
                tick={{ fontSize: 12, fill: "var(--foreground)" }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: "var(--background)" }}
                content={({ active, payload }) => {
                  const r = payload?.[0]?.payload as Row | undefined;
                  if (!active || !r) return null;
                  return (
                    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-pop">
                      <p className="mb-1 font-semibold">{r.displayName}</p>
                      {CHART_STATUS_ORDER.map((s) => (
                        <p key={s} className="flex items-center gap-2 text-muted-foreground">
                          <span className={cn("size-2 rounded-sm", STATUS_META[s].dot)} />
                          {STATUS_META[s].label}
                          <span className="ml-auto pl-4 font-semibold text-foreground">{r[KEY[s]]}</span>
                        </p>
                      ))}
                    </div>
                  );
                }}
              />
              {CHART_STATUS_ORDER.map((s, i) => (
                <Bar
                  key={s}
                  dataKey={KEY[s]}
                  stackId="w"
                  fill={COLOR[s]}
                  stroke="var(--card)"
                  strokeWidth={2}
                  radius={i === CHART_STATUS_ORDER.length - 1 ? [0, 3, 3, 0] : 0}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="eyebrow text-left text-muted-foreground">
              <tr>
                <th className="py-2 font-medium">Person</th>
                {CHART_STATUS_ORDER.map((s) => (
                  <th key={s} className="py-2 text-right font-medium">
                    {STATUS_META[s].label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {workload.map((r) => (
                <tr key={r.userId}>
                  <td className="py-2">{r.displayName}</td>
                  {CHART_STATUS_ORDER.map((s) => (
                    <td key={s} className="py-2 text-right font-mono tabular-nums">
                      {r[KEY[s]]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
