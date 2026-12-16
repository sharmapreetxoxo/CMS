import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { FormField } from "@/components/shared/inputs/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Task, TaskInput } from "@/data/models/task/task.model";
import type { Member } from "@/data/models/team/team.model";
import { PRIORITY_META } from "@/lib/constants/task";
import { taskFormSchema, UNASSIGNED, type TaskFormValues } from "../schemas/task.schema";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: Member[];
  /** edit mode when a task is given */
  task?: Task | null;
  defaultAssigneeId?: string;
  pending?: boolean;
  onSubmit: (input: TaskInput) => void;
  onDelete?: () => void;
};

function toValues(task?: Task | null, assigneeId?: string): TaskFormValues {
  return {
    title: task?.title ?? "",
    description: task?.description ?? "",
    priority: task?.priority ?? "medium",
    assigneeId: task?.assigneeId ?? assigneeId ?? UNASSIGNED,
    dueDate: task?.dueDate ?? "",
  };
}

/** Create or edit a task. Opens from the right like a sheet. */
export function TaskDialog(props: Props) {
  const { open, task, defaultAssigneeId } = props;
  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: toValues(task, defaultAssigneeId),
  });
  const { errors } = form.formState;

  useEffect(() => {
    if (open) form.reset(toValues(task, defaultAssigneeId));
  }, [open, task, defaultAssigneeId, form]);

  const assignable = props.members.filter((m) => m.role !== "viewer");

  return (
    <Dialog open={open} onOpenChange={props.onOpenChange}>
      <DialogContent side="right" className="p-0">
        <form
          className="flex h-full flex-col"
          noValidate
          onSubmit={form.handleSubmit((v) =>
            props.onSubmit({
              title: v.title,
              description: v.description,
              priority: v.priority,
              assigneeId: v.assigneeId === UNASSIGNED ? null : v.assigneeId,
              dueDate: v.dueDate || null,
            }),
          )}
        >
          <DialogHeader className="border-b px-6 py-5">
            <DialogTitle>{task ? "Edit task" : "New task"}</DialogTitle>
            <DialogDescription>
              {task
                ? "Changing the assignee emails the new person."
                : "The assignee gets an email and sees it in the app."}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            <FormField label="Title" htmlFor="title" error={errors.title?.message}>
              <Input
                id="title"
                autoFocus
                placeholder="e.g. Fix login redirect on Android"
                aria-invalid={Boolean(errors.title)}
                {...form.register("title")}
              />
            </FormField>
            <FormField label="Details" htmlFor="description">
              <Textarea
                id="description"
                rows={5}
                placeholder="What does done look like?"
                {...form.register("description")}
              />
            </FormField>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Assignee" htmlFor="assignee">
                <Controller
                  control={form.control}
                  name="assigneeId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="assignee">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                        {assignable.map((m) => (
                          <SelectItem key={m.userId} value={m.userId}>
                            {m.displayName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
              <FormField label="Due date" htmlFor="dueDate">
                <Input id="dueDate" type="date" {...form.register("dueDate")} />
              </FormField>
            </div>
            <FormField label="Priority" htmlFor="priority">
              <Controller
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <div className="grid grid-cols-3 gap-2" role="radiogroup" id="priority">
                    {(["low", "medium", "high"] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        role="radio"
                        aria-checked={field.value === p}
                        onClick={() => field.onChange(p)}
                        className={
                          field.value === p
                            ? "rounded-md border border-primary bg-accent px-3 py-2 text-sm font-semibold text-accent-foreground ring-1 ring-primary"
                            : "rounded-md border border-input bg-card px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                        }
                      >
                        {PRIORITY_META[p].label}
                      </button>
                    ))}
                  </div>
                )}
              />
            </FormField>
          </div>

          <div className="flex items-center gap-2 border-t px-6 py-4">
            {task && props.onDelete ? (
              <Button type="button" variant="ghost" className="text-destructive" onClick={props.onDelete}>
                <Trash2 /> Delete
              </Button>
            ) : null}
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={props.pending}>
                {props.pending ? <Loader2 className="animate-spin" /> : null}
                {task ? "Save task" : "Create task"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
