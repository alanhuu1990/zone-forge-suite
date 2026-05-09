export interface Zone {
  id: string;
  name: string;
  path: string;
}

export type ItemKind = 4 | 6 | 7 | 13;

export const KIND_LABELS: Record<ItemKind, string> = {
  4: "Ammo",
  6: "Weapon",
  7: "Vehicle",
  13: "Armor",
};

export const KIND_TOKEN: Record<ItemKind, string> = {
  4: "kind-ammo",
  6: "kind-weapon",
  7: "kind-vehicle",
  13: "kind-armor",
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
