import { Badge } from "@/components/ui/Badge";
import { STATUS_COLORS, STATUS_LABELS } from "@/lib/utils";

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge className={STATUS_COLORS[status] ?? "bg-slate-100 text-slate-800"}>
      {STATUS_LABELS[status] ?? status}
    </Badge>
  );
}
