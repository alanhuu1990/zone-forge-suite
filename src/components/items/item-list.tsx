import { useEffect, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { KIND_LABELS, type ItemKind, type ItemRow } from "@/lib/api/types";
import { KindBadge } from "./kind-badge";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

const ALL_KINDS: ItemKind[] = [1, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

interface Props {
  items: ItemRow[];
  selectedLine: number | null;
  onSelect: (line: number) => void;
}

export function ItemList({ items, selectedLine, onSelect }: Props) {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [activeKinds, setActiveKinds] = useState<Set<ItemKind>>(new Set(ALL_KINDS));
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 150);
    return () => clearTimeout(t);
  }, [query]);

  // Global '/' to focus search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => set.add(i.category));
    return Array.from(set).sort();
  }, [items]);

  const filtered = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return items.filter((it) => {
      if (!activeKinds.has(it.kind)) return false;
      if (activeCategory && it.category !== activeCategory) return false;
      if (!q) return true;
      return (
        it.name.toLowerCase().includes(q) ||
        String(it.itemId).includes(q) ||
        it.category.toLowerCase().includes(q) ||
        it.description.toLowerCase().includes(q)
      );
    });
  }, [items, debounced, activeKinds, activeCategory]);

  const rowVirtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 44,
    overscan: 8,
  });

  // j/k + arrows
  const onListKey = (e: React.KeyboardEvent) => {
    if (!filtered.length) return;
    const idx = filtered.findIndex((i) => i.lineNumber === selectedLine);
    if (e.key === "j" || e.key === "ArrowDown") {
      e.preventDefault();
      const next = filtered[Math.min(filtered.length - 1, idx + 1)] ?? filtered[0];
      onSelect(next.lineNumber);
    } else if (e.key === "k" || e.key === "ArrowUp") {
      e.preventDefault();
      const prev = filtered[Math.max(0, idx - 1)] ?? filtered[0];
      onSelect(prev.lineNumber);
    }
  };

  const toggleKind = (k: ItemKind) => {
    setActiveKinds((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      if (next.size === 0) return new Set(ALL_KINDS);
      return next;
    });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b bg-surface p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, id, category…   ( / )"
            className="h-8 pl-8 font-mono text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {ALL_KINDS.map((k) => {
            const on = activeKinds.has(k);
            return (
              <button
                key={k}
                onClick={() => toggleKind(k)}
                className={cn(
                  "rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase transition-colors",
                  on
                    ? "border-primary/50 bg-primary/15 text-primary"
                    : "border-border text-muted-foreground hover:bg-surface-elevated",
                )}
              >
                {k} · {KIND_LABELS[k]}
              </button>
            );
          })}
        </div>
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-1">
            <button
              onClick={() => setActiveCategory(null)}
              className={cn(
                "rounded-md border px-2 py-0.5 text-[10px] transition-colors",
                !activeCategory
                  ? "border-foreground/30 bg-surface-elevated"
                  : "border-border text-muted-foreground hover:bg-surface-elevated",
              )}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setActiveCategory(c === activeCategory ? null : c)}
                className={cn(
                  "rounded-md border px-2 py-0.5 text-[10px] transition-colors",
                  activeCategory === c
                    ? "border-foreground/30 bg-surface-elevated"
                    : "border-border text-muted-foreground hover:bg-surface-elevated",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
          <span>{filtered.length} of {items.length}</span>
          <span>j/k · ↑/↓</span>
        </div>
      </div>

      <div
        ref={scrollRef}
        tabIndex={0}
        onKeyDown={onListKey}
        className="flex-1 overflow-auto outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        <div style={{ height: rowVirtualizer.getTotalSize(), position: "relative" }}>
          {rowVirtualizer.getVirtualItems().map((v) => {
            const item = filtered[v.index];
            const selected = item.lineNumber === selectedLine;
            return (
              <button
                key={item.lineNumber}
                onClick={() => onSelect(item.lineNumber)}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: v.size,
                  transform: `translateY(${v.start}px)`,
                }}
                className={cn(
                  "flex w-full items-center gap-2 border-b border-border/60 px-3 text-left transition-colors",
                  selected
                    ? "bg-primary/10 text-foreground"
                    : "hover:bg-surface-elevated",
                )}
              >
                <KindBadge kind={item.kind} showCode={false} />
                <span className="w-14 shrink-0 font-mono text-[11px] text-muted-foreground">
                  {item.itemId}
                </span>
                <span className="flex-1 truncate text-sm">{item.name}</span>
                <Badge variant="outline" className="hidden font-mono text-[10px] sm:inline-flex">
                  {item.category}
                </Badge>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No items match your filters.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
