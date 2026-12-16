import type { TaskPriority, TaskStatus } from "@/data/models/task/task.model";
import type { TeamRole } from "@/data/models/team/team.model";

export const STATUS_META: Record<TaskStatus, { label: string; dot: string; soft: string; text: string }> = {
  todo: { label: "To do", dot: "bg-status-todo", soft: "bg-status-todo/15", text: "text-status-todo-ink" },
  in_progress: {
    label: "In progress",
    dot: "bg-status-progress",
    soft: "bg-status-progress/10",
    text: "text-status-progress-ink",
  },
  blocked: {
    label: "Blocked",
    dot: "bg-status-blocked",
    soft: "bg-status-blocked/10",
    text: "text-status-blocked-ink",
  },
  done: { label: "Done", dot: "bg-status-done", soft: "bg-status-done/12", text: "text-status-done-ink" },
};

export const STATUS_ORDER: TaskStatus[] = ["todo", "in_progress", "blocked", "done"];

export const PRIORITY_META: Record<TaskPriority, { label: string; bars: number }> = {
  low: { label: "Low", bars: 1 },
  medium: { label: "Medium", bars: 2 },
  high: { label: "High", bars: 3 },
};

export const ROLE_LABEL: Record<TeamRole, string> = {
  admin: "Admin",
  scrum_master: "Scrum master",
  member: "Member",
  viewer: "Viewer",
};

/** Mirrors the server rules so the UI can hide buttons. The SERVER still checks everything. */
export const canManageTasks = (role: TeamRole | null | undefined) =>
  role === "admin" || role === "scrum_master";
export const canManageMembers = (role: TeamRole | null | undefined) => role === "admin";
