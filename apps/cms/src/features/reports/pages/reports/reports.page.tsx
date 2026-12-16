import { OctagonAlert } from "lucide-react";
import { PageHeader } from "@/components/shared/feedback/page-header";
import { ErrorState } from "@/components/shared/feedback/states";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NoTeamState } from "@/features/teams";
import { cn } from "@/lib/utils";
import { ActivityFeed } from "../../components/activity-feed";
import { useReports } from "../../hooks/use-reports";
import { DailyBars } from "./components/daily-bars";
import { StatusBreakdown } from "./components/status-breakdown";
import { WorkloadChart } from "./components/workload-chart";

export default function ReportsPage() {
  const r = useReports();

  if (!r.isLoading && !r.team && !r.error) return <NoTeamState />;

  return (
    <div>
      <PageHeader
        title="Reports"
        description={r.team ? `How ${r.team.name} is doing.` : undefined}
        actions={
          <Tabs value={String(r.days)} onValueChange={(v) => r.setDays(Number(v) as 7 | 14 | 30)}>
            <TabsList aria-label="Time range">
              <TabsTrigger value="7">7 days</TabsTrigger>
              <TabsTrigger value="14">14 days</TabsTrigger>
              <TabsTrigger value="30">30 days</TabsTrigger>
            </TabsList>
          </Tabs>
        }
      />

      {r.error ? (
        <ErrorState error={r.error} onRetry={() => void r.refetch()} />
      ) : r.isLoading || !r.report ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
          <Skeleton className="h-64 rounded-lg lg:col-span-4" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Stat label="Done" value={`${r.report.completionRate}%`} hint={`${r.report.byStatus.done} of ${r.report.total} tasks`} />
              <Stat
                label="Open"
                value={r.report.total - r.report.byStatus.done}
                hint="To do, in progress or blocked"
              />
              <Stat label="Blocked" value={r.report.byStatus.blocked} hint="Need help now" alert={r.report.byStatus.blocked > 0} />
              <Stat label="Overdue" value={r.report.overdue} hint="Past their due date" alert={r.report.overdue > 0} />
            </div>

            <StatusBreakdown report={r.report} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <DailyBars
                title="Tasks completed"
                subtitle={`Per day, last ${r.days} days`}
                data={r.report.trend.map((t) => ({ date: t.date, value: t.completed }))}
                color="var(--status-done)"
                unit="completed"
              />
              <DailyBars
                title="Stand-up updates"
                subtitle={`Posted per day, last ${r.days} days`}
                data={r.report.trend.map((t) => ({ date: t.date, value: t.standups }))}
                color="var(--primary)"
                unit="updates"
              />
            </div>

            <WorkloadChart workload={r.report.workload} />

            {r.report.blocked.length > 0 ? (
              <section className="rounded-lg border bg-card shadow-card p-5">
                <h2 className="flex items-center gap-2 font-sans text-sm font-semibold tracking-normal">
                  <OctagonAlert className="size-4 text-status-blocked" /> Blocked tasks
                </h2>
                <ul className="mt-3 divide-y">
                  {r.report.blocked.map((b) => (
                    <li key={b.id} className="py-2.5">
                      <p className="text-sm font-medium">{b.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {b.assigneeName ?? "Unassigned"}
                        {b.blockedReason ? ` · ${b.blockedReason}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          {r.team ? <ActivityFeed teamId={r.team.id} limit={25} /> : null}
        </div>
      )}
    </div>
  );
}

function Stat(props: { label: string; value: string | number; hint: string; alert?: boolean }) {
  return (
    <div className="rounded-lg border bg-card shadow-card px-4 py-4">
      <p
        className={cn(
          "font-mono text-3xl font-medium tabular-nums tracking-tight",
          props.alert && "text-status-blocked-ink",
        )}
      >
        {props.value}
      </p>
      <p className="mt-1 text-sm font-semibold">{props.label}</p>
      <p className="text-xs text-muted-foreground">{props.hint}</p>
    </div>
  );
}
