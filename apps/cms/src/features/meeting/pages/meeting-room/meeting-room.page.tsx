import { OctagonAlert, PencilLine, Play, Square, Users } from "lucide-react";
import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/shared/feedback/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/features/auth";
import { BlockedReasonDialog, TaskDialog, useStatusChange, useTaskActions } from "@/features/tasks";
import { NoTeamState } from "@/features/teams";
import { formatLongDay, formatTime } from "@/lib/formatters/date";
import { cn } from "@/lib/utils";
import { useMeetingRoom } from "../../hooks/use-meeting-room";
import { SpeakerPanel } from "./components/speaker-panel";
import { SpeakingRing } from "./components/speaking-ring";
import { StandupDialog } from "./components/standup-dialog";

export default function MeetingRoomPage() {
  const m = useMeetingRoom();
  const { user } = useSession();
  const taskActions = useTaskActions(m.team?.id);
  const status = useStatusChange(m.team?.id);
  const [standupOpen, setStandupOpen] = useState(false);
  const [assignTo, setAssignTo] = useState<string | null>(null);

  if (!m.isLoading && !m.team && !m.error) return <NoTeamState />;
  if (m.error) return <ErrorState error={m.error} onRetry={() => void m.room.refetch()} />;
  if (m.isLoading || !m.room.data) return <MeetingSkeleton />;

  const { date } = m.room.data;
  const ringStatus = m.meeting?.status ?? "none";
  const posted = m.speakers.filter((s) => m.postedIds.has(s.userId)).length;

  return (
    <div>
      {/* header */}
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b pb-5">
        <div>
          <p className="eyebrow text-muted-foreground">{formatLongDay(date)}</p>
          <h1 className="mt-1.5 flex flex-wrap items-center gap-3 text-[1.75rem] font-extrabold leading-tight sm:text-3xl">
            {m.team?.name} stand-up
            <MeetingStatusChip status={ringStatus} startedAt={m.meeting?.startedAt ?? null} />
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {m.canPost ? (
            <Button variant="outline" onClick={() => setStandupOpen(true)}>
              <PencilLine /> {m.myUpdate ? "Edit my update" : "Post my update"}
            </Button>
          ) : null}
          {m.canRun ? (
            m.isLive ? (
              <Button variant="secondary" onClick={() => m.end.mutate()} disabled={m.end.isPending}>
                <Square className="fill-current" /> End stand-up
              </Button>
            ) : (
              <Button variant="sunrise" onClick={() => m.start.mutate()} disabled={m.start.isPending}>
                <Play className="fill-current" /> {ringStatus === "ended" ? "Restart" : "Start"} stand-up
              </Button>
            )
          ) : null}
        </div>
      </div>

      {m.speakers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No one to call on yet"
          description="Add members to this team and they'll take their turns here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 xl:grid-cols-[380px_minmax(0,1fr)]">
          {/* left: the ring */}
          <div className="space-y-6">
            <div className="rounded-lg border bg-card py-6 shadow-card">
              <SpeakingRing
                speakers={m.speakers}
                currentIndex={m.speakerIndex}
                postedIds={m.postedIds}
                elapsed={m.elapsed}
                status={ringStatus}
                onSelect={m.goTo}
              />
              <div className="mx-6 mt-4">
                <div className="flex items-baseline justify-between text-muted-foreground">
                  <span className="eyebrow">Updates posted</span>
                  <span className="font-mono text-xs font-medium text-foreground">
                    {posted} of {m.speakers.length}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-foreground/8">
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-500"
                    style={{ width: `${(posted / m.speakers.length) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <section className="rounded-lg border bg-card p-5 shadow-card">
              <h2 className="flex items-center gap-2 font-sans text-sm font-semibold tracking-normal">
                <OctagonAlert className="size-4 text-status-blocked" />
                Blocked right now
                <span className="font-mono text-xs font-medium text-muted-foreground">{m.blocked.length}</span>
              </h2>
              {m.blocked.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">Nothing is blocked. Keep it that way.</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {m.blocked.map((t) => (
                    <li key={t.id} className="border-l-2 border-status-blocked pl-3">
                      <p className="text-sm font-medium">{t.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {t.assigneeName ?? "Unassigned"}
                        {t.blockedReason ? `: ${t.blockedReason}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* right: whoever is speaking */}
          {m.speaker ? (
            <SpeakerPanel
              speaker={m.speaker}
              speakers={m.speakers}
              postedIds={m.postedIds}
              position={{ index: m.speakerIndex, total: m.speakers.length }}
              update={m.updateFor(m.speaker.userId)}
              tasks={m.tasksFor(m.speaker.userId)}
              canAssign={m.canRun}
              canMoveTask={(t) => m.canRun || t.assigneeId === user?.id}
              onPrev={m.prev}
              onNext={m.next}
              onPick={m.goTo}
              onAssign={() => setAssignTo(m.speaker!.userId)}
              onStatus={status.request}
            />
          ) : null}
        </div>
      )}

      <StandupDialog
        open={standupOpen}
        onOpenChange={setStandupOpen}
        existing={m.myUpdate}
        pending={m.postUpdate.isPending}
        onSubmit={(input) => m.postUpdate.mutate(input, { onSuccess: () => setStandupOpen(false) })}
      />
      <TaskDialog
        open={assignTo !== null}
        onOpenChange={(o) => !o && setAssignTo(null)}
        members={m.members}
        defaultAssigneeId={assignTo ?? undefined}
        pending={taskActions.create.isPending}
        onSubmit={(input) => taskActions.create.mutate(input, { onSuccess: () => setAssignTo(null) })}
      />
      <BlockedReasonDialog {...status.blockDialog} />
    </div>
  );
}

function MeetingStatusChip({ status, startedAt }: { status: string; startedAt: string | null }) {
  if (status === "live") {
    return (
      <span className="inline-flex items-center gap-2 rounded-md bg-sunrise px-2.5 py-1 font-sans text-xs font-bold tracking-normal text-sunrise-foreground">
        <span className="size-2 animate-pulse rounded-full bg-sunrise-foreground" />
        Live{startedAt ? ` since ${formatTime(startedAt)}` : ""}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "rounded-md px-2.5 py-1 font-sans text-xs font-semibold tracking-normal",
        status === "ended" ? "bg-accent text-accent-foreground" : "bg-foreground/6 text-muted-foreground",
      )}
    >
      {status === "ended" ? "Done for today" : "Not started"}
    </span>
  );
}

function MeetingSkeleton() {
  return (
    <div>
      <Skeleton className="mb-7 h-14 w-80" />
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Skeleton className="h-[440px] rounded-lg" />
        <Skeleton className="h-[480px] rounded-lg" />
      </div>
    </div>
  );
}
