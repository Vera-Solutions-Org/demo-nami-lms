import { BookOpen, Compass, HeartHandshake, Leaf, Lightbulb, ShieldCheck, Sparkles, Users } from "lucide-react";
import { cn } from "@/lib/utils";

// Each course gets a colour and icon picked from its id, so covers stay the same between visits.
const THEMES = [
  { bg: "from-indigo-500 via-indigo-600 to-violet-700", icon: Compass },
  { bg: "from-teal-400 via-teal-500 to-emerald-700", icon: ShieldCheck },
  { bg: "from-amber-400 via-orange-500 to-rose-600", icon: Lightbulb },
  { bg: "from-rose-400 via-pink-500 to-fuchsia-700", icon: HeartHandshake },
  { bg: "from-sky-400 via-sky-500 to-indigo-600", icon: BookOpen },
  { bg: "from-lime-400 via-emerald-500 to-teal-700", icon: Leaf },
  { bg: "from-violet-400 via-purple-500 to-indigo-700", icon: Users },
  { bg: "from-fuchsia-400 via-violet-500 to-sky-600", icon: Sparkles },
];

export function courseTheme(id: number) {
  return THEMES[(id - 1 + THEMES.length) % THEMES.length];
}

export function CourseCover({ id, className, size = "md" }: { id: number; className?: string; size?: "sm" | "md" | "lg" }) {
  const theme = courseTheme(id);
  const Icon = theme.icon;
  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-br text-white", theme.bg, className)} aria-hidden>
      <div className="absolute -right-6 -top-10 size-32 rounded-full bg-white/15" />
      <div className="absolute -bottom-12 left-6 size-28 rounded-full bg-white/10" />
      <Icon
        className={cn(
          "relative drop-shadow-sm",
          size === "sm" && "size-5",
          size === "md" && "size-9",
          size === "lg" && "size-12",
        )}
        strokeWidth={1.6}
      />
    </div>
  );
}
