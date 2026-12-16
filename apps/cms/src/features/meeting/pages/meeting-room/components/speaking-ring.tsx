import { Check } from "lucide-react";
import { motion } from "motion/react";
import { UserAvatar } from "@/components/shared/avatars/user-avatar";
import type { Member } from "@/data/models/team/team.model";
import { cn } from "@/lib/utils";
import { TIMEBOX_SECONDS } from "../../../hooks/use-meeting-room";

const SIZE = 340;
const RADIUS = 150; // where the avatars sit
const DIAL = 112; // the timebox arc

function mmss(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

type Props = {
  speakers: Member[];
  currentIndex: number;
  postedIds: Set<string>;
  elapsed: number;
  status: "none" | "scheduled" | "live" | "ended";
  onSelect: (index: number) => void;
};

/**
 * The stand-up as a circle: everyone sits around a 15-minute dial.
 * One tick per minute (heavier every five). The arc fills as time passes; the person
 * speaking is lifted and ringed in sunrise.
 */
export function SpeakingRing({ speakers, currentIndex, postedIds, elapsed, status, onSelect }: Props) {
  const progress = Math.min(1, elapsed / TIMEBOX_SECONDS);
  const overtime = elapsed > TIMEBOX_SECONDS;
  const circumference = 2 * Math.PI * DIAL;
  const current = speakers[currentIndex];

  return (
    <div className="relative mx-auto aspect-square w-full" style={{ maxWidth: SIZE }}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0" aria-hidden>
        {/* seat ring */}
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke="var(--input)" strokeDasharray="1 6" />
        {/* dial face + track + one tick per minute */}
        <circle cx={SIZE / 2} cy={SIZE / 2} r={DIAL - 6} fill="var(--background)" />
        <circle cx={SIZE / 2} cy={SIZE / 2} r={DIAL} fill="none" stroke="var(--border)" strokeWidth={12} />
        {Array.from({ length: 15 }, (_, i) => {
          const a = (i / 15) * 2 * Math.PI - Math.PI / 2;
          const major = i % 5 === 0;
          return (
            <line
              key={i}
              x1={SIZE / 2 + Math.cos(a) * (DIAL + 9)}
              y1={SIZE / 2 + Math.sin(a) * (DIAL + 9)}
              x2={SIZE / 2 + Math.cos(a) * (DIAL + (major ? 17 : 13))}
              y2={SIZE / 2 + Math.sin(a) * (DIAL + (major ? 17 : 13))}
              stroke={major ? "var(--foreground)" : "var(--muted-foreground)"}
              strokeOpacity={major ? 1 : 0.5}
              strokeWidth={major ? 2 : 1.25}
              strokeLinecap="round"
            />
          );
        })}
        {/* elapsed arc */}
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={DIAL}
          fill="none"
          stroke={overtime ? "var(--status-blocked)" : "var(--sunrise)"}
          strokeWidth={12}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          style={{ transition: "stroke-dashoffset 1s linear" }}
        />
      </svg>

      {/* centre: the clock */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className={cn(
            "font-mono text-5xl font-medium tabular-nums tracking-[-0.04em]",
            overtime && "text-status-blocked",
          )}
        >
          {mmss(elapsed)}
        </span>
        <span className="eyebrow mt-1.5 text-muted-foreground">
          {status === "live"
            ? overtime
              ? "Over the 15 min timebox"
              : `of ${mmss(TIMEBOX_SECONDS)}`
            : status === "ended"
              ? "Meeting ended"
              : "Not started"}
        </span>
        {current && status === "live" ? (
          <motion.span
            key={current.userId}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 max-w-36 truncate rounded-md bg-sunrise-soft px-2.5 py-1 text-xs font-semibold text-sunrise-foreground"
          >
            {current.displayName.split(" ")[0]} is speaking
          </motion.span>
        ) : null}
      </div>

      {/* seats */}
      {speakers.map((m, i) => {
        const angle = (i / Math.max(speakers.length, 1)) * 2 * Math.PI - Math.PI / 2;
        const x = SIZE / 2 + Math.cos(angle) * RADIUS;
        const y = SIZE / 2 + Math.sin(angle) * RADIUS;
        const active = i === currentIndex;
        const posted = postedIds.has(m.userId);
        return (
          <motion.button
            key={m.userId}
            type="button"
            onClick={() => onSelect(i)}
            aria-label={`${m.displayName}${posted ? ", update posted" : ""}`}
            aria-current={active}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-2"
            style={{ left: `${(x / SIZE) * 100}%`, top: `${(y / SIZE) * 100}%` }}
            animate={{ scale: active ? 1.3 : 1 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
          >
            <span
              className={cn(
                "block rounded-full p-0.5",
                active ? "bg-sunrise" : "bg-background",
                active && status === "live" && "animate-[live-pulse_2s_ease-in-out_infinite]",
              )}
            >
              <UserAvatar name={m.displayName} id={m.userId} size="md" className="ring-2 ring-background" />
            </span>
            {posted ? (
              <span className="absolute -bottom-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-background">
                <Check className="size-2.5" strokeWidth={3} />
              </span>
            ) : null}
          </motion.button>
        );
      })}
    </div>
  );
}
