import { AppError, internalHeaders } from "@standup/shared";
import { env } from "../config/env.js";
import type { DigestTask } from "../emails/daily-digest-email.js";

/** notification-service asks scrum-service for open tasks over /internal/*. */
export const scrumClient = {
  async getDigest(): Promise<{ userId: string; tasks: DigestTask[] }[]> {
    const res = await fetch(`${env.SCRUM_SERVICE_URL}/internal/digest`, {
      headers: internalHeaders(env.INTERNAL_API_KEY),
    });
    if (!res.ok) throw new AppError("BAD_GATEWAY", `scrum-service returned ${res.status}`);
    return ((await res.json()) as { digest: { userId: string; tasks: DigestTask[] }[] }).digest;
  },
};
