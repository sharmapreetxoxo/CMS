import type { TaskPriority, TaskStatus } from "@/data/models/task/task.model";
import type { TeamRole } from "@/data/models/team/team.model";
import { PRIORITY_META, ROLE_LABEL, STATUS_META } from "@/lib/constants/task";
import { cn } from "@/lib/utils";

export function StatusBadge({ status, className }: { status: TaskStatus; className?: string }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm px-2 py-0.5 text-xs font-semibold",
        meta.soft,
        meta.text,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

/** Three little bars, filled by priority. */
export function PriorityBars({ priority }: { priority: TaskPriority }) {
  const { bars, label } = PRIORITY_META[priority];
  return (
    <span className="inline-flex items-end gap-0.5" title={`${label} priority`}>
      {[1, 2, 3].map((n) => (
        <span
          key={n}
          className={cn(
            "w-1 rounded-sm",
            n === 1 ? "h-1.5" : n === 2 ? "h-2.5" : "h-3.5",
            n <= bars ? (priority === "high" ? "bg-status-blocked" : "bg-foreground/70") : "bg-foreground/12",
          )}
        />
      ))}
      <span className="sr-only">{label} priority</span>
    </span>
  );
}

const ROLE_STYLE: Record<TeamRole, string> = {
  admin: "bg-primary text-primary-foreground",
  scrum_master: "bg-sunrise-soft text-sunrise-foreground",
  member: "bg-accent text-accent-foreground",
  viewer: "bg-foreground/6 text-muted-foreground",
};

export function RoleBadge({ role }: { role: TeamRole }) {
  return (
    <span className={cn("whitespace-nowrap rounded-sm px-2 py-0.5 text-xs font-semibold", ROLE_STYLE[role])}>
      {ROLE_LABEL[role]}
    </span>
  );
}
