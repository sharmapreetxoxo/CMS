import { AppError } from "@standup/shared";
import { Resend } from "resend";
import type { Mailer } from "./mailer.js";

/** Live: Resend (free tier). Used only when RESEND_API_KEY is set. */
export function createResendMailer(opts: { apiKey: string; from: string }): Mailer {
  const resend = new Resend(opts.apiKey);
  return {
    async send(email) {
      const { data, error } = await resend.emails.send({ from: opts.from, ...email });
      if (error) throw new AppError("BAD_GATEWAY", `Resend: ${error.message}`);
      return { id: data?.id ?? null };
    },
  };
}
