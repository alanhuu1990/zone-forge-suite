import { useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

const KNOWN_LABELS: Record<number, string> = {
  0: "kind",
  1: "itemId",
  2: "name",
  3: "category",
  4: "macro",
  5: "description",
};

interface Props {
  rawFields: string[];
  onChange: (idx: number, value: string) => void;
}

export function RawColumnsGrid({ rawFields, onChange }: Props) {
  const [q, setQ] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const indexed = useMemo(
    () => rawFields.map((value, idx) => ({ idx, label: KNOWN_LABELS[idx] ?? `col ${idx}`, value })),
    [rawFields],
  );

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return indexed;
    return indexed.filter(
      (r) =>
        String(r.idx).includes(s) ||
        r.label.toLowerCase().includes(s) ||
        r.value.toLowerCase().includes(s),
    );
  }, [indexed, q]);

  const v = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 36,
    overscan: 10,
  });

  return (
    <div className="flex h-full flex-col">
      <div className="border-b bg-surface p-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Jump to column (index, label, value)…"
            className="h-8 pl-8 font-mono text-xs"
          />
        </div>
      </div>
      <div className="grid grid-cols-[60px_140px_1fr] border-b bg-surface-elevated px-2 py-1.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
        <div>#</div>
        <div>label</div>
        <div>value</div>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-auto">
        <div style={{ height: v.getTotalSize(), position: "relative" }}>
          {v.getVirtualItems().map((vi) => {
            const row = filtered[vi.index];
            const isKnown = KNOWN_LABELS[row.idx] !== undefined;
            return (
              <div
                key={row.idx}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: vi.size,
                  transform: `translateY(${vi.start}px)`,
                }}
                className="grid grid-cols-[60px_140px_1fr] items-center gap-2 border-b border-border/60 px-2"
              >
                <span className="font-mono text-[11px] text-muted-foreground">{row.idx}</span>
                <span
                  className={
                    "truncate font-mono text-[11px] " +
                    (isKnown ? "text-primary" : "text-muted-foreground")
                  }
                >
                  {row.label}
                </span>
                <Input
                  value={row.value}
                  onChange={(e) => onChange(row.idx, e.target.value)}
                  className="h-7 font-mono text-xs"
                />
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No columns match.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
