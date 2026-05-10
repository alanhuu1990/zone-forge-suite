export interface Zone {
  id: string;
  name: string;
  path: string;
}

export type ItemKind = 1 | 4 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17;

export const KIND_LABELS: Record<ItemKind, string> = {
  1: "Multi",
  4: "Ammo",
  6: "Weapon",
  7: "Vehicle",
  8: "Multi-Use",
  9: "Control",
  10: "Upgrade",
  11: "Repair",
  12: "Control",
  13: "Armor",
  14: "Maker",
  15: "Upgrade",
  16: "Skill",
  17: "Warp",
};

export const KIND_TOKEN: Record<ItemKind, string> = {
  1: "kind-multi",
  4: "kind-ammo",
  6: "kind-weapon",
  7: "kind-vehicle",
  8: "kind-multiuse",
  9: "kind-control",
  10: "kind-upgrade",
  11: "kind-repair",
  12: "kind-control",
  13: "kind-armor",
  14: "kind-maker",
  15: "kind-upgrade",
  16: "kind-skill",
  17: "kind-warp",
};

export interface ItemRow {
  lineNumber: number;
  kind: ItemKind;
  schemaVersion: string;
  itemId: number;
  name: string;
  category: string;
  macro: string;
  description: string;
  rawFields: string[];
  tags?: string[];
}

export interface PagedItems {
  items: ItemRow[];
  total: number;
  page: number;
  pageSize: number;
}

/** Matches POST /api/v1/zones/{zoneId}/validation response (live backend). */
export type ValidationSeverity = "error" | "warn" | "info";

export interface ValidationFinding {
  severity: ValidationSeverity;
  lineNumber: number;
  itemId: number;
  name: string;
  rule: string;
  message: string;
  column?: number | null;
}

export interface ValidationReport {
  findings: ValidationFinding[];
}

export interface ValidationRequestBody {
  kinds?: number[];
}

export interface ScanResponse {
  added: Zone[];
  skipped: number;
}
