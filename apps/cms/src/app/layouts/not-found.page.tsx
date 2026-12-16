import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/app/router/routes";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-3 px-6 text-center">
      <span className="eyebrow text-muted-foreground">404</span>
      <h1 className="text-4xl font-extrabold leading-tight">This page doesn't exist</h1>
      <p className="text-muted-foreground">Check the address, or head back to today's meeting.</p>
      <Button asChild className="mt-3">
        <Link to={ROUTES.meeting}>Go to meeting room</Link>
      </Button>
    </div>
  );
}
