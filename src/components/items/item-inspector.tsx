import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { KindBadge } from "./kind-badge";
import { RawColumnsGrid } from "./raw-columns-grid";
import { patchItem } from "@/lib/api/endpoints";
import { patchMockItem } from "@/lib/api/mock-data";
import { useSettings } from "@/lib/settings-store";
import type { ItemRow } from "@/lib/api/types";
import { Copy, RotateCcw, Save, ShieldCheck } from "lucide-react";

interface Props {
  zoneId: string;
  item: ItemRow;
}

export function ItemInspector({ zoneId, item }: Props) {
  const [draft, setDraft] = useState<ItemRow>(item);
  const qc = useQueryClient();
  const useMock = useSettings((s) => s.useMock);

  // Reset draft when selection or upstream item changes
  useEffect(() => {
    setDraft(item);
  }, [item.lineNumber, item.rawFields]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = useMemo(() => {
    if (draft.name !== item.name) return true;
    if (draft.category !== item.category) return true;
    if (draft.macro !== item.macro) return true;
    if (draft.description !== item.description) return true;
    if (draft.rawFields.length !== item.rawFields.length) return true;
    for (let i = 0; i < draft.rawFields.length; i++) {
      if (draft.rawFields[i] !== item.rawFields[i]) return true;
    }
    return false;
  }, [draft, item]);

  // Branch save target on mock mode so /items keeps working without a
  // running FastAPI backend (mirrors the listZones/listItems branching in
  // src/routes/items.tsx).
  const save = useMutation({
    mutationFn: () => {
      if (useMock) {
        return Promise.resolve(
          patchMockItem(zoneId, item.lineNumber, {
            rawFields: draft.rawFields,
            name: draft.name,
            category: draft.category,
            macro: draft.macro,
            description: draft.description,
          }),
        );
      }
      return patchItem(zoneId, item.lineNumber, {
        rawFields: draft.rawFields,
        overrides: {
          name: draft.name,
          category: draft.category,
          macro: draft.macro,
          description: draft.description,
        },
      });
    },
    onSuccess: (saved) => {
      toast.success("Saved", { description: `${saved.name} (line ${saved.lineNumber})` });
      qc.invalidateQueries({ queryKey: ["items", zoneId] });
    },
    onError: (e: Error) => toast.error("Save failed", { description: e.message }),
  });

  const updateRaw = (idx: number, value: string) => {
    setDraft((d) => {
      const next = [...d.rawFields];
      next[idx] = value;
      const patch: Partial<ItemRow> = { rawFields: next };
      if (idx === 3) patch.name = value;
      if (idx === 4) patch.category = value;
      if (idx === 5) patch.macro = value;
      if (idx === 6) patch.description = value;
      return { ...d, ...patch };
    });
  };

  const updateSummary = (key: "name" | "category" | "macro" | "description", value: string) => {
    setDraft((d) => {
      const next = [...d.rawFields];
      const idx = key === "name" ? 3 : key === "category" ? 4 : key === "macro" ? 5 : 6;
      next[idx] = value;
      return { ...d, [key]: value, rawFields: next };
    });
  };

  const copyCsv = async () => {
    await navigator.clipboard.writeText(draft.rawFields.join(","));
    toast("Copied row as CSV");
  };
  const copyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(draft, null, 2));
    toast("Copied row as JSON");
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b bg-surface p-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <KindBadge kind={item.kind} />
            <span className="font-mono text-xs text-muted-foreground">
              id {item.itemId} · line {item.lineNumber} · {item.schemaVersion}
            </span>
            {dirty && (
              <Badge variant="outline" className="border-warning/50 text-warning">
                unsaved
              </Badge>
            )}
          </div>
          <h2 className="mt-1.5 truncate text-lg font-semibold">{draft.name || "(unnamed)"}</h2>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={copyCsv}>
            <Copy className="mr-1.5 h-3.5 w-3.5" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={copyJson}>
            <Copy className="mr-1.5 h-3.5 w-3.5" /> JSON
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!dirty}
            onClick={() => setDraft(item)}
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Revert
          </Button>
          <Button
            size="sm"
            disabled={!dirty || save.isPending}
            onClick={() => save.mutate()}
          >
            <Save className="mr-1.5 h-3.5 w-3.5" />
            {save.isPending ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="summary" className="flex min-h-0 flex-1 flex-col">
        <TabsList className="m-3 mb-0 w-fit">
          <TabsTrigger value="summary">Summary</TabsTrigger>
          <TabsTrigger value="raw">Raw columns ({draft.rawFields.length})</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="summary" className="min-h-0 flex-1 overflow-auto p-4">
          <div className="grid max-w-2xl gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={draft.name}
                onChange={(e) => updateSummary("name", e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="cat">Category</Label>
                <Input
                  id="cat"
                  value={draft.category}
                  onChange={(e) => updateSummary("category", e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="macro">Macro</Label>
                <Input
                  id="macro"
                  value={draft.macro}
                  onChange={(e) => updateSummary("macro", e.target.value)}
                  className="font-mono"
                  placeholder="(none)"
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="desc">Description</Label>
              <Textarea
                id="desc"
                value={draft.description}
                onChange={(e) => updateSummary("description", e.target.value)}
                rows={8}
              />
            </div>
            <div className="rounded-md border bg-surface p-3 text-xs text-muted-foreground">
              <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-success" />
              Edits are buffered locally. Use Save to PATCH the row.
            </div>
          </div>
        </TabsContent>

        <TabsContent value="raw" className="min-h-0 flex-1 overflow-hidden">
          <RawColumnsGrid rawFields={draft.rawFields} itemKind={item.kind} onChange={updateRaw} />
        </TabsContent>

        <TabsContent value="history" className="min-h-0 flex-1 overflow-auto p-4">
          <div className="rounded-md border bg-surface p-4 text-sm text-muted-foreground">
            Last saved: <span className="font-mono">—</span>
            <p className="mt-2 text-xs">
              History tracking will appear here once the backend exposes audit entries.
            </p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
