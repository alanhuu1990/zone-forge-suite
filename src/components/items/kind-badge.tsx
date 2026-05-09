import { Badge } from "@/components/ui/badge";
import { KIND_LABELS, type ItemKind } from "@/lib/api/types";

const STYLE: Record<ItemKind, string> = {
  4: "border-[oklch(0.7_0.15_220)/40] text-[oklch(0.78_0.15_220)] bg-[oklch(0.7_0.15_220)/15%]",
  6: "border-primary/40 text-primary bg-primary/15",
  7: "border-[oklch(0.7_0.15_290)/40] text-[oklch(0.78_0.15_290)] bg-[oklch(0.7_0.15_290)/15%]",
  13: "border-success/40 text-success bg-success/15",
};

export function KindBadge({ kind, showCode = true }: { kind: ItemKind; showCode?: boolean }) {
  return (
    <Badge
      variant="outline"
      className={"font-mono text-[10px] uppercase tracking-wide " + STYLE[kind]}
    >
      {showCode ? `${kind} · ` : ""}{KIND_LABELS[kind]}
    </Badge>
  );
}
