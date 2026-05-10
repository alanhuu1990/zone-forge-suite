import { useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { getFieldDef, getFieldLabel } from "@/lib/item-schema";
import type { ItemKind } from "@/lib/api/types";

type Row =
  | { kind: "field"; idx: number; label: string; section: string; value: string; hasSchema: boolean }
  | { kind: "section"; title: string };

interface Props {
  rawFields: string[];
  itemKind: ItemKind;
  onChange: (idx: number, value: string) => void;
}

export function RawColumnsGrid({ rawFields, itemKind, onChange }: Props) {
  const [q, setQ] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  /** Build a flat list of section-header + field rows. */
  const rows = useMemo(() => {
    const out: Row[] = [];
    let lastSection = "";
    for (let idx = 0; idx < rawFields.length; idx++) {
      const def = getFieldDef(itemKind, idx);
      const label = getFieldLabel(itemKind, idx);
      const section = def?.section ?? "Unknown";
      if (section !== lastSection) {
        out.push({ kind: "section", title: section });
        lastSection = section;
      }
      out.push({
        kind: "field",
        idx,
        label,
        section,
        value: rawFields[idx],
        hasSchema: !!def && def.label !== "<Undefined>",
      });
    }
    return out;
  }, [rawFields, itemKind]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    // When filtering, drop section headers and only keep matching fields
    return rows.filter((r) => {
      if (r.kind === "section") return false;
      return (
        String(r.idx).includes(s) ||
        r.label.toLowerCase().includes(s) ||
        r.section.toLowerCase().includes(s) ||
        r.value.toLowerCase().includes(s)
      );
    });
  }, [rows, q]);

  const v = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: (i) => (filtered[i].kind === "section" ? 28 : 36),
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
            placeholder="Jump to column (index, label, section, value)…"
            className="h-8 pl-8 font-mono text-xs"
          />
        </div>
      </div>
      <div className="grid grid-cols-[60px_180px_1fr] border-b bg-surface-elevated px-2 py-1.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
        <div>#</div>
        <div>field</div>
        <div>value</div>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-auto">
        <div style={{ height: v.getTotalSize(), position: "relative" }}>
          {v.getVirtualItems().map((vi) => {
            const row = filtered[vi.index];

            if (row.kind === "section") {
              return (
                <div
                  key={`sec-${row.title}-${vi.index}`}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: vi.size,
                    transform: `translateY(${vi.start}px)`,
                  }}
                  className="flex items-center bg-surface-elevated/80 px-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-primary/80"
                >
                  {row.title}
                </div>
              );
            }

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
                className="grid grid-cols-[60px_180px_1fr] items-center gap-2 border-b border-border/60 px-2"
              >
                <span className="font-mono text-[11px] text-muted-foreground">{row.idx}</span>
                <span
                  title={`${row.section} · ${row.label}`}
                  className={
                    "truncate font-mono text-[11px] " +
                    (row.hasSchema ? "text-primary" : "text-muted-foreground")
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
