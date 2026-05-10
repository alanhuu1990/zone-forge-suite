import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { listZones, listItems } from "@/lib/api/endpoints";
import { MOCK_ZONES, getMockItems } from "@/lib/api/mock-data";
import { useSettings } from "@/lib/settings-store";
import { ItemList } from "@/components/items/item-list";
import { ItemInspector } from "@/components/items/item-inspector";
import { ZoneDiscoveryDialog } from "@/components/items/zone-discovery-dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/items")({
  head: () => ({
    meta: [
      { title: "Item Editor — Infantry Developer Console" },
      { name: "description", content: "Browse and edit Infantry .itm rows: weapons, ammo, armor, vehicles." },
    ],
  }),
  component: ItemEditor,
});

function ItemEditor() {
  // Mock mode short-circuits the network entirely so /items still works
  // without a running FastAPI backend (per AGENTS.md: callers branch on
  // mock vs live; the API client itself does not).
  const useMock = useSettings((s) => s.useMock);
  const zonesQ = useQuery({
    queryKey: ["zones", useMock ? "mock" : "live"],
    queryFn: () => (useMock ? Promise.resolve(MOCK_ZONES) : listZones()),
  });
  const [zoneId, setZoneId] = useState<string | null>(null);
  const activeZone = zoneId ?? zonesQ.data?.[0]?.id ?? null;
  const [selectedLine, setSelectedLine] = useState<number | null>(null);

  const itemsQ = useQuery({
    queryKey: ["items", useMock ? "mock" : "live", activeZone],
    queryFn: () => {
      if (useMock) {
        const items = getMockItems(activeZone!);
        return Promise.resolve({
          items,
          total: items.length,
          page: 1,
          pageSize: items.length,
        });
      }
      return listItems(activeZone!);
    },
    enabled: !!activeZone,
  });

  const items = itemsQ.data?.items ?? [];
  const selectedItem =
    items.find((i) => i.lineNumber === selectedLine) ?? items[0] ?? null;
  const zone = zonesQ.data?.find((z) => z.id === activeZone);

  return (
    <div className="flex h-[calc(100vh-3rem)] flex-col">
      <div className="flex items-center gap-3 border-b bg-surface px-4 py-2">
        <span className="text-xs text-muted-foreground">Zone</span>
        <Select value={activeZone ?? undefined} onValueChange={(v) => { setZoneId(v); setSelectedLine(null); }}>
          <SelectTrigger className="h-8 w-[220px]">
            <SelectValue placeholder="Select a zone" />
          </SelectTrigger>
          <SelectContent>
            {zonesQ.data?.map((z) => (
              <SelectItem key={z.id} value={z.id}>{z.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {!useMock && <ZoneDiscoveryDialog />}
        {zone && (
          <span className="rounded-md border bg-surface-elevated px-2 py-1 font-mono text-xs text-muted-foreground">
            {zone.path}
          </span>
        )}
        {itemsQ.isFetching && (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
        )}
      </div>

      <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
        <ResizablePanel defaultSize={32} minSize={15} maxSize={55}>
          <ItemList
            items={items}
            selectedLine={selectedItem?.lineNumber ?? null}
            onSelect={setSelectedLine}
          />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={68}>
          {selectedItem && activeZone ? (
            <ItemInspector
              key={`${activeZone}-${selectedItem.lineNumber}`}
              zoneId={activeZone}
              item={selectedItem}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              {itemsQ.isLoading ? "Loading items…" : "Select an item to edit."}
            </div>
          )}
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
