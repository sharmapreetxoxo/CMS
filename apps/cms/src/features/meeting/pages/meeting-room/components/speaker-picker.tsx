import { Check, ChevronDown, Search } from "lucide-react";
import { useState } from "react";
import { UserAvatar } from "@/components/shared/avatars/user-avatar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Member } from "@/data/models/team/team.model";
import { cn } from "@/lib/utils";

type Props = {
  speakers: Member[];
  currentIndex: number;
  postedIds: Set<string>;
  onSelect: (index: number) => void;
};

/**
 * The current speaker's name, with a down arrow that opens a searchable list of everyone
 * in the speaking order. Big teams can jump straight to a person instead of pressing
 * "Next speaker" over and over. Enter in the search box picks the first match.
 */
export function SpeakerPicker({ speakers, currentIndex, postedIds, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const current = speakers[currentIndex];

  // Names where a word starts with the search ("mi" -> Mira Shah) come before names
  // that only contain it ("mi" -> Asha Admin), so Enter picks the person you meant.
  const search = query.trim().toLowerCase();
  const startsAWord = (name: string) =>
    name.toLowerCase().split(/\s+/).some((word) => word.startsWith(search));
  const matches = speakers
    .map((member, index) => ({ member, index }))
    .filter(({ member }) => member.displayName.toLowerCase().includes(search))
    .sort((a, b) => Number(startsAWord(b.member.displayName)) - Number(startsAWord(a.member.displayName)));

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) setQuery("");
  }

  function pick(index: number) {
    onSelect(index);
    changeOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <h2 className="min-w-0 text-2xl font-bold leading-tight">
        <PopoverTrigger className="group -ml-1.5 flex max-w-full items-center gap-1 rounded-md px-1.5 py-0.5 text-left transition-colors duration-150 hover:bg-foreground/6 data-[state=open]:bg-foreground/6">
          <span className="truncate">{current?.displayName}</span>
          <ChevronDown
            className="size-5 shrink-0 text-muted-foreground transition-transform duration-150 group-data-[state=open]:rotate-180"
            strokeWidth={2.25}
          />
          <span className="sr-only">, choose who speaks</span>
        </PopoverTrigger>
      </h2>

      <PopoverContent align="start" className="w-80 max-w-[calc(100vw-1.5rem)]">
        <div className="relative border-b p-2">
          <Search className="pointer-events-none absolute left-4.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches[0]) {
                e.preventDefault();
                pick(matches[0].index);
              }
            }}
            placeholder="Search by name"
            aria-label="Search team members"
            className="h-9 pl-8"
          />
        </div>

        <p className="eyebrow flex justify-between px-3 pb-1 pt-2.5 text-muted-foreground">
          <span>Speaking order</span>
          <span>
            {matches.length} of {speakers.length}
          </span>
        </p>

        {matches.length === 0 ? (
          <p className="px-3 pb-6 pt-4 text-center text-sm text-muted-foreground">
            No one matches "{query.trim()}".
          </p>
        ) : (
          <ul className="max-h-72 overflow-y-auto p-1">
            {matches.map(({ member, index }) => {
              const active = index === currentIndex;
              const posted = postedIds.has(member.userId);
              return (
                <li key={member.userId}>
                  <button
                    type="button"
                    onClick={() => pick(index)}
                    aria-current={active}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors duration-150",
                      active ? "bg-accent text-accent-foreground" : "hover:bg-foreground/6",
                    )}
                  >
                    <span className="w-5 shrink-0 text-right font-mono text-[0.6875rem] tabular-nums text-muted-foreground">
                      {index + 1}
                    </span>
                    <UserAvatar name={member.displayName} id={member.userId} size="xs" />
                    <span className="min-w-0 flex-1 truncate font-medium">{member.displayName}</span>
                    {active ? (
                      <span className="eyebrow text-primary">Now</span>
                    ) : posted ? (
                      <span className="inline-flex items-center gap-1 text-xs text-status-done-ink">
                        <Check className="size-3.5" strokeWidth={2.5} />
                        <span className="sr-only">Update posted</span>
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
