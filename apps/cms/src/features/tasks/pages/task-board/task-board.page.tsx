import { Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/shared/feedback/page-header";
import { ErrorState } from "@/components/shared/feedback/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { NoTeamState } from "@/features/teams";
import { BlockedReasonDialog } from "../../components/blocked-reason-dialog";
import { TaskDialog } from "../../components/task-dialog";
import { useTaskBoard } from "../../hooks/use-task-board";
import { BoardColumn } from "./components/board-column";
import { TaskCard } from "./components/task-card";

export default function TaskBoardPage() {
  const board = useTaskBoard();
  const { filters, dialog, actions } = board;

  if (!board.isLoading && !board.team && !board.error) return <NoTeamState />;

  return (
    <div>
      <PageHeader
        title="Task board"
        description={
          board.team
            ? board.canManage
              ? `${board.team.name}: drag cards between columns, click one to edit.`
              : `${board.team.name}: drag your own cards to update their status.`
            : undefined
        }
        actions={
          board.canManage ? (
            <Button onClick={dialog.openCreate}>
              <Plus /> New task
            </Button>
          ) : null
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.search}
            onChange={(e) => filters.setSearch(e.target.value)}
            placeholder="Search tasks"
            className="pl-9"
            aria-label="Search tasks"
          />
        </div>
        <Select value={filters.assignee} onValueChange={filters.setAssignee}>
          <SelectTrigger className="w-48" aria-label="Filter by assignee">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Everyone</SelectItem>
            <SelectItem value="mine">My tasks</SelectItem>
            <SelectItem value="unassigned">Unassigned</SelectItem>
            {board.members
              .filter((m) => m.role !== "viewer")
              .map((m) => (
                <SelectItem key={m.userId} value={m.userId}>
                  {m.displayName}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <span className="font-mono text-xs text-muted-foreground">{board.total} tasks</span>
      </div>

      {board.error ? (
        <ErrorState error={board.error} onRetry={() => void board.refetch()} />
      ) : board.isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[420px] rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {board.columns.map((col) => (
            <BoardColumn
              key={col.status}
              status={col.status}
              count={col.tasks.length}
              dropAllowed={board.drag.allowedInto(col.status)}
              onDropTask={(id) => board.drag.drop(id, col.status)}
            >
              {col.tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  draggable={board.canMove(task)}
                  dragging={board.drag.dragging?.id === task.id}
                  onOpen={() => dialog.openEdit(task)}
                  onDragStart={() => board.drag.start(task)}
                  onDragEnd={board.drag.end}
                />
              ))}
              {col.tasks.length === 0 ? (
                <p className="rounded-md border border-dashed border-foreground/15 px-3 py-6 text-center text-xs text-muted-foreground">
                  Nothing here
                </p>
              ) : null}
            </BoardColumn>
          ))}
        </div>
      )}

      <TaskDialog
        open={dialog.creating || dialog.editing !== null}
        onOpenChange={(o) => !o && dialog.close()}
        task={dialog.editing}
        members={board.members}
        pending={actions.create.isPending || actions.update.isPending}
        onSubmit={(input) => {
          if (dialog.editing) {
            actions.update.mutate({ taskId: dialog.editing.id, input }, { onSuccess: dialog.close });
          } else {
            actions.create.mutate(input, { onSuccess: dialog.close });
          }
        }}
        onDelete={() => {
          if (dialog.editing && window.confirm(`Delete "${dialog.editing.title}"?`)) {
            actions.remove.mutate(dialog.editing.id, { onSuccess: dialog.close });
          }
        }}
      />
      <BlockedReasonDialog {...board.blockDialog} />
    </div>
  );
}
