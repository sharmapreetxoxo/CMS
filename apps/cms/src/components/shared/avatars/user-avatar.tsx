import { cn, initials } from "@/lib/utils";

// Six calm tints; a person always gets the same one (hash of their id).
const TINTS = [
  "bg-[#e3eee9] text-[#133d33]",
  "bg-[#e4e9f7] text-[#2a3f86]",
  "bg-[#f7e6d4] text-[#6e3a10]",
  "bg-[#efe3ec] text-[#622a5c]",
  "bg-[#e7edda] text-[#3a5418]",
  "bg-[#f6e2df] text-[#86271f]",
];

function tintFor(seed: string) {
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return TINTS[Math.abs(hash) % TINTS.length];
}

type Props = {
  name: string;
  id?: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
};

const SIZES = {
  xs: "size-6 text-[10px]",
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-14 text-lg",
};

export function UserAvatar({ name, id, size = "sm", className }: Props) {
  return (
    <span
      title={name}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold",
        SIZES[size],
        tintFor(id ?? name),
        className,
      )}
    >
      {initials(name) || "?"}
    </span>
  );
}
