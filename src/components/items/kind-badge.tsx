import { Badge } from "@/components/ui/badge";
import { KIND_LABELS, type ItemKind } from "@/lib/api/types";

const STYLE: Record<ItemKind, string> = {
  1: "border-[oklch(0.7_0.15_60)/40] text-[oklch(0.78_0.15_60)] bg-[oklch(0.7_0.15_60)/15%]",
  4: "border-[oklch(0.7_0.15_220)/40] text-[oklch(0.78_0.15_220)] bg-[oklch(0.7_0.15_220)/15%]",
  6: "border-primary/40 text-primary bg-primary/15",
  7: "border-[oklch(0.7_0.15_290)/40] text-[oklch(0.78_0.15_290)] bg-[oklch(0.7_0.15_290)/15%]",
  8: "border-[oklch(0.7_0.15_180)/40] text-[oklch(0.78_0.15_180)] bg-[oklch(0.7_0.15_180)/15%]",
  9: "border-[oklch(0.7_0.15_330)/40] text-[oklch(0.78_0.15_330)] bg-[oklch(0.7_0.15_330)/15%]",
  10: "border-[oklch(0.7_0.12_100)/40] text-[oklch(0.78_0.12_100)] bg-[oklch(0.7_0.12_100)/15%]",
  11: "border-warning/40 text-warning bg-warning/15",
  12: "border-[oklch(0.7_0.15_330)/40] text-[oklch(0.78_0.15_330)] bg-[oklch(0.7_0.15_330)/15%]",
  13: "border-success/40 text-success bg-success/15",
  14: "border-[oklch(0.7_0.15_30)/40] text-[oklch(0.78_0.15_30)] bg-[oklch(0.7_0.15_30)/15%]",
  15: "border-[oklch(0.7_0.12_100)/40] text-[oklch(0.78_0.12_100)] bg-[oklch(0.7_0.12_100)/15%]",
  16: "border-[oklch(0.7_0.15_250)/40] text-[oklch(0.78_0.15_250)] bg-[oklch(0.7_0.15_250)/15%]",
  17: "border-[oklch(0.7_0.18_270)/40] text-[oklch(0.78_0.18_270)] bg-[oklch(0.7_0.18_270)/15%]",
};

export function KindBadge({ kind, showCode = true }: { kind: ItemKind; showCode?: boolean }) {
  const style = STYLE[kind] ?? "border-border text-muted-foreground";
  return (
    <Badge
      variant="outline"
      className={"font-mono text-[10px] uppercase tracking-wide " + style}
    >
      {showCode ? `${kind} · ` : ""}{KIND_LABELS[kind] ?? `Type ${kind}`}
    </Badge>
  );
}
