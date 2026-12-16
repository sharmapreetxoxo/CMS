import {
  BarChart3,
  Bell,
  ChevronsUpDown,
  Columns3,
  LogOut,
  Menu,
  Sunrise,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet } from "react-router";
import { UserAvatar } from "@/components/shared/avatars/user-avatar";
import { RoleBadge } from "@/components/shared/badges/status-badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROUTES } from "@/app/router/routes";
import { useSession, useSignOut } from "@/features/auth/hooks/use-session";
import { useCurrentTeam } from "@/features/teams/hooks/use-teams";
import { cn } from "@/lib/utils";
import { BrandMark } from "./components/brand-mark";

const NAV = [
  { to: ROUTES.meeting, label: "Meeting room", icon: Sunrise, end: true },
  { to: ROUTES.board, label: "Task board", icon: Columns3 },
  { to: ROUTES.teams, label: "Teams", icon: Users },
  { to: ROUTES.people, label: "People", icon: UserPlus, adminOnly: true },
  { to: ROUTES.reports, label: "Reports", icon: BarChart3 },
  { to: ROUTES.settings, label: "Email settings", icon: Bell },
];

export function MainLayout() {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      {/* mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-sidebar-active bg-sidebar px-4 lg:hidden">
        <BrandMark />
        <button
          className="rounded-md p-2.5 text-sidebar-foreground transition-colors hover:bg-sidebar-active"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </header>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-sidebar-active bg-sidebar text-sidebar-foreground transition-transform lg:sticky lg:top-0 lg:h-svh lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="px-5 pb-5 pt-6">
          <BrandMark />
        </div>
        <TeamSwitcher />
        <SidebarNav onNavigate={() => setOpen(false)} />
        <UserMenu />
      </aside>
      {open ? (
        <div className="fixed inset-0 z-30 bg-foreground/40 lg:hidden" onClick={() => setOpen(false)} />
      ) : null}

      <main className="min-w-0 px-4 py-6 sm:px-8 lg:px-12 lg:py-10">
        <Outlet />
      </main>
    </div>
  );
}

function TeamSwitcher() {
  const { team, teams, select } = useCurrentTeam();
  return (
    <div className="px-3 pb-3">
      <DropdownMenu>
        <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-lg border border-sidebar-active bg-sidebar-active/50 px-2.5 py-2 text-left transition-colors hover:bg-sidebar-active">
          <span className="flex size-8 items-center justify-center rounded-md bg-sunrise font-display text-[0.9375rem] font-extrabold text-sunrise-foreground">
            {team?.name[0] ?? "–"}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white">
              {team?.name ?? "No team yet"}
            </span>
            <span className="block truncate font-mono text-[0.6875rem] text-sidebar-muted">
              {team ? `${team.memberCount} people · ${team.openTaskCount} open tasks` : "Ask an admin"}
            </span>
          </span>
          <ChevronsUpDown className="size-4 text-sidebar-muted" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[236px]">
          <DropdownMenuLabel>Switch team</DropdownMenuLabel>
          {teams.map((t) => (
            <DropdownMenuItem key={t.id} onSelect={() => select(t.id)}>
              <span className="flex size-6 items-center justify-center rounded-sm bg-accent text-xs font-bold text-accent-foreground">
                {t.name[0]}
              </span>
              <span className="flex-1 truncate">{t.name}</span>
              {t.id === team?.id ? <span className="size-1.5 rounded-full bg-primary" /> : null}
            </DropdownMenuItem>
          ))}
          {teams.length === 0 ? (
            <p className="px-2 py-2 text-sm text-muted-foreground">You're not in a team yet.</p>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function SidebarNav({ onNavigate }: { onNavigate: () => void }) {
  const { isAdmin } = useSession();
  return (
    <nav className="flex-1 space-y-0.5 px-3 py-3">
      {NAV.filter((n) => !n.adminOnly || isAdmin).map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "group relative flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors duration-150",
              isActive
                ? "bg-sidebar-active text-white"
                : "text-sidebar-foreground/75 hover:bg-sidebar-active/60 hover:text-white",
            )
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={cn(
                  "absolute -left-3 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-sm bg-sunrise transition-opacity",
                  isActive ? "opacity-100" : "opacity-0",
                )}
              />
              <item.icon className="size-[18px]" strokeWidth={1.75} />
              {item.label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function UserMenu() {
  const { user } = useSession();
  const { team } = useCurrentTeam();
  const signOut = useSignOut();
  if (!user) return null;
  return (
    <div className="border-t border-sidebar-active p-3">
      <DropdownMenu>
        <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-sidebar-active/60">
          <UserAvatar name={user.name} id={user.id} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white">{user.name}</span>
            <span className="block truncate text-xs text-sidebar-muted">{user.email}</span>
          </span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" className="w-[236px]">
          <div className="space-y-1.5 px-2 py-2">
            <p className="text-xs text-muted-foreground">
              {user.role === "admin" ? "Platform admin" : "Signed in"}
            </p>
            {team?.myRole ? (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                In {team.name}: <RoleBadge role={team.myRole} />
              </p>
            ) : null}
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => void signOut()}>
            <LogOut /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
