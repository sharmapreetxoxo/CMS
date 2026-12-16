import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MailWarning } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router";
import { ROUTES } from "@/app/router/routes";
import { EmptyState } from "@/components/shared/feedback/states";
import { FormField } from "@/components/shared/inputs/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/exceptions/app-error";
import { GoogleButton } from "../../components/google-button";
import { useAuthConfig, useInvite, useSignIn } from "../../hooks/use-sign-in";
import { acceptInviteSchema, type AcceptInviteValues } from "../../schemas/auth.schema";

export default function AcceptInvitePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token");
  const { lookup, accept } = useInvite(token);
  const { withGoogle } = useSignIn();
  const { data: config } = useAuthConfig();
  const form = useForm<AcceptInviteValues>({
    resolver: zodResolver(acceptInviteSchema),
    defaultValues: { name: "", password: "", confirm: "" },
  });
  const { errors } = form.formState;

  if (!token || lookup.isError) {
    return (
      <EmptyState
        icon={MailWarning}
        title="This invite link doesn't work"
        description="It may have expired or already been used. Ask your admin to send a new invite."
        action={
          <Button asChild variant="outline">
            <Link to={ROUTES.login}>Go to sign in</Link>
          </Button>
        }
      />
    );
  }

  if (lookup.isLoading || !lookup.data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-[2rem] font-extrabold leading-tight">Join your team</h2>
      <p className="mt-2 text-[0.9375rem] text-muted-foreground">
        {lookup.data.invitedByName} invited{" "}
        <span className="font-semibold text-foreground">{lookup.data.email}</span>. Create your
        account to see today's tasks.
      </p>

      {config?.google ? (
        <div className="mt-8 space-y-6">
          <GoogleButton
            label="Join with Google"
            onClick={() => withGoogle.mutate()}
            disabled={withGoogle.isPending}
          />
          <div className="eyebrow flex items-center gap-3 text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or set a password
            <span className="h-px flex-1 bg-border" />
          </div>
        </div>
      ) : null}

      <form
        className="mt-6 space-y-4"
        noValidate
        onSubmit={form.handleSubmit((v) =>
          accept.mutate(v, { onSuccess: () => navigate(ROUTES.meeting, { replace: true }) }),
        )}
      >
        <FormField label="Your name" htmlFor="name" error={errors.name?.message}>
          <Input id="name" autoComplete="name" aria-invalid={Boolean(errors.name)} {...form.register("name")} />
        </FormField>
        <FormField
          label="Password"
          htmlFor="password"
          error={errors.password?.message}
          hint="At least 8 characters"
        >
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            {...form.register("password")}
          />
        </FormField>
        <FormField label="Confirm password" htmlFor="confirm" error={errors.confirm?.message}>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirm)}
            {...form.register("confirm")}
          />
        </FormField>
        {accept.error ? (
          <p className="rounded-md bg-destructive/8 px-3 py-2 text-sm text-destructive" role="alert">
            {errorMessage(accept.error)}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="w-full" disabled={accept.isPending}>
          {accept.isPending ? <Loader2 className="animate-spin" /> : null}
          Create account
        </Button>
      </form>
    </div>
  );
}
