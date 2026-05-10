/**
 * Verification script — loads a real .itm file, parses it as CSV,
 * and checks the item-schema field mappings against actual data.
 *
 * Usage:
 *   npx tsx scripts/verify-schema.ts <path-to-itm-file>
 *   ITM_PATH=/path/to/ctfpl.itm npx tsx scripts/verify-schema.ts
 */

import { existsSync, readFileSync } from "fs";
import { ITEM_SCHEMAS, getFieldLabel, getFieldDef } from "../src/lib/item-schema";

// ── CSV parser (handles quoted fields with commas) ──────────────────────────
function parseCsvRow(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        fields.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
  }
  fields.push(current.trim());
  return fields;
}

// ── Load sample .itm ────────────────────────────────────────────────────────
const ITM_PATH = process.env.ITM_PATH ?? process.argv[2];
if (!ITM_PATH) {
  console.error("Usage: npx tsx scripts/verify-schema.ts <path-to-itm-file>");
  console.error("   or: ITM_PATH=/path/to/ctfpl.itm npx tsx scripts/verify-schema.ts");
  process.exit(2);
}
if (!existsSync(ITM_PATH)) {
  console.error(`ITM file not found: ${ITM_PATH}`);
  process.exit(2);
}

const raw = readFileSync(ITM_PATH, "utf-8");
const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);

console.log(`Loaded ${lines.length} item rows from ${ITM_PATH}\n`);

// ── Stats ───────────────────────────────────────────────────────────────────
const kindCounts = new Map<number, number>();
const kindFieldCounts = new Map<number, { min: number; max: number }>();
const mismatches: string[] = [];
let totalChecked = 0;

for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
  const fields = parseCsvRow(lines[lineIdx]);
  if (fields.length < 7) continue; // skip degenerate

  const kind = parseInt(fields[0], 10);
  if (isNaN(kind)) continue;

  kindCounts.set(kind, (kindCounts.get(kind) ?? 0) + 1);

  const prev = kindFieldCounts.get(kind) ?? { min: Infinity, max: 0 };
  kindFieldCounts.set(kind, {
    min: Math.min(prev.min, fields.length),
    max: Math.max(prev.max, fields.length),
  });

  const schema = ITEM_SCHEMAS[kind];
  if (!schema) continue;

  totalChecked++;

  // ── Spot-check well-known fields ──────────────────────────────────────
  // fields[0] = class, fields[1] = version, fields[2] = ID, fields[3] = name
  const name = fields[3];
  const id = fields[2];

  // Verify Name field label
  const nameLabel = getFieldLabel(kind, 3);
  if (nameLabel !== "Name") {
    mismatches.push(`Line ${lineIdx + 1} (kind ${kind}): index 3 label is '${nameLabel}', expected 'Name'`);
  }

  // Verify Description field label
  const descLabel = getFieldLabel(kind, 6);
  if (descLabel !== "Description") {
    mismatches.push(`Line ${lineIdx + 1} (kind ${kind}): index 6 label is '${descLabel}', expected 'Description'`);
  }

  // For Projectile (kind 6), check type-specific fields
  if (kind === 6 && fields.length > 101) {
    const muzzleLabel = getFieldLabel(kind, 101);
    if (muzzleLabel !== "Muzzle Velocity") {
      mismatches.push(`Line ${lineIdx + 1} (kind 6, '${name}'): index 101 label is '${muzzleLabel}', expected 'Muzzle Velocity'`);
    }
    // Damage section
    const kineticLabel = getFieldLabel(kind, 151);
    if (kineticLabel !== "Kinetic Damage Radius") {
      mismatches.push(`Line ${lineIdx + 1} (kind 6, '${name}'): index 151 label is '${kineticLabel}', expected 'Kinetic Damage Radius'`);
    }
  }

  // For Utility/Armor (kind 13), check type-specific fields
  if (kind === 13 && fields.length > 35) {
    const stealthLabel = getFieldLabel(kind, 35);
    if (stealthLabel !== "Stealth Distance") {
      mismatches.push(`Line ${lineIdx + 1} (kind 13, '${name}'): index 35 label is '${stealthLabel}', expected 'Stealth Distance'`);
    }
  }

  // For Ammo (kind 4), verify it's a short item
  if (kind === 4) {
    const schemaLen = schema.length;
    if (schemaLen !== 31) {
      mismatches.push(`Kind 4 schema length is ${schemaLen}, expected 31`);
    }
  }

  // For Vehicle Maker (kind 7), check Vehicle ID field
  if (kind === 7 && fields.length > 93) {
    const vehLabel = getFieldLabel(kind, 93);
    if (vehLabel !== "Vehicle ID") {
      mismatches.push(`Line ${lineIdx + 1} (kind 7, '${name}'): index 93 label is '${vehLabel}', expected 'Vehicle ID'`);
    }
  }

  // For Multi-Use (kind 8), check child fields
  if (kind === 8 && fields.length > 97) {
    const childLabel = getFieldLabel(kind, 97);
    if (childLabel !== "Child 1 Item ID") {
      mismatches.push(`Line ${lineIdx + 1} (kind 8, '${name}'): index 97 label is '${childLabel}', expected 'Child 1 Item ID'`);
    }
  }

  // For Repair (kind 11), check repair-specific fields
  if (kind === 11 && fields.length > 93) {
    const repairLabel = getFieldLabel(kind, 93);
    if (repairLabel !== "Repair Type") {
      mismatches.push(`Line ${lineIdx + 1} (kind 11, '${name}'): index 93 label is '${repairLabel}', expected 'Repair Type'`);
    }
  }

  // For Warp (kind 17), check warp-specific fields
  if (kind === 17 && fields.length > 93) {
    const warpLabel = getFieldLabel(kind, 93);
    if (warpLabel !== "Warp Mode") {
      mismatches.push(`Line ${lineIdx + 1} (kind 17, '${name}'): index 93 label is '${warpLabel}', expected 'Warp Mode'`);
    }
  }

  // For Item Maker (kind 14), check maker-specific fields
  if (kind === 14 && fields.length > 93) {
    const makerLabel = getFieldLabel(kind, 93);
    if (makerLabel !== "Item Maker Item ID") {
      mismatches.push(`Line ${lineIdx + 1} (kind 14, '${name}'): index 93 label is '${makerLabel}', expected 'Item Maker Item ID'`);
    }
  }
}

// ── Report ──────────────────────────────────────────────────────────────────
console.log("=== Item Kind Distribution ===");
const sortedKinds = [...kindCounts.entries()].sort((a, b) => a[0] - b[0]);
for (const [kind, count] of sortedKinds) {
  const fc = kindFieldCounts.get(kind)!;
  const hasSchema = ITEM_SCHEMAS[kind] ? `schema ${ITEM_SCHEMAS[kind].length} fields` : "NO SCHEMA";
  console.log(`  Kind ${String(kind).padStart(2)}: ${String(count).padStart(4)} items, fields ${fc.min}-${fc.max}, ${hasSchema}`);
}

console.log(`\n=== Schema Coverage ===`);
for (const [kind] of sortedKinds) {
  const schema = ITEM_SCHEMAS[kind];
  const fc = kindFieldCounts.get(kind)!;
  if (schema) {
    const coverage = Math.min(schema.length, fc.max);
    const pct = ((coverage / fc.max) * 100).toFixed(1);
    console.log(`  Kind ${String(kind).padStart(2)}: schema covers ${coverage}/${fc.max} fields (${pct}%)`);
  } else {
    console.log(`  Kind ${String(kind).padStart(2)}: ⚠ no schema defined`);
  }
}

console.log(`\n=== Spot-Check Results ===`);
console.log(`  Items checked: ${totalChecked}`);
if (mismatches.length === 0) {
  console.log("  ✓ All field label checks passed!");
} else {
  console.log(`  ✗ ${mismatches.length} mismatches found:`);
  for (const m of mismatches) {
    console.log(`    - ${m}`);
  }
}

process.exit(mismatches.length > 0 ? 1 : 0);
