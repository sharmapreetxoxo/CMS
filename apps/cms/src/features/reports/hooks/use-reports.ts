import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { isLocalApi } from "@/config/env";
import { notificationRepository } from "@/data/repositories/notification/notification.repository";
import { reportRepository } from "@/data/repositories/report/report.repository";
import { useCurrentTeam } from "@/features/teams";
import { errorMessage } from "@/lib/exceptions/app-error";

export function useActivity(teamId: string | undefined, limit = 30) {
  return useQuery({
    queryKey: ["reports", "activity", teamId ?? "none", limit],
    queryFn: () => reportRepository.activity(teamId!, limit),
    enabled: Boolean(teamId),
  });
}

/** Page controller for reports. */
export function useReports() {
  const { team, isLoading: teamsLoading, error: teamsError } = useCurrentTeam();
  const [days, setDays] = useState<7 | 14 | 30>(14);

  const report = useQuery({
    queryKey: ["reports", team?.id ?? "none", days],
    queryFn: () => reportRepository.teamReport(team!.id, days),
    enabled: Boolean(team),
  });

  return {
    team,
    days,
    setDays,
    report: report.data,
    isLoading: teamsLoading || report.isLoading,
    error: teamsError ?? report.error,
    refetch: report.refetch,
  };
}

/** Admin tools: recent emails + send the digest now. */
export function useEmailLog(enabled: boolean) {
  const emails = useQuery({
    queryKey: ["emails"],
    queryFn: notificationRepository.recentEmails,
    enabled,
    refetchInterval: enabled ? 10_000 : false,
  });
  const runDigest = useMutation({
    mutationFn: notificationRepository.runDigest,
    onSuccess: () => {
      toast.success(isLocalApi ? "Digest queued. Check Mailpit in a few seconds." : "Digest queued.");
      setTimeout(() => void emails.refetch(), 3000);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return { emails, runDigest };
}
