import { CalendarDays, OctagonAlert } from "lucide-react";
import { motion } from "motion/react";
import { UserAvatar } from "@/components/shared/avatars/user-avatar";
import { PriorityBars } from "@/components/shared/badges/status-badge";
import type { Task } from "@/data/models/task/task.model";
import { formatDay, isOverdue } from "@/lib/formatters/date";
import { cn } from "@/lib/utils";

type Props = {
  task: Task;
  draggable: boolean;
  dragging: boolean;
  onOpen: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
};

/** One card on the board. Drag it to another column, or click to edit. */
export function TaskCard({ task, draggable, dragging, onOpen, onDragStart, onDragEnd }: Props) {
  const overdue = isOverdue(task.dueDate, task.status);
  return (
    <motion.div layout="position" transition={{ type: "spring", stiffness: 500, damping: 40 }}>
      <div
        role="button"
        tabIndex={0}
        draggable={draggable}
        onDragStart={(e) => {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", task.id);
          onDragStart();
        }}
        onDragEnd={onDragEnd}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen();
          }
        }}
        className={cn(
          "group rounded-lg border bg-card p-3.5 text-left shadow-card transition-[border-color,box-shadow,opacity] duration-150",
          draggable ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
          "hover:border-foreground/25 hover:shadow-pop",
          dragging && "opacity-40",
          task.status === "done" && "bg-card/70",
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <p
            className={cn(
              "text-sm font-semibold leading-snug",
              task.status === "done" && "text-muted-foreground line-through decoration-1",
            )}
          >
            {task.title}
          </p>
          <span className="pt-0.5">
            <PriorityBars priority={task.priority} />
          </span>
        </div>

        {task.status === "blocked" && task.blockedReason ? (
          <p className="mt-2.5 flex gap-1.5 rounded-sm bg-status-blocked/8 px-2 py-1.5 text-xs text-status-blocked-ink">
            <OctagonAlert className="mt-px size-3.5 shrink-0" />
            <span className="line-clamp-2">{task.blockedReason}</span>
          </p>
        ) : null}

        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
          {task.dueDate ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 font-mono text-[0.6875rem]",
                overdue && "font-semibold text-status-blocked-ink",
              )}
            >
              <CalendarDays className="size-3.5" />
              {overdue ? "Overdue · " : ""}
              {formatDay(task.dueDate)}
            </span>
          ) : (
            <span />
          )}
          {task.assigneeName ? (
            <UserAvatar name={task.assigneeName} id={task.assigneeId ?? undefined} size="xs" />
          ) : (
            <span className="rounded-sm border border-dashed border-input px-1.5 py-0.5">Unassigned</span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
