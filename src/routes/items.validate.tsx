import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { listItems, listZones, validateZone } from "@/lib/api/endpoints";
import { MOCK_ZONES, getMockItems } from "@/lib/api/mock-data";
import { useSettings } from "@/lib/settings-store";
import type { ItemRow, ValidationFinding as ApiFinding } from "@/lib/api/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { AlertTriangle, CheckCircle2, Info, Loader2 } from "lucide-react";

export const Route = createFileRoute("/items/validate")({
  head: () => ({
    meta: [
      { title: "Validate — Infantry Developer Console" },
      {
        name: "description",
        content:
          "Run checks across .itm rows — server-side when live API is enabled.",
      },
    ],
  }),
  component: ValidatePage,
});

function computeClientFindings(items: ItemRow[]): ApiFinding[] {
  const out: ApiFinding[] = [];
  const idCounts = new Map<number, number>();
  items.forEach((i) => idCounts.set(i.itemId, (idCounts.get(i.itemId) ?? 0) + 1));

  for (const it of items) {
    if (!it.name.trim()) {
      out.push({
        severity: "error",
        lineNumber: it.lineNumber,
        itemId: it.itemId,
        name: it.name,
        rule: "name.empty",
        message: "Item has no name.",
      });
    }
    if ((idCounts.get(it.itemId) ?? 0) > 1) {
      out.push({
        severity: "warn",
        lineNumber: it.lineNumber,
        itemId: it.itemId,
        name: it.name,
        rule: "itemId.duplicate",
        message: `Duplicate itemId ${it.itemId} appears ${idCounts.get(it.itemId)} times.`,
      });
    }
    it.rawFields.forEach((v, idx) => {
      const n = Number(v);
      if (Number.isFinite(n) && Math.abs(n) > 1e7) {
        out.push({
          severity: "warn",
          lineNumber: it.lineNumber,
          itemId: it.itemId,
          name: it.name,
          rule: "field.suspiciousMagnitude",
          message: `Column ${idx} = ${v} (suspiciously large)`,
          column: idx,
        });
      }
    });
    if (!it.description.trim()) {
      out.push({
        severity: "info",
        lineNumber: it.lineNumber,
        itemId: it.itemId,
        name: it.name,
        rule: "description.empty",
        message: "Description is blank.",
      });
    }
  }
  return out;
}

function ValidatePage() {
  const useMock = useSettings((s) => s.useMock);
  // Match /items: branch on useMock so this route works with no backend.
  const zonesQ = useQuery({
    queryKey: ["zones", useMock ? "mock" : "live"],
    queryFn: () => (useMock ? Promise.resolve(MOCK_ZONES) : listZones()),
  });
  const [zoneId, setZoneId] = useState<string | null>(null);
  const activeZone = zoneId ?? zonesQ.data?.[0]?.id ?? null;

  const [weaponsOnly, setWeaponsOnly] = useState(false);

  const itemsQ = useQuery({
    queryKey: ["items", "mock", activeZone],
    queryFn: () => {
      const items = getMockItems(activeZone!);
      return Promise.resolve({
        items,
        total: items.length,
        page: 1,
        pageSize: items.length,
      });
    },
    enabled: !!activeZone && useMock,
  });

  const serverValidationQ = useQuery({
    queryKey: ["validation", activeZone, weaponsOnly],
    queryFn: () =>
      validateZone(activeZone!, weaponsOnly ? { kinds: [6] } : {}),
    enabled: !!activeZone && !useMock,
  });

  const clientFindings = useMemo(
    () => computeClientFindings(itemsQ.data?.items ?? []),
    [itemsQ.data],
  );

  const findings: ApiFinding[] = useMock
    ? clientFindings
    : serverValidationQ.data?.findings ?? [];

  const loading = useMock ? itemsQ.isLoading : serverValidationQ.isLoading;
  const error = useMock ? itemsQ.error : serverValidationQ.error;

  const counts = {
    error: findings.filter((f) => f.severity === "error").length,
    warn: findings.filter((f) => f.severity === "warn").length,
    info: findings.filter((f) => f.severity === "info").length,
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Validate</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {useMock
              ? "Client-side checks on items loaded from mock data."
              : "Server-side scan from the FastAPI backend (same rules as mock checks)."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {!useMock && (
            <div className="flex items-center gap-2">
              <Switch
                id="weapons-only"
                checked={weaponsOnly}
                onCheckedChange={(v) => setWeaponsOnly(!!v)}
              />
              <Label htmlFor="weapons-only" className="cursor-pointer text-sm font-normal">
                Weapons only (kind 6)
              </Label>
            </div>
          )}
          <Select value={activeZone ?? undefined} onValueChange={setZoneId}>
            <SelectTrigger className="h-8 w-[220px]">
              <SelectValue placeholder="Select a zone" />
            </SelectTrigger>
            <SelectContent>
              {zonesQ.data?.map((z) => (
                <SelectItem key={z.id} value={z.id}>
                  {z.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {(error as Error).message}
        </div>
      )}

      <div className="mb-4 grid grid-cols-3 gap-3">
        <Stat label="Errors" value={counts.error} tone="error" />
        <Stat label="Warnings" value={counts.warn} tone="warn" />
        <Stat label="Info" value={counts.info} tone="info" />
      </div>

      <div className="overflow-hidden rounded-md border bg-surface">
        {loading ? (
          <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Running validation…
          </div>
        ) : findings.length === 0 ? (
          <div className="flex items-center gap-2 p-6 text-sm text-success">
            <CheckCircle2 className="h-4 w-4" /> No findings — looks clean.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {findings.slice(0, 200).map((f, i) => (
              <li key={i} className="flex items-start gap-3 px-4 py-2.5 text-sm">
                <SeverityIcon s={f.severity} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
                    <span>line {f.lineNumber}</span>
                    <span>·</span>
                    <span>id {f.itemId}</span>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {f.rule}
                    </Badge>
                  </div>
                  <div className="mt-0.5">
                    <span className="font-medium">{f.name || "(unnamed)"}</span>
                    <span className="ml-2 text-muted-foreground">{f.message}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {!loading && findings.length > 200 && (
          <div className="border-t px-4 py-2 text-xs text-muted-foreground">
            Showing first 200 of {findings.length} findings.
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "error" | "warn" | "info";
}) {
  const color =
    tone === "error"
      ? "text-destructive"
      : tone === "warn"
        ? "text-warning"
        : "text-muted-foreground";
  return (
    <div className="rounded-md border bg-surface p-3">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={"mt-1 font-mono text-2xl " + color}>{value}</div>
    </div>
  );
}

function SeverityIcon({ s }: { s: ApiFinding["severity"] }) {
  if (s === "error") {
    return <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />;
  }
  if (s === "warn") {
    return <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />;
  }
  return <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />;
}
