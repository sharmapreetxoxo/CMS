import { ArrowLeft, Pencil, UserMinus, UserPlus } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { ROUTES } from "@/app/router/routes";
import { UserAvatar } from "@/components/shared/avatars/user-avatar";
import { RoleBadge } from "@/components/shared/badges/status-badge";
import { ErrorState } from "@/components/shared/feedback/states";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { TeamRole } from "@/data/models/team/team.model";
import { useSession } from "@/features/auth";
import { ActivityFeed } from "@/features/reports";
import { canManageMembers, ROLE_LABEL } from "@/lib/constants/task";
import { formatDay } from "@/lib/formatters/date";
import { TeamFormDialog } from "../../components/team-form-dialog";
import { useTeamActions, useTeamDetails } from "../../hooks/use-teams";
import { AddMemberDialog } from "./components/add-member-dialog";

const ROLE_HELP: Record<TeamRole, string> = {
  admin: "Manages members, tasks and the meeting",
  scrum_master: "Runs the stand-up, creates and assigns tasks",
  member: "Posts updates, moves their own tasks",
  viewer: "Read-only",
};

export default function TeamDetailsPage() {
  const { teamId = "" } = useParams();
  const { user, isAdmin } = useSession();
  const { team, members } = useTeamDetails(teamId);
  const actions = useTeamActions(teamId);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);

  if (team.error) return <ErrorState error={team.error} onRetry={() => void team.refetch()} />;
  if (team.isLoading || !team.data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 rounded-lg" />
      </div>
    );
  }

  const t = team.data;
  const manage = canManageMembers(t.myRole);

  return (
    <div>
      <Link
        to={ROUTES.teams}
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> All teams
      </Link>
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4 border-b pb-5">
        <div className="flex items-center gap-4">
          <span className="flex size-14 items-center justify-center rounded-lg bg-sidebar font-display text-2xl font-extrabold text-sunrise">
            {t.name[0]}
          </span>
          <div>
            <h1 className="text-[1.75rem] font-extrabold leading-tight sm:text-3xl">{t.name}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground sm:text-[0.9375rem]">{t.description || "No description yet"}</p>
          </div>
        </div>
        {manage ? (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil /> Edit team
            </Button>
            {isAdmin ? (
              <Button onClick={() => setAdding(true)}>
                <UserPlus /> Add member
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="overflow-hidden rounded-lg border bg-card shadow-card">
          <header className="flex items-center justify-between border-b px-5 py-4">
            <h2 className="eyebrow text-muted-foreground">
              Members <span className="text-foreground">{members.data?.length ?? 0}</span>
            </h2>
            <span className="text-xs text-muted-foreground">Roles apply to this team only</span>
          </header>
          {members.isLoading ? (
            <div className="space-y-2 p-5">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : (
            <ul className="divide-y">
              {members.data?.map((m) => (
                <li key={m.userId} className="flex flex-wrap items-center gap-4 px-5 py-3 transition-colors hover:bg-background/60">
                  <UserAvatar name={m.displayName} id={m.userId} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {m.displayName}
                      {m.userId === user?.id ? <span className="ml-2 text-xs text-muted-foreground">(you)</span> : null}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {ROLE_HELP[m.role]} · joined {formatDay(m.joinedAt.slice(0, 10))}
                    </p>
                  </div>
                  {manage ? (
                    <div className="flex items-center gap-1">
                      <Select
                        value={m.role}
                        onValueChange={(role) => actions.changeRole.mutate({ userId: m.userId, role: role as TeamRole })}
                      >
                        <SelectTrigger className="h-8 w-40" aria-label={`Role for ${m.displayName}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.keys(ROLE_LABEL) as TeamRole[]).map((r) => (
                            <SelectItem key={r} value={r}>
                              {ROLE_LABEL[r]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${m.displayName}`}
                        onClick={() => {
                          if (window.confirm(`Remove ${m.displayName} from ${t.name}? Their open tasks become unassigned.`)) {
                            actions.removeMember.mutate(m.userId);
                          }
                        }}
                      >
                        <UserMinus className="text-muted-foreground" />
                      </Button>
                    </div>
                  ) : (
                    <RoleBadge role={m.role} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <ActivityFeed teamId={teamId} />
      </div>

      <AddMemberDialog
        open={adding}
        onOpenChange={setAdding}
        members={members.data ?? []}
        pending={actions.addMember.isPending}
        onSubmit={(v) => actions.addMember.mutate(v, { onSuccess: () => setAdding(false) })}
      />
      <TeamFormDialog
        open={editing}
        onOpenChange={setEditing}
        initial={{ name: t.name, description: t.description }}
        pending={actions.updateTeam.isPending}
        onSubmit={(v) => actions.updateTeam.mutate(v, { onSuccess: () => setEditing(false) })}
      />
    </div>
  );
}
