import { MailPlus, MoreHorizontal, ShieldCheck, ShieldOff, Users, X } from "lucide-react";
import { useState } from "react";
import { UserAvatar } from "@/components/shared/avatars/user-avatar";
import { PageHeader } from "@/components/shared/feedback/page-header";
import { EmptyState, ErrorState } from "@/components/shared/feedback/states";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Invite } from "@/data/models/people/invite.model";
import { useSession } from "@/features/auth";
import { useTeams } from "@/features/teams";
import { ROLE_LABEL } from "@/lib/constants/task";
import { formatDay, timeAgo } from "@/lib/formatters/date";
import { cn } from "@/lib/utils";
import { useInvites, usePeople, usePeopleActions } from "../../hooks/use-people";
import { NO_TEAM } from "../../schemas/invite.schema";
import { InviteDialog } from "./components/invite-dialog";

const INVITE_STATUS: Record<Invite["status"], string> = {
  pending: "bg-sunrise-soft text-sunrise-foreground",
  accepted: "bg-accent text-accent-foreground",
  revoked: "bg-foreground/6 text-muted-foreground",
  expired: "bg-foreground/6 text-muted-foreground",
};

export default function PeoplePage() {
  const { user } = useSession();
  const people = usePeople();
  const invites = useInvites();
  const teams = useTeams();
  const actions = usePeopleActions();
  const [inviting, setInviting] = useState(false);
  const teamName = (id: string | null) => teams.data?.find((t) => t.id === id)?.name;
  const pendingCount = invites.data?.filter((i) => i.status === "pending").length ?? 0;

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="People"
        description="Everyone with an account, and the invites waiting to be accepted."
        actions={
          <Button onClick={() => setInviting(true)}>
            <MailPlus /> Invite someone
          </Button>
        }
      />

      <Tabs defaultValue="people">
        <TabsList className="mb-5">
          <TabsTrigger value="people">
            People <span className="font-mono text-xs text-muted-foreground">{people.data?.length ?? ""}</span>
          </TabsTrigger>
          <TabsTrigger value="invites">
            Invites
            {pendingCount ? (
              <span className="rounded-sm bg-sunrise px-1.5 font-mono text-xs font-medium text-sunrise-foreground">
                {pendingCount}
              </span>
            ) : null}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="people">
          {people.error ? (
            <ErrorState error={people.error} onRetry={() => void people.refetch()} />
          ) : people.isLoading ? (
            <ListSkeleton />
          ) : !people.data?.length ? (
            <EmptyState icon={Users} title="No one here yet" description="Invite your team to get started." />
          ) : (
            <ul className="divide-y overflow-hidden rounded-lg border bg-card shadow-card">
              {people.data.map((p) => (
                <li key={p.id} className="flex items-center gap-4 px-5 py-3.5">
                  <UserAvatar name={p.name} id={p.id} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {p.name}
                      {p.id === user?.id ? <span className="ml-2 text-xs text-muted-foreground">(you)</span> : null}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">{p.email}</p>
                  </div>
                  <span className="hidden font-mono text-xs text-muted-foreground sm:block">
                    Joined {formatDay(p.createdAt.slice(0, 10))}
                  </span>
                  <span
                    className={cn(
                      "whitespace-nowrap rounded-sm px-2 py-0.5 text-xs font-semibold",
                      p.role === "admin" ? "bg-primary text-primary-foreground" : "bg-foreground/6 text-muted-foreground",
                    )}
                  >
                    {p.role === "admin" ? "Platform admin" : "User"}
                  </span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label={`Actions for ${p.name}`} disabled={p.id === user?.id}>
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {p.role === "admin" ? (
                        <DropdownMenuItem onSelect={() => actions.setRole.mutate({ userId: p.id, role: "user" })}>
                          <ShieldOff /> Remove platform admin
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onSelect={() => actions.setRole.mutate({ userId: p.id, role: "admin" })}>
                          <ShieldCheck /> Make platform admin
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="invites">
          {invites.error ? (
            <ErrorState error={invites.error} onRetry={() => void invites.refetch()} />
          ) : invites.isLoading ? (
            <ListSkeleton />
          ) : !invites.data?.length ? (
            <EmptyState
              icon={MailPlus}
              title="No invites sent"
              description="Invite someone by email. They'll join the team you pick."
              action={<Button onClick={() => setInviting(true)}>Invite someone</Button>}
            />
          ) : (
            <ul className="divide-y overflow-hidden rounded-lg border bg-card shadow-card">
              {invites.data.map((inv) => (
                <li key={inv.id} className="flex flex-wrap items-center gap-4 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{inv.email}</p>
                    <p className="text-sm text-muted-foreground">
                      {inv.teamId && inv.teamRole
                        ? `${ROLE_LABEL[inv.teamRole]} in ${teamName(inv.teamId) ?? "a team"}`
                        : "No team"}
                      {inv.platformRole === "admin" ? " · platform admin" : ""} · invited by{" "}
                      {inv.invitedByName} {timeAgo(inv.createdAt)}
                    </p>
                  </div>
                  <span className={cn("whitespace-nowrap rounded-sm px-2 py-0.5 text-xs font-semibold capitalize", INVITE_STATUS[inv.status])}>
                    {inv.status}
                  </span>
                  {inv.status === "pending" ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => actions.revoke.mutate(inv.id)}
                      disabled={actions.revoke.isPending}
                    >
                      <X /> Revoke
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>

      <InviteDialog
        open={inviting}
        onOpenChange={setInviting}
        teams={teams.data ?? []}
        pending={actions.invite.isPending}
        onSubmit={(v) =>
          actions.invite.mutate(
            {
              email: v.email,
              platformRole: v.platformRole,
              ...(v.teamId !== NO_TEAM ? { teamId: v.teamId, teamRole: v.teamRole } : {}),
            },
            { onSuccess: () => setInviting(false) },
          )
        }
      />
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-2">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-16 rounded-lg" />
      ))}
    </div>
  );
}
