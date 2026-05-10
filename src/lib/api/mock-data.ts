import type { ItemRow, ItemKind, Zone } from "./types";

export const MOCK_ZONES: Zone[] = [
  { id: "ctfpl", name: "CTF Pro League", path: "zones/ctfpl/ctfpl.itm" },
  { id: "usl", name: "Urban Strike League", path: "zones/usl/usl.itm" },
  { id: "skmu", name: "SKMU Arena", path: "zones/skmu/skmu.itm" },
];

const WEAPON_NAMES = [
  "Gauss Cannon", "Plasma Rifle", "Maklov RG 249", "Caltrop Launcher",
  "Tranquilizer", "Assault Rifle", "Sniper Rifle", "Tactical Shotgun",
  "Incendiary Grenade", "Frag Grenade", "Demolisher", "Rail Gun",
];
const AMMO_NAMES = [
  "Ammo Rifle", "Ammo Plasma", "Ammo Gauss", "Ammo MG", "Ammo Sniper",
  "Ammo Shotgun", "Ammo Rocket", "Ammo Mortar", "Ammo Caltrop", "Ammo Flare",
];
const VEHICLE_NAMES = [
  "Hoverboard", "M-Class APC", "Spider Mech", "Strike Bike",
  "Light Tank", "Heavy Walker", "Recon Drone", "Gunship",
];
const ARMOR_NAMES = [
  "Recon Vest", "Heavy Plate", "Stealth Suit", "Engineer Kit",
  "Medic Pack", "Squad Leader Armor", "Infiltrator Cloak", "Standard Issue Armor",
  "Shock Trooper Plate", "Marauder Harness",
];

const CATEGORIES: Partial<Record<ItemKind, string[]>> = {
  4: ["Munitions", "Pickup", "Reserve"],
  6: ["Primary", "Secondary", "Heavy", "Explosive"],
  7: ["Ground", "Air", "Mech", "Recon"],
  13: ["Light", "Medium", "Heavy", "Utility"],
};

function lorem(n: number): string {
  const w = ["projects","damage","over","range","with","tight","spread","heavy","recoil","designed","for","sustained","fire","support","optimised","squad","play","reload","time","penalty"];
  return Array.from({ length: n }, (_, i) => w[(i * 7) % w.length]).join(" ");
}

// Real .itm column layout (verified against ctfpl.itm via scripts/verify-schema.ts):
//   0 = kind, 1 = schemaVersion, 2 = itemId, 3 = name,
//   4 = category, 5 = macro, 6 = description, ...
// Keep mock data aligned to these indices so ItemInspector edits land on the
// same columns in mock and live mode.
function mkRow(
  lineNumber: number,
  kind: ItemKind,
  itemId: number,
  name: string,
  category: string,
): ItemRow {
  const description = `${name} — ${lorem(40)}`;
  const rawFields: string[] = [];
  rawFields.push(String(kind));
  rawFields.push("v57");
  rawFields.push(String(itemId));
  rawFields.push(name);
  rawFields.push(category);
  rawFields.push("");
  rawFields.push(description);
  for (let i = 7; i < 97; i++) {
    if (i % 7 === 0) rawFields.push("0");
    else if (i % 5 === 0) rawFields.push(String(Math.floor(Math.random() * 5000)));
    else if (i % 3 === 0) rawFields.push((Math.random() * 2).toFixed(3));
    else rawFields.push("");
  }
  return {
    lineNumber,
    kind,
    schemaVersion: "v57",
    itemId,
    name,
    category,
    macro: "",
    description,
    rawFields,
    tags: kind === 6 ? ["weapon"] : kind === 4 ? ["ammo"] : kind === 13 ? ["armor"] : ["vehicle"],
  };
}

function buildItems(): ItemRow[] {
  const rows: ItemRow[] = [];
  let line = 1;
  let id = 1000;

  WEAPON_NAMES.forEach((n, i) => {
    rows.push(mkRow(line++, 6, id++, n, CATEGORIES[6]![i % CATEGORIES[6]!.length]));
  });
  AMMO_NAMES.forEach((n, i) => {
    rows.push(mkRow(line++, 4, id++, n, CATEGORIES[4]![i % CATEGORIES[4]!.length]));
  });
  VEHICLE_NAMES.forEach((n, i) => {
    rows.push(mkRow(line++, 7, id++, n, CATEGORIES[7]![i % CATEGORIES[7]!.length]));
  });
  ARMOR_NAMES.forEach((n, i) => {
    rows.push(mkRow(line++, 13, id++, n, CATEGORIES[13]![i % CATEGORIES[13]!.length]));
  });

  return rows;
}

// Per-zone in-memory store so PATCH persists across navigation
const STORE: Record<string, ItemRow[]> = {};

export function getMockItems(zoneId: string): ItemRow[] {
  if (!STORE[zoneId]) STORE[zoneId] = buildItems();
  return STORE[zoneId];
}

export function patchMockItem(
  zoneId: string,
  lineNumber: number,
  patch: Partial<ItemRow>,
): ItemRow {
  const items = getMockItems(zoneId);
  const idx = items.findIndex((r) => r.lineNumber === lineNumber);
  if (idx === -1) throw new Error(`Item ${lineNumber} not found`);
  const updated = { ...items[idx], ...patch };
  // Keep rawFields in sync with summary fields
  if (patch.name !== undefined) updated.rawFields = [...updated.rawFields]; // copy
  if (patch.rawFields) updated.rawFields = patch.rawFields;
  if (patch.name !== undefined) updated.rawFields[3] = patch.name;
  if (patch.category !== undefined) updated.rawFields[4] = patch.category;
  if (patch.macro !== undefined) updated.rawFields[5] = patch.macro;
  if (patch.description !== undefined) updated.rawFields[6] = patch.description;
  items[idx] = updated;
  return updated;
}
