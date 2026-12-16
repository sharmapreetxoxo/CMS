import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/shared/inputs/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/exceptions/app-error";
import { GoogleButton } from "../../components/google-button";
import { useAuthConfig, useSignIn } from "../../hooks/use-sign-in";
import { signInSchema, type SignInValues } from "../../schemas/auth.schema";

export default function LoginPage() {
  const { withEmail, withGoogle } = useSignIn();
  const { data: config } = useAuthConfig();
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors } = form.formState;

  return (
    <div>
      <h2 className="text-[2rem] font-extrabold leading-tight">Sign in</h2>
      <p className="mt-2 text-[0.9375rem] text-muted-foreground">
        StandUp is invite-only. Use the email address your invite was sent to.
      </p>

      {config?.google ? (
        <div className="mt-8 space-y-6">
          <GoogleButton onClick={() => withGoogle.mutate()} disabled={withGoogle.isPending} />
          <div className="eyebrow flex items-center gap-3 text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or with email
            <span className="h-px flex-1 bg-border" />
          </div>
        </div>
      ) : null}

      <form
        className="mt-6 space-y-4"
        onSubmit={form.handleSubmit((values) => withEmail.mutate(values))}
        noValidate
      >
        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            aria-invalid={Boolean(errors.email)}
            {...form.register("email")}
          />
        </FormField>
        <FormField label="Password" htmlFor="password" error={errors.password?.message}>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            {...form.register("password")}
          />
        </FormField>

        {withEmail.error ? (
          <p className="rounded-md bg-destructive/8 px-3 py-2 text-sm text-destructive" role="alert">
            {errorMessage(withEmail.error)}
          </p>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={withEmail.isPending}>
          {withEmail.isPending ? <Loader2 className="animate-spin" /> : null}
          Sign in
        </Button>
      </form>

      <p className="mt-8 rounded-lg border border-dashed border-input px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        Local demo: <span className="font-mono font-medium text-foreground">admin@standup.dev</span> or{" "}
        <span className="font-mono font-medium text-foreground">sm@standup.dev</span>, password{" "}
        <span className="font-mono font-medium text-foreground">Password123!</span>
      </p>
    </div>
  );
}
