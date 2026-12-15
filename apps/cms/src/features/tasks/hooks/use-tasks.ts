import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Task, TaskInput, TaskStatus } from "@/data/models/task/task.model";
import { taskRepository } from "@/data/repositories/task/task.repository";
import { errorMessage } from "@/lib/exceptions/app-error";
import { STATUS_META } from "@/lib/constants/task";

export const taskKeys = {
  board: (teamId: string) => ["tasks", teamId] as const,
};

export function useTeamTasks(teamId: string | undefined) {
  return useQuery({
    queryKey: taskKeys.board(teamId ?? "none"),
    queryFn: () => taskRepository.listByTeam(teamId!),
    enabled: Boolean(teamId),
    // pick up moves made from the mobile app without a reload
    refetchInterval: 5000,
  });
}

/** Create / edit / move / delete. Every change refreshes the board, meeting room and reports. */
export function useTaskActions(teamId: string | undefined) {
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["tasks"] });
    void qc.invalidateQueries({ queryKey: ["meeting"] });
    void qc.invalidateQueries({ queryKey: ["reports"] });
    void qc.invalidateQueries({ queryKey: ["teams"] });
  };

  const create = useMutation({
    mutationFn: (input: TaskInput) => taskRepository.create(teamId!, input),
    onSuccess: (task) => {
      toast.success(
        task.assigneeName ? `Task created and ${task.assigneeName} was emailed` : "Task created",
      );
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const update = useMutation({
    mutationFn: (v: { taskId: string; input: Partial<TaskInput> }) =>
      taskRepository.update(v.taskId, v.input),
    onSuccess: () => {
      toast.success("Task saved");
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  /** Moves the card right away (optimistic), rolls back if the server says no. */
  const changeStatus = useMutation({
    mutationFn: (v: { task: Task; status: TaskStatus; blockedReason?: string }) =>
      taskRepository.changeStatus(v.task.id, v.status, v.blockedReason),
    onMutate: async ({ task, status }) => {
      const key = taskKeys.board(task.teamId);
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<Task[]>(key);
      qc.setQueryData<Task[]>(key, (old) =>
        old?.map((t) => (t.id === task.id ? { ...t, status } : t)),
      );
      return { previous, key };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(ctx.key, ctx.previous);
      toast.error(errorMessage(e));
    },
    onSuccess: (task) => toast.success(`Moved to ${STATUS_META[task.status].label.toLowerCase()}`),
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: (taskId: string) => taskRepository.remove(taskId),
    onSuccess: () => {
      toast.success("Task deleted");
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return { create, update, changeStatus, remove };
}
