import { AppError, internalHeaders } from "@standup/shared";
import { env } from "../config/env.js";

export type Contact = { id: string; name: string; email: string };

/** notification-service asks auth-service for email addresses over /internal/*. */
export const authClient = {
  async getUsers(ids: string[]): Promise<Contact[]> {
    if (ids.length === 0) return [];
    const url = `${env.AUTH_SERVICE_URL}/internal/users?ids=${encodeURIComponent(ids.join(","))}`;
    const res = await fetch(url, { headers: internalHeaders(env.INTERNAL_API_KEY) });
    if (!res.ok) throw new AppError("BAD_GATEWAY", `auth-service returned ${res.status}`);
    return ((await res.json()) as { users: Contact[] }).users;
  },
};
