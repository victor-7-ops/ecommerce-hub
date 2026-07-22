import { Badge } from "@/components/ui/Badge";
import { PLATFORM_COLORS } from "@/lib/utils";

export function PlatformBadge({ platform, label }: { platform: string; label: string }) {
  const colors = PLATFORM_COLORS[platform] ?? { bg: "bg-slate-100", text: "text-slate-800", dot: "bg-slate-500" };
  return (
    <Badge className={`${colors.bg} ${colors.text} gap-1.5`}>
      <span className={`h-1.5 w-1.5 rounded-full ${colors.dot}`} />
      {label}
    </Badge>
  );
}
