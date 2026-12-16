import { ChevronRight, Plus, Users } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { ROUTES } from "@/app/router/routes";
import { RoleBadge } from "@/components/shared/badges/status-badge";
import { PageHeader } from "@/components/shared/feedback/page-header";
import { EmptyState, ErrorState } from "@/components/shared/feedback/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/features/auth";
import { TeamFormDialog } from "../../components/team-form-dialog";
import { useTeamActions, useTeams } from "../../hooks/use-teams";

export default function TeamsPage() {
  const { isAdmin } = useSession();
  const { data: teams, isLoading, error, refetch } = useTeams();
  const { createTeam } = useTeamActions();
  const [creating, setCreating] = useState(false);

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Teams"
        description={isAdmin ? "Every team in StandUp. Roles are set per team." : "The teams you belong to."}
        actions={
          isAdmin ? (
            <Button onClick={() => setCreating(true)}>
              <Plus /> New team
            </Button>
          ) : null
        }
      />

      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20 rounded-lg" />
          ))}
        </div>
      ) : !teams?.length ? (
        <EmptyState
          icon={Users}
          title="No teams yet"
          description={isAdmin ? "Create the first team, then add people to it." : "Ask an admin to add you to a team."}
          action={isAdmin ? <Button onClick={() => setCreating(true)}>Create a team</Button> : null}
        />
      ) : (
        <ul className="divide-y overflow-hidden rounded-lg border bg-card shadow-card">
          {teams.map((team) => (
            <li key={team.id}>
              <Link
                to={ROUTES.team(team.id)}
                className="group flex items-center gap-4 px-5 py-4 transition-colors duration-150 hover:bg-background/70"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent font-display text-lg font-extrabold text-accent-foreground">
                  {team.name[0]}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{team.name}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {team.description || "No description"}
                  </p>
                </div>
                <div className="hidden text-right text-sm sm:block">
                  <p className="font-mono text-base font-medium">{team.openTaskCount}</p>
                  <p className="eyebrow text-muted-foreground">open tasks</p>
                </div>
                <div className="hidden text-right text-sm sm:block">
                  <p className="font-mono text-base font-medium">{team.memberCount}</p>
                  <p className="eyebrow text-muted-foreground">people</p>
                </div>
                <div className="w-28 text-right">
                  {team.myRole ? <RoleBadge role={team.myRole} /> : (
                    <span className="text-xs text-muted-foreground">Not a member</span>
                  )}
                </div>
                <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <TeamFormDialog
        open={creating}
        onOpenChange={setCreating}
        pending={createTeam.isPending}
        onSubmit={(v) => createTeam.mutate(v, { onSuccess: () => setCreating(false) })}
      />
    </div>
  );
}
