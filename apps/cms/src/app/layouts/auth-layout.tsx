import { Outlet } from "react-router";
import { BrandMark } from "./components/brand-mark";

/** Sign-in screens: a dark pine panel with the 15-minute dial on the left, the form on the right. */
export function AuthLayout() {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-sidebar p-12 text-sidebar-foreground lg:flex lg:flex-col">
        <BrandMark />
        <div className="relative z-10 mt-auto max-w-md">
          <h1 className="text-5xl font-extrabold leading-[1.02] tracking-[-0.035em] text-white">
            Fifteen minutes. Everyone in sync.
          </h1>
          <p className="mt-5 max-w-sm text-base leading-relaxed text-sidebar-foreground/75">
            Run the daily scrum, hand out today's work and see who is blocked before it slows the
            sprint down.
          </p>
        </div>
        {/* the 15-minute dial: one tick per minute, a sunrise arc for the first five */}
        <svg
          aria-hidden
          className="pointer-events-none absolute -right-32 top-16 h-[460px] w-[460px]"
          viewBox="0 0 200 200"
        >
          <circle cx="100" cy="100" r="96" fill="none" stroke="#1f2a26" strokeWidth="1" strokeDasharray="1 4" />
          <circle cx="100" cy="100" r="70" fill="none" stroke="#1f2a26" strokeWidth="8" />
          {Array.from({ length: 15 }, (_, i) => {
            const a = (i / 15) * 2 * Math.PI - Math.PI / 2;
            const major = i % 5 === 0;
            return (
              <line
                key={i}
                x1={100 + Math.cos(a) * (major ? 80 : 82)}
                y1={100 + Math.sin(a) * (major ? 80 : 82)}
                x2={100 + Math.cos(a) * 88}
                y2={100 + Math.sin(a) * 88}
                stroke={major ? "#84918b" : "#3a4842"}
                strokeWidth={major ? 1.5 : 1}
              />
            );
          })}
          <circle
            cx="100"
            cy="100"
            r="70"
            fill="none"
            stroke="#f4a53a"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${(2 * Math.PI * 70) / 3} ${2 * Math.PI * 70}`}
            transform="rotate(-90 100 100)"
          />
        </svg>
      </aside>
      <main className="flex items-center justify-center bg-background px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <BrandMark dark />
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
