import type { TeamReport } from "@/data/models/report/report.model";
import type { TaskStatus } from "@/data/models/task/task.model";
import { STATUS_META } from "@/lib/constants/task";
import { cn } from "@/lib/utils";

/**
 * Part-to-whole as one segmented bar.
 * Order done -> in progress -> blocked -> to do keeps red and green apart
 * (validated for colour-blind separation); every segment is also labelled.
 */
export const CHART_STATUS_ORDER: TaskStatus[] = ["done", "in_progress", "blocked", "todo"];

export function StatusBreakdown({ report }: { report: TeamReport }) {
  const total = report.total || 1;
  return (
    <section className="rounded-lg border bg-card shadow-card p-5">
      <h2 className="font-sans text-sm font-semibold tracking-normal">Where the work is</h2>
      <p className="text-xs text-muted-foreground">{report.total} tasks in this team</p>

      <div className="mt-5 flex h-4 gap-0.5 overflow-hidden rounded-[4px]" role="img" aria-label={CHART_STATUS_ORDER.map((s) => `${STATUS_META[s].label} ${report.byStatus[s]}`).join(", ")}>
        {report.total === 0 ? <div className="flex-1 bg-foreground/8" /> : null}
        {CHART_STATUS_ORDER.map((s) =>
          report.byStatus[s] > 0 ? (
            <div
              key={s}
              title={`${STATUS_META[s].label}: ${report.byStatus[s]}`}
              className={cn("h-full transition-[flex-grow] duration-500 hover:brightness-110", STATUS_META[s].dot)}
              style={{ flexGrow: report.byStatus[s] / total }}
            />
          ) : null,
        )}
      </div>

      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
        {CHART_STATUS_ORDER.map((s) => (
          <li key={s} className="flex items-start gap-2">
            <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-sm", STATUS_META[s].dot)} />
            <span>
              <span className="block font-mono text-xl font-medium tabular-nums tracking-tight">{report.byStatus[s]}</span>
              <span className="block text-xs text-muted-foreground">
                {STATUS_META[s].label} · {Math.round((report.byStatus[s] / total) * 100)}%
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
