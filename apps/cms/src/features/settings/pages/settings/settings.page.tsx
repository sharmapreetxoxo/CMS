import { ExternalLink, Send } from "lucide-react";
import { PageHeader } from "@/components/shared/feedback/page-header";
import { ErrorState } from "@/components/shared/feedback/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { isLocalApi } from "@/config/env";
import { useSession } from "@/features/auth";
import { useEmailLog } from "@/features/reports";
import { timeAgo } from "@/lib/formatters/date";
import { cn } from "@/lib/utils";
import { usePreferences } from "../../hooks/use-preferences";

const TEMPLATE_LABEL = { invite: "Invite", task_assigned: "New task", daily_digest: "Daily digest" } as const;

export default function SettingsPage() {
  const { isAdmin } = useSession();
  const { prefs, save } = usePreferences();
  const { emails, runDigest } = useEmailLog(isAdmin);

  return (
    <div className="max-w-3xl">
      <PageHeader title="Email settings" description="Choose which emails StandUp sends you." />

      {prefs.error ? (
        <ErrorState error={prefs.error} onRetry={() => void prefs.refetch()} />
      ) : prefs.isLoading || !prefs.data ? (
        <Skeleton className="h-40 rounded-lg" />
      ) : (
        <div className="divide-y rounded-lg border bg-card shadow-card">
          <PrefRow
            id="pref-task"
            title="New task emails"
            description="When someone assigns a task to you."
            checked={prefs.data.taskEmails}
            onChange={(v) => save.mutate({ ...prefs.data!, taskEmails: v })}
          />
          <PrefRow
            id="pref-digest"
            title="Daily digest"
            description="Your open tasks every weekday morning at 9:00."
            checked={prefs.data.dailyDigest}
            onChange={(v) => save.mutate({ ...prefs.data!, dailyDigest: v })}
          />
        </div>
      )}

      {isAdmin ? (
        <section className="mt-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold leading-tight">Sent emails</h2>
              <p className="text-sm text-muted-foreground">
                Each email is sent once, even if a job is retried.{" "}
                {isLocalApi ? (
                  <>
                    Locally they land in{" "}
                    <a className="inline-flex items-center gap-1 font-medium text-primary hover:underline" href="http://localhost:8025" target="_blank" rel="noreferrer">
                      Mailpit <ExternalLink className="size-3" />
                    </a>
                    .
                  </>
                ) : (
                  "On this server the Mailpit inbox is private and only reachable by the admin over SSH."
                )}
              </p>
            </div>
            <Button variant="outline" onClick={() => runDigest.mutate()} disabled={runDigest.isPending}>
              <Send /> Send today's digest now
            </Button>
          </div>
          {emails.isLoading ? (
            <Skeleton className="h-48 rounded-lg" />
          ) : !emails.data?.length ? (
            <p className="rounded-lg border border-dashed border-input px-4 py-8 text-center text-sm text-muted-foreground">
              No emails yet. Assign a task or send an invite.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border bg-card shadow-card">
              <table className="w-full text-sm">
                <thead className="eyebrow border-b bg-background/60 text-left text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Email</th>
                    <th className="px-4 py-2.5 font-medium">To</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 text-right font-medium">When</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {emails.data.map((e) => (
                    <tr key={e.id}>
                      <td className="px-4 py-2.5">
                        <span className="font-medium">{TEMPLATE_LABEL[e.template]}</span>
                        <span className="block max-w-xs truncate text-xs text-muted-foreground">{e.subject}</span>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">{e.toEmail}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={cn(
                            "whitespace-nowrap rounded-sm px-2 py-0.5 text-xs font-semibold",
                            e.status === "sent" && "bg-status-done/12 text-status-done-ink",
                            e.status === "failed" && "bg-status-blocked/10 text-status-blocked-ink",
                            e.status === "sending" && "bg-foreground/6 text-muted-foreground",
                          )}
                          title={e.error ?? undefined}
                        >
                          {e.status}
                          {e.attempts > 1 ? ` · ${e.attempts} tries` : ""}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono text-xs text-muted-foreground">{timeAgo(e.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}

function PrefRow(props: {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-6 px-5 py-4">
      <label htmlFor={props.id} className="cursor-pointer">
        <span className="block font-medium">{props.title}</span>
        <span className="block text-sm text-muted-foreground">{props.description}</span>
      </label>
      <Switch id={props.id} checked={props.checked} onCheckedChange={props.onChange} />
    </div>
  );
}
