import {
  AppError,
  QUEUES,
  logger,
  startBoss,
  type DailyDigestJob,
  type InviteEmailJob,
  type PgBoss,
  type TaskAssignedEmailJob,
} from "@standup/shared";
import { env } from "../config/env.js";
import { notificationService } from "../services/notification.service.js";

let boss: PgBoss | null = null;

export function getBoss() {
  if (!boss) throw new AppError("INTERNAL_ERROR", "workers not started");
  return boss;
}

/**
 * Consume the email queues and schedule the daily digest.
 * pg-boss hands each handler a batch (array) of jobs; a thrown error = retry later.
 */
export async function startWorkers() {
  boss = await startBoss(env.DATABASE_URL);

  await boss.work<InviteEmailJob>(QUEUES.inviteEmail, async (jobs) => {
    for (const job of jobs) await notificationService.sendInvite(job.data);
  });

  await boss.work<TaskAssignedEmailJob>(QUEUES.taskAssignedEmail, async (jobs) => {
    for (const job of jobs) await notificationService.sendTaskAssigned(job.data);
  });

  await boss.work<DailyDigestJob>(QUEUES.dailyDigest, async (jobs) => {
    for (const job of jobs) await notificationService.sendDailyDigest(job.data ?? {});
  });

  await boss.schedule(QUEUES.dailyDigest, env.DIGEST_CRON, {}, { tz: env.APP_TIMEZONE });

  logger.info({ cron: env.DIGEST_CRON, tz: env.APP_TIMEZONE }, "email workers started");
}
