import { AppError, logger, withTransaction } from "@standup/shared";
import { authClient, type Contact } from "../clients/auth.client.js";
import { pool } from "../config/db.js";
import { env } from "../config/env.js";
import { todayIn } from "../domain/dates.js";
import type { TeamRole } from "../domain/permissions.js";
import { standupRepository } from "../repositories/standup.repository.js";
import { taskRepository } from "../repositories/task.repository.js";
import { teamRepository } from "../repositories/team.repository.js";

/** Demo data. Needs auth-service running (to look up the seeded users). Safe to re-run. */

async function waitForUser(email: string): Promise<Contact> {
  for (let attempt = 1; attempt <= 30; attempt++) {
    try {
      const user = await authClient.getUserByEmail(email);
      if (user) return user;
    } catch {
      // auth-service not up yet
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new AppError("NOT_FOUND", `Seed user ${email} not found. Run the auth-service seed first.`);
}

function daysFromToday(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return todayIn(env.APP_TIMEZONE, d);
}

async function main() {
  if (await teamRepository.existsByName("Phoenix")) {
    logger.info("scrum seed already applied");
    return;
  }

  const admin = await waitForUser("admin@standup.dev");
  const sm = await waitForUser("sm@standup.dev");
  const dev1 = await waitForUser("dev1@standup.dev");
  const dev2 = await waitForUser("dev2@standup.dev");
  const viewer = await waitForUser("viewer@standup.dev");

  await withTransaction(pool, async (db) => {
    const phoenix = await teamRepository.create(
      { name: "Phoenix", description: "Mobile app squad", createdBy: admin.id },
      db,
    );
    const atlas = await teamRepository.create(
      { name: "Atlas", description: "Platform & infra", createdBy: admin.id },
      db,
    );

    const members: [Contact, TeamRole][] = [
      [admin, "admin"],
      [sm, "scrum_master"],
      [dev1, "member"],
      [dev2, "member"],
      [viewer, "viewer"],
    ];
    for (const [user, role] of members) {
      await teamRepository.upsertMember(
        { teamId: phoenix.id, userId: user.id, displayName: user.name, role },
        db,
      );
    }
    // Atlas has only the admin + dev2, so dev1 cannot see Atlas tasks (404).
    await teamRepository.upsertMember(
      { teamId: atlas.id, userId: admin.id, displayName: admin.name, role: "admin" },
      db,
    );
    await teamRepository.upsertMember(
      { teamId: atlas.id, userId: dev2.id, displayName: dev2.name, role: "scrum_master" },
      db,
    );

    const tasks = [
      { title: "Design onboarding screens", assignee: dev1, priority: "high", status: "in_progress", due: 1 },
      { title: "Hook up Google sign-in on Android", assignee: dev1, priority: "high", status: "todo", due: 2 },
      { title: "Write API docs for task endpoints", assignee: dev2, priority: "medium", status: "todo", due: 3 },
      { title: "Fix crash on empty task list", assignee: dev2, priority: "high", status: "blocked", due: 0 },
      { title: "Set up CI pipeline", assignee: sm, priority: "medium", status: "done", due: -1 },
      { title: "Prepare sprint review demo", assignee: sm, priority: "low", status: "todo", due: 4 },
      { title: "Dark mode polish", assignee: null, priority: "low", status: "todo", due: null },
    ] as const;

    for (const t of tasks) {
      const { id } = await taskRepository.create(
        {
          teamId: phoenix.id,
          meetingId: null,
          title: t.title,
          description: "",
          priority: t.priority,
          assigneeId: t.assignee?.id ?? null,
          createdBy: sm.id,
          dueDate: t.due === null ? null : daysFromToday(t.due),
        },
        db,
      );
      if (t.status === "in_progress" || t.status === "done") {
        await taskRepository.setStatus(id, "in_progress", null, db);
      }
      if (t.status === "done") await taskRepository.setStatus(id, "done", null, db);
      if (t.status === "blocked") {
        await taskRepository.setStatus(id, "blocked", "Waiting for the API fix from Atlas", db);
      }
    }

    await taskRepository.create(
      {
        teamId: atlas.id,
        meetingId: null,
        title: "Rotate database credentials",
        description: "Atlas-only task",
        priority: "high",
        assigneeId: dev2.id,
        createdBy: admin.id,
        dueDate: daysFromToday(2),
      },
      db,
    );

    await standupRepository.upsert(
      {
        teamId: phoenix.id,
        meetingId: null,
        userId: dev2.id,
        date: todayIn(env.APP_TIMEZONE),
        yesterday: "Reproduced the empty-list crash",
        today: "Pair with Atlas on the API fix",
        blockers: "Need the fixed endpoint deployed",
      },
      db,
    );
  });

  logger.info("scrum-service seed done");
}

main()
  .catch((err) => {
    logger.error({ err }, "seed failed");
    process.exitCode = 1;
  })
  .finally(() => pool.end());
