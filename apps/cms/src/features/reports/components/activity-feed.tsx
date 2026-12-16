import { Activity as ActivityIcon } from "lucide-react";
import { UserAvatar } from "@/components/shared/avatars/user-avatar";
import { Skeleton } from "@/components/ui/skeleton";
import type { Activity } from "@/data/models/report/report.model";
import { ROLE_LABEL, STATUS_META } from "@/lib/constants/task";
import { timeAgo } from "@/lib/formatters/date";
import type { TaskStatus } from "@/data/models/task/task.model";
import type { TeamRole } from "@/data/models/team/team.model";
import { useActivity } from "../hooks/use-reports";

/** Turn an activity row into a short sentence. */
function describe(a: Activity): string {
  const d = a.details as Record<string, string | null | undefined>;
  const title = d.title ? `"${d.title}"` : "a task";
  switch (a.action) {
    case "task.created":
      return `created ${title}`;
    case "task.updated":
      return `edited ${title}`;
    case "task.assigned":
      return `reassigned ${title}`;
    case "task.deleted":
      return `deleted ${title}`;
    case "task.status_changed":
      return `moved ${title} to ${STATUS_META[d.to as TaskStatus]?.label.toLowerCase() ?? d.to}`;
    case "meeting.started":
      return "started the stand-up";
    case "meeting.ended":
      return "ended the stand-up";
    case "standup.posted":
      return "posted a stand-up update";
    case "standup.edited":
      return "edited their stand-up update";
    case "member.added":
      return `added ${d.name ?? "someone"} as ${ROLE_LABEL[d.role as TeamRole] ?? d.role}`;
    case "member.joined":
      return "joined the team";
    case "member.role_changed":
      return `changed a role to ${ROLE_LABEL[d.to as TeamRole] ?? d.to}`;
    case "member.removed":
      return "removed a member";
    case "team.created":
      return "created the team";
    default:
      return a.action;
  }
}

export function ActivityFeed({ teamId, limit = 20 }: { teamId: string; limit?: number }) {
  const { data, isLoading } = useActivity(teamId, limit);

  return (
    <section className="rounded-lg border bg-card shadow-card p-5">
      <h2 className="flex items-center gap-2 font-sans text-sm font-semibold tracking-normal">
        <ActivityIcon className="size-4 text-primary" /> Activity
      </h2>
      {isLoading ? (
        <div className="mt-4 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-9" />
          ))}
        </div>
      ) : !data?.length ? (
        <p className="mt-3 text-sm text-muted-foreground">Nothing has happened yet.</p>
      ) : (
        <ol className="relative mt-4 space-y-4 before:absolute before:bottom-2 before:left-3 before:top-2 before:w-px before:bg-border">
          {data.map((a) => (
            <li key={a.id} className="relative flex gap-3">
              <UserAvatar name={a.actorName || "?"} id={a.actorId} size="xs" className="ring-4 ring-card" />
              <p className="text-sm leading-snug">
                <span className="font-semibold">{a.actorName || "Someone"}</span>{" "}
                <span className="text-muted-foreground">{describe(a)}</span>
                <span className="block font-mono text-[0.6875rem] text-muted-foreground">{timeAgo(a.createdAt)}</span>
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
