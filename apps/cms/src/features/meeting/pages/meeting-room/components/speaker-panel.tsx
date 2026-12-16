import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { UserAvatar } from "@/components/shared/avatars/user-avatar";
import { PriorityBars, RoleBadge } from "@/components/shared/badges/status-badge";
import { Button } from "@/components/ui/button";
import type { StandupUpdate } from "@/data/models/meeting/meeting.model";
import type { Task, TaskStatus } from "@/data/models/task/task.model";
import type { Member } from "@/data/models/team/team.model";
import { StatusMenu } from "@/features/tasks";
import { formatDay, formatTime, isOverdue } from "@/lib/formatters/date";
import { cn } from "@/lib/utils";
import { SpeakerPicker } from "./speaker-picker";

type Props = {
  speaker: Member;
  speakers: Member[];
  postedIds: Set<string>;
  position: { index: number; total: number };
  update: StandupUpdate | null;
  tasks: Task[];
  canAssign: boolean;
  canMoveTask: (task: Task) => boolean;
  onPrev: () => void;
  onNext: () => void;
  onPick: (index: number) => void;
  onAssign: () => void;
  onStatus: (task: Task, status: TaskStatus) => void;
};

/** Everything about the person whose turn it is: their update and their open tasks. */
export function SpeakerPanel(props: Props) {
  const { speaker, update, tasks } = props;
  return (
    <section className="flex min-h-[480px] flex-col rounded-lg border bg-card shadow-card">
      <header className="flex flex-wrap items-center gap-4 border-b px-6 py-5">
        <UserAvatar name={speaker.displayName} id={speaker.userId} size="lg" />
        <div className="min-w-40 flex-1">
          <SpeakerPicker
            speakers={props.speakers}
            currentIndex={props.position.index}
            postedIds={props.postedIds}
            onSelect={props.onPick}
          />
          <div className="mt-1 flex items-center gap-2 whitespace-nowrap text-sm text-muted-foreground">
            <RoleBadge role={speaker.role} />
            <span className="font-mono text-xs">
              Turn {props.position.index + 1} of {props.position.total}
            </span>
          </div>
        </div>
        <div className="ml-auto flex gap-1">
          <Button variant="outline" size="icon" onClick={props.onPrev} aria-label="Previous speaker">
            <ChevronLeft />
          </Button>
          <Button onClick={props.onNext}>
            Next speaker <ChevronRight />
          </Button>
        </div>
      </header>

      <AnimatePresence mode="wait">
        <motion.div
          key={speaker.userId}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.18 }}
          className="grid flex-1 gap-0 lg:grid-cols-2"
        >
          <div className="space-y-5 px-6 py-5 lg:border-r">
            <div className="flex items-baseline justify-between">
              <h3 className="eyebrow text-muted-foreground">Stand-up update</h3>
              {update ? (
                <span className="font-mono text-xs text-muted-foreground">Posted {formatTime(update.updatedAt)}</span>
              ) : null}
            </div>
            {update ? (
              <dl className="space-y-4">
                <UpdateLine label="Yesterday" text={update.yesterday} />
                <UpdateLine label="Today" text={update.today} />
                {update.blockers.trim() ? (
                  <div className="rounded-md border border-status-blocked/25 bg-status-blocked/6 px-4 py-3">
                    <dt className="eyebrow text-status-blocked-ink">Blocked by</dt>
                    <dd className="mt-1 text-sm">{update.blockers}</dd>
                  </div>
                ) : (
                  <UpdateLine label="Blockers" text="None" muted />
                )}
              </dl>
            ) : (
              <p className="rounded-md border border-dashed border-input px-4 py-6 text-center text-sm text-muted-foreground">
                No update posted yet. {speaker.displayName.split(" ")[0]} can share it out loud, or post
                from the app.
              </p>
            )}
          </div>

          <div className="space-y-3 px-6 py-5">
            <div className="flex items-center justify-between">
              <h3 className="eyebrow text-muted-foreground">
                Open tasks <span className="text-foreground">{tasks.length}</span>
              </h3>
              {props.canAssign ? (
                <Button variant="ghost" size="sm" onClick={props.onAssign}>
                  <Plus /> Assign task
                </Button>
              ) : null}
            </div>
            {tasks.length === 0 ? (
              <p className="rounded-md border border-dashed border-input px-4 py-6 text-center text-sm text-muted-foreground">
                Nothing open. Assign something for today.
              </p>
            ) : (
              <ul className="space-y-2">
                {tasks.map((task) => (
                  <li key={task.id} className="rounded-md border bg-card px-3 py-2.5 transition-colors hover:border-foreground/20">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium leading-snug">{task.title}</p>
                      <PriorityBars priority={task.priority} />
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <StatusMenu
                        task={task}
                        disabled={!props.canMoveTask(task)}
                        onChange={(s) => props.onStatus(task, s)}
                      />
                      {task.dueDate ? (
                        <span
                          className={cn(
                            "font-mono text-xs text-muted-foreground",
                            isOverdue(task.dueDate, task.status) && "font-semibold text-status-blocked-ink",
                          )}
                        >
                          Due {formatDay(task.dueDate)}
                        </span>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

function UpdateLine({ label, text, muted }: { label: string; text: string; muted?: boolean }) {
  return (
    <div>
      <dt className="eyebrow text-muted-foreground">{label}</dt>
      <dd className={cn("mt-1 text-sm leading-relaxed", muted && "text-muted-foreground")}>
        {text.trim() || "—"}
      </dd>
    </div>
  );
}
