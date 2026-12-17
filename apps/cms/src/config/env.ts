import { z } from "zod";

/** Zod-validated Vite env. Every VITE_* value is public. */
const schema = z.object({
  VITE_API_URL: z.string().url().default("http://localhost:4000"),
});

export const env = schema.parse(import.meta.env);

/** True when the CMS talks to a gateway on this machine (docker compose / npm run dev). */
export const isLocalApi = new URL(env.VITE_API_URL).hostname === "localhost";
