import { ChevronDown } from "lucide-react";
import { StatusBadge } from "@/components/shared/badges/status-badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Task, TaskStatus } from "@/data/models/task/task.model";
import { STATUS_META } from "@/lib/constants/task";
import { cn } from "@/lib/utils";

/** Status chip that opens the list of moves the server allows from here. */
export function StatusMenu(props: {
  task: Task;
  disabled?: boolean;
  onChange: (status: TaskStatus) => void;
}) {
  if (props.disabled || props.task.allowedStatuses.length === 0) {
    return <StatusBadge status={props.task.status} />;
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="group inline-flex items-center gap-0.5 rounded-sm focus-visible:outline-2">
        <StatusBadge status={props.task.status} className="group-hover:brightness-95" />
        <ChevronDown className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>Move to</DropdownMenuLabel>
        {props.task.allowedStatuses.map((s) => (
          <DropdownMenuItem key={s} onSelect={() => props.onChange(s)}>
            <span className={cn("size-2 rounded-full", STATUS_META[s].dot)} />
            {STATUS_META[s].label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
