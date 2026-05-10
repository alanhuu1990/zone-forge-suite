/**
 * Item field schema — maps every known item kind to its per-element field
 * definitions, derived from server/Docs/Itm/*.txt.
 *
 * Each field definition carries:
 *   - `label`   human-readable name (mirrors the original doc parameter names)
 *   - `type`    "Integer" | "String" | "Boolean"
 *   - `section` logical grouping for the editor UI
 *
 * The index in the array corresponds to the 0-based rawFields[] column.
 * Element 1 in the docs = index 0 here.
 */

export interface FieldDef {
  label: string;
  type: "Integer" | "String" | "Boolean";
  section: string;
}

// ---------------------------------------------------------------------------
// Common: elements shared by (nearly) all item kinds
// ---------------------------------------------------------------------------

const GENERAL: FieldDef[] = [
  { label: "Class", type: "Integer", section: "General" },
  { label: "Version", type: "String", section: "General" },
  { label: "ID", type: "Integer", section: "General" },
  { label: "Name", type: "String", section: "General" },
  { label: "Category", type: "String", section: "General" },
  { label: "Skill Logic", type: "String", section: "General" },
  { label: "Description", type: "String", section: "General" },
  { label: "Weight", type: "Integer", section: "General" },
  { label: "Buy Price", type: "Integer", section: "General" },
  { label: "Probability", type: "Integer", section: "General" },
  { label: "Droppable", type: "Boolean", section: "General" },
  { label: "Key Preference", type: "Integer", section: "General" },
  { label: "Recommended", type: "Integer", section: "General" },
  { label: "Max Allowed", type: "Integer", section: "General" },
  { label: "Pickup Mode", type: "Integer", section: "General" },
  { label: "Sell Price", type: "Integer", section: "General" },
  { label: "Expire Timer", type: "Integer", section: "General" },
  { label: "Radar Color", type: "Integer", section: "General" },
  { label: "Prize Bounty Points", type: "Integer", section: "General" },
  { label: "Relative ID", type: "Integer", section: "General" },
  { label: "Held Category Type", type: "Integer", section: "General" },
  { label: "Prune Drop Percent", type: "Integer", section: "General" },
  { label: "Prune Odds", type: "Integer", section: "General" },
];

const ICON_GFX: FieldDef[] = [
  { label: "Gfx Icon Blob Name", type: "String", section: "Icon Graphics" },
  { label: "Gfx Icon Blob ID", type: "String", section: "Icon Graphics" },
  { label: "Gfx Icon Light Permutation", type: "Integer", section: "Icon Graphics" },
  { label: "Gfx Icon Palette Offset", type: "Integer", section: "Icon Graphics" },
  { label: "Gfx Icon Hue", type: "Integer", section: "Icon Graphics" },
  { label: "Gfx Icon Saturation", type: "Integer", section: "Icon Graphics" },
  { label: "Gfx Icon Value", type: "Integer", section: "Icon Graphics" },
  { label: "Gfx Icon Animation Time", type: "Integer", section: "Icon Graphics" },
];

/** Ammo / Required Item / Terrain energy block (elements 32–52 in most combat types). */
const AMMO_AND_ENERGY: FieldDef[] = [
  { label: "Use Ammo ID", type: "Integer", section: "Ammo & Energy" },
  { label: "Ammo Used Per Shot", type: "Integer", section: "Ammo & Energy" },
  { label: "Ammo Capacity", type: "Integer", section: "Ammo & Energy" },
  { label: "Required Item", type: "Integer", section: "Ammo & Energy" },
  { label: "Required Item Amount", type: "Integer", section: "Ammo & Energy" },
  ...Array.from({ length: 16 }, (_, i): FieldDef => ({
    label: `Energy Cost Terrain ${i}`,
    type: "Integer",
    section: "Terrain Energy",
  })),
];

/** Fire timing / reload block (elements 53–62). */
const FIRE_TIMING: FieldDef[] = [
  { label: "Second Shot Energy", type: "Integer", section: "Fire Timing" },
  { label: "Second Shot Timeout", type: "Integer", section: "Fire Timing" },
  { label: "Fire Delay", type: "Integer", section: "Fire Timing" },
  { label: "Fire Delay Other", type: "Integer", section: "Fire Timing" },
  { label: "Max Fire Delay", type: "Integer", section: "Fire Timing" },
  { label: "Entry Fire Delay", type: "Integer", section: "Fire Timing" },
  { label: "Reload Delay Normal", type: "Integer", section: "Fire Timing" },
  { label: "Reload Delay Partial", type: "Integer", section: "Fire Timing" },
  { label: "Reload Delay Asynchronous", type: "Integer", section: "Fire Timing" },
  { label: "Reload Delay Asynchronous Partial", type: "Integer", section: "Fire Timing" },
];

/** Routing (elements 63–65). */
const ROUTING: FieldDef[] = [
  { label: "Route Range", type: "Integer", section: "Routing" },
  { label: "Route Rotational Range", type: "Integer", section: "Routing" },
  { label: "<Undefined>", type: "Integer", section: "Routing" },
  { label: "Route Friendly", type: "Boolean", section: "Routing" },
];

/** Recoil / prefire (elements 67–85). */
const RECOIL_PREFIRE: FieldDef[] = [
  { label: "Recoil", type: "Integer", section: "Recoil & Prefire" },
  { label: "Vertical Recoil", type: "Integer", section: "Recoil & Prefire" },
  { label: "Prefire Delay", type: "Integer", section: "Recoil & Prefire" },
  { label: "Reliability", type: "Integer", section: "Recoil & Prefire" },
  { label: "Reliability Fire Delay", type: "Integer", section: "Recoil & Prefire" },
  { label: "Gfx Prefire Blob Name", type: "String", section: "Prefire Graphics" },
  { label: "Gfx Prefire Blob ID", type: "String", section: "Prefire Graphics" },
  { label: "Gfx Prefire Light Permutation", type: "Integer", section: "Prefire Graphics" },
  { label: "Gfx Prefire Palette Offset", type: "Integer", section: "Prefire Graphics" },
  { label: "Gfx Prefire Hue", type: "Integer", section: "Prefire Graphics" },
  { label: "Gfx Prefire Saturation", type: "Integer", section: "Prefire Graphics" },
  { label: "Gfx Prefire Value", type: "Integer", section: "Prefire Graphics" },
  { label: "Gfx Prefire Animation Time", type: "Integer", section: "Prefire Graphics" },
  { label: "Sound Prefire Blob Name", type: "String", section: "Prefire Sound" },
  { label: "Sound Prefire Blob ID", type: "String", section: "Prefire Sound" },
  { label: "Sound Prefire Simultaneous", type: "Integer", section: "Prefire Sound" },
  { label: "<Undefined>", type: "Integer", section: "Prefire Sound" },
  { label: "Movement Cancels Prefire", type: "Boolean", section: "Recoil & Prefire" },
  { label: "Notify Others Of Prefire", type: "Boolean", section: "Recoil & Prefire" },
];

/** Cash / ball / flag (elements 86–93). */
const CASH_SOCCER: FieldDef[] = [
  { label: "Cash Cost", type: "Integer", section: "Cash & Soccer" },
  { label: "Use While Carrying Ball", type: "Boolean", section: "Cash & Soccer" },
  { label: "Use While Carrying Flag", type: "Boolean", section: "Cash & Soccer" },
  { label: "Soccer Throw", type: "Integer", section: "Cash & Soccer" },
  { label: "Soccer Ball Friction", type: "Integer", section: "Cash & Soccer" },
  { label: "Soccer Ball Speed", type: "Integer", section: "Cash & Soccer" },
  { label: "Soccer Low Fire Angle", type: "Integer", section: "Cash & Soccer" },
  { label: "Soccer High Fire Angle", type: "Integer", section: "Cash & Soccer" },
];

// ---------------------------------------------------------------------------
// Projectile-specific (class 6) — elements 94 onwards
// ---------------------------------------------------------------------------

const PROJECTILE_PHYSICS: FieldDef[] = [
  { label: "Horizontal Friction", type: "Integer", section: "Projectile Physics" },
  { label: "Inherited Speed", type: "Integer", section: "Projectile Physics" },
  { label: "Inherit Z Speed", type: "Integer", section: "Projectile Physics" },
  { label: "Start Height Adjust", type: "Integer", section: "Projectile Physics" },
  { label: "Low Rotation Angle", type: "Integer", section: "Projectile Physics" },
  { label: "High Rotation Angle", type: "Integer", section: "Projectile Physics" },
  { label: "Low Fire Angle", type: "Integer", section: "Projectile Physics" },
  { label: "High Fire Angle", type: "Integer", section: "Projectile Physics" },
  { label: "Muzzle Velocity", type: "Integer", section: "Projectile Physics" },
  { label: "Gravity Acceleration", type: "Integer", section: "Projectile Physics" },
  { label: "Horizontal Bounce Speed", type: "Integer", section: "Projectile Physics" },
  { label: "Bounce Count", type: "Integer", section: "Projectile Physics" },
  { label: "Floor Bounce Vertical Speed", type: "Integer", section: "Projectile Physics" },
  { label: "Floor Bounce Horizontal Speed", type: "Integer", section: "Projectile Physics" },
  { label: "Floor Bounce Count", type: "Integer", section: "Projectile Physics" },
  { label: "Proximity Radius", type: "Integer", section: "Projectile Behavior" },
  { label: "Trigger Weight", type: "Integer", section: "Projectile Behavior" },
  { label: "Alive Time", type: "Integer", section: "Projectile Behavior" },
  { label: "Rotational Start Time", type: "Integer", section: "Projectile Behavior" },
  { label: "Rotational End Time", type: "Integer", section: "Projectile Behavior" },
  { label: "Rotational Speed", type: "Integer", section: "Projectile Behavior" },
  { label: "Rotational Acceleration", type: "Integer", section: "Projectile Behavior" },
  { label: "Inactive Time", type: "Integer", section: "Projectile Behavior" },
  { label: "Damage Mode", type: "Integer", section: "Projectile Behavior" },
  { label: "Damage Accessible", type: "Boolean", section: "Projectile Behavior" },
  { label: "<Undefined>", type: "Integer", section: "Projectile Behavior" },
  { label: "Trail Delay", type: "Integer", section: "Projectile Behavior" },
];

const EXPLOSION_RECOIL: FieldDef[] = [
  { label: "Explosion Recoil Radius", type: "Integer", section: "Explosion Recoil" },
  { label: "Explosion Recoil Ignore Time", type: "Integer", section: "Explosion Recoil" },
  { label: "Explosion Recoil Vehicle Vertical", type: "Integer", section: "Explosion Recoil" },
  { label: "Explosion Recoil Ignore Time 2", type: "Integer", section: "Explosion Recoil" },
  { label: "Explosion Recoil Weapon", type: "Integer", section: "Explosion Recoil" },
  { label: "Explosion Recoil Weapon Duration", type: "Integer", section: "Explosion Recoil" },
  { label: "Explosion Recoil Vehicle Absolute", type: "Boolean", section: "Explosion Recoil" },
  { label: "Explosion Recoil Weapon Absolute", type: "Boolean", section: "Explosion Recoil" },
  { label: "Explosion Recoil Direction Percent", type: "Integer", section: "Explosion Recoil" },
  { label: "Explosion Screen Shake Amount", type: "Integer", section: "Explosion Recoil" },
];

const PROJECTILE_LIMITS: FieldDef[] = [
  { label: "Max Live Category Code", type: "Integer", section: "Projectile Limits" },
  { label: "Max Live Per Player", type: "Integer", section: "Projectile Limits" },
  { label: "Max Live Per Team", type: "Integer", section: "Projectile Limits" },
  { label: "Max Live Per Level", type: "Integer", section: "Projectile Limits" },
];

const ANTI_EFFECTS: FieldDef[] = [
  { label: "Anti-Effects Radius", type: "Integer", section: "Anti-Effects" },
  { label: "Anti Effects Recharge", type: "Integer", section: "Anti-Effects" },
  { label: "Anti Effects Fire", type: "Integer", section: "Anti-Effects" },
  { label: "Anti Effects Ball Pickup Duration", type: "Integer", section: "Anti-Effects" },
  { label: "Anti Effects Rotate", type: "Integer", section: "Anti-Effects" },
  { label: "Anti Effects Thrust", type: "Integer", section: "Anti-Effects" },
  { label: "Anti Effects Ball Throw Duration", type: "Integer", section: "Anti-Effects" },
  { label: "Prevent Point Blank", type: "Boolean", section: "Anti-Effects" },
  { label: "Explode Item", type: "Integer", section: "Anti-Effects" },
  { label: "Projectile Radar Mode", type: "Integer", section: "Anti-Effects" },
  { label: "<Undefined>", type: "Integer", section: "Anti-Effects" },
  { label: "<Undefined>", type: "Integer", section: "Anti-Effects" },
  { label: "Damage Event Radius", type: "Integer", section: "Damage Events" },
  { label: "Damage Event String", type: "String", section: "Damage Events" },
  { label: "Portal Gravity", type: "Boolean", section: "Damage Events" },
  { label: "<Undefined>", type: "Integer", section: "Damage Events" },
  { label: "Vehicle Gravity", type: "Integer", section: "Damage Events" },
];

function damageGroup(name: string): FieldDef[] {
  return [
    { label: `${name} Damage Radius`, type: "Integer", section: "Damage" },
    { label: `${name} Damage Inner`, type: "Integer", section: "Damage" },
    { label: `${name} Damage Outer`, type: "Integer", section: "Damage" },
    { label: `${name} Damage Mode`, type: "Integer", section: "Damage" },
  ];
}

const PROJECTILE_DAMAGE: FieldDef[] = [
  ...damageGroup("Kinetic"),
  ...damageGroup("Explosive"),
  ...damageGroup("Electronic"),
  ...damageGroup("Psionic"),
  ...damageGroup("Bypass"),
  ...damageGroup("Energy"),
];

function gfxBlock(prefix: string, section: string): FieldDef[] {
  return [
    { label: `Gfx ${prefix} Blob Name`, type: "String", section },
    { label: `Gfx ${prefix} Blob ID`, type: "String", section },
    { label: `Gfx ${prefix} Light Permutation`, type: "Integer", section },
    { label: `Gfx ${prefix} Palette Offset`, type: "Integer", section },
    { label: `Gfx ${prefix} Hue`, type: "Integer", section },
    { label: `Gfx ${prefix} Saturation`, type: "Integer", section },
    { label: `Gfx ${prefix} Value`, type: "Integer", section },
    { label: `Gfx ${prefix} Animation Time`, type: "Integer", section },
  ];
}

function soundBlock(prefix: string, section: string): FieldDef[] {
  return [
    { label: `${prefix} Sound Blob Name`, type: "String", section },
    { label: `${prefix} Sound Blob ID`, type: "String", section },
    { label: `${prefix} Sound Simultaneous`, type: "Integer", section },
    { label: "<Undefined>", type: "Integer", section },
  ];
}

const PROJECTILE_GFX: FieldDef[] = [
  ...gfxBlock("Fire", "Fire Graphics"),
  ...gfxBlock("Projectile", "Projectile Graphics"),
  ...gfxBlock("Shadow", "Shadow Graphics"),
  ...gfxBlock("Trail", "Trail Graphics"),
  ...gfxBlock("Explosion", "Explosion Graphics"),
];

const PROJECTILE_SOUNDS: FieldDef[] = [
  ...soundBlock("Firing", "Sounds"),
  ...soundBlock("Explosion", "Sounds"),
  ...soundBlock("Bounce", "Sounds"),
];

// ---------------------------------------------------------------------------
// Utility (class 13) — elements 31 onwards
// ---------------------------------------------------------------------------

const UTILITY_SPECIFIC: FieldDef[] = [
  { label: "Max Slotted", type: "Integer", section: "Utility" },
  { label: "Max Slotted Category Code", type: "Integer", section: "Utility" },
  { label: "Extra Capacity", type: "Integer", section: "Utility" },
  { label: "Recharge Rate", type: "Integer", section: "Utility" },
  { label: "Stealth Distance", type: "Integer", section: "Stealth & Cloak" },
  { label: "Cloak Distance", type: "Integer", section: "Stealth & Cloak" },
  { label: "AntiStealth Distance", type: "Integer", section: "Stealth & Cloak" },
  { label: "AntiCloak Distance", type: "Integer", section: "Stealth & Cloak" },
  { label: "AntiWarp Distance", type: "Integer", section: "Stealth & Cloak" },
  { label: "Stealth Distance Time", type: "Integer", section: "Stealth & Cloak" },
  { label: "Cloak Distance Time", type: "Integer", section: "Stealth & Cloak" },
  { label: "Vehicle Top Speed", type: "Integer", section: "Vehicle Modifiers" },
  { label: "Vehicle Hyper Top Speed", type: "Integer", section: "Vehicle Modifiers" },
  { label: "Vehicle Thrust", type: "Integer", section: "Vehicle Modifiers" },
  { label: "Vehicle Rotate", type: "Integer", section: "Vehicle Modifiers" },
  { label: "Soccer Throw Timer", type: "Integer", section: "Utility" },
  { label: "Start Mode", type: "Integer", section: "Utility" },
  { label: "Sound Activate Blob Name", type: "String", section: "Activate Sound" },
  { label: "Sound Activate Blob ID", type: "String", section: "Activate Sound" },
  { label: "Sound Activate ID", type: "Integer", section: "Activate Sound" },
  { label: "<Undefined>", type: "Integer", section: "Activate Sound" },
  { label: "Kinetic Ignore", type: "Integer", section: "Damage Resistance" },
  { label: "Kinetic Percent", type: "Integer", section: "Damage Resistance" },
  { label: "Explosive Ignore", type: "Integer", section: "Damage Resistance" },
  { label: "Explosive Percent", type: "Integer", section: "Damage Resistance" },
  { label: "Electronic Ignore", type: "Integer", section: "Damage Resistance" },
  { label: "Electronic Percent", type: "Integer", section: "Damage Resistance" },
  { label: "Psionic Ignore", type: "Integer", section: "Damage Resistance" },
  { label: "Psionic Percent", type: "Integer", section: "Damage Resistance" },
  { label: "Bypass Ignore", type: "Integer", section: "Damage Resistance" },
  { label: "Bypass Percent", type: "Integer", section: "Damage Resistance" },
  { label: "Energy Ignore", type: "Integer", section: "Damage Resistance" },
  { label: "Energy Percent", type: "Integer", section: "Damage Resistance" },
  // Elements 65-124 are <Undefined> in the docs — generate them
  ...Array.from({ length: 60 }, (_, i): FieldDef => ({
    label: "<Undefined>",
    type: "Integer",
    section: "Reserved",
  })),
  // Elements 125-137
  { label: "LOS Distance", type: "Integer", section: "Line of Sight" },
  { label: "LOS Angle", type: "Integer", section: "Line of Sight" },
  { label: "LOS XRay", type: "Integer", section: "Line of Sight" },
  { label: "LOS Distance 2", type: "Integer", section: "Line of Sight" },
  { label: "LOS Angle 2", type: "Integer", section: "Line of Sight" },
  { label: "Combat Awareness", type: "Integer", section: "Line of Sight" },
  { label: "Radar Prize Distance", type: "Integer", section: "Line of Sight" },
  { label: "Normal Weight", type: "Integer", section: "Movement" },
  { label: "Stop Weight", type: "Integer", section: "Movement" },
  { label: "Strafe Thrust", type: "Integer", section: "Movement" },
  { label: "Forward Thrust", type: "Integer", section: "Movement" },
  { label: "Reverse Thrust", type: "Integer", section: "Movement" },
  { label: "Soccer Catch Radius", type: "Integer", section: "Movement" },
];

// ---------------------------------------------------------------------------
// Multi Item (class 1) — elements 31 onwards
// ---------------------------------------------------------------------------

const MULTI_ITEM_SPECIFIC: FieldDef[] = [
  { label: "Cash", type: "Integer", section: "Multi Item Rewards" },
  { label: "Energy", type: "Integer", section: "Multi Item Rewards" },
  { label: "Health", type: "Integer", section: "Multi Item Rewards" },
  { label: "Repair", type: "Integer", section: "Multi Item Rewards" },
  { label: "Experience", type: "Integer", section: "Multi Item Rewards" },
  ...Array.from({ length: 17 }, (_, i): FieldDef => ({
    label: `Slot ${i}`,
    type: "Integer",
    section: "Multi Item Slots",
  })),
];

// ---------------------------------------------------------------------------
// Repair (class 11) — elements 93 onwards
// ---------------------------------------------------------------------------

const REPAIR_SPECIFIC: FieldDef[] = [
  { label: "Repair Type", type: "Integer", section: "Repair" },
  { label: "Repair Amount", type: "Integer", section: "Repair" },
  { label: "Repair Percentage", type: "Integer", section: "Repair" },
  { label: "Repair Time", type: "Integer", section: "Repair" },
  { label: "Repair Distance", type: "Integer", section: "Repair" },
  { label: "Repair Cooldown", type: "Integer", section: "Repair" },
  { label: "Repair Self", type: "Boolean", section: "Repair" },
  ...gfxBlock("Repair", "Repair Graphics"),
  { label: "Sound Repair Blob Name", type: "String", section: "Repair Sound" },
  { label: "Sound Repair Blob ID", type: "String", section: "Repair Sound" },
  { label: "Sound Repair Simultaneous", type: "Integer", section: "Repair Sound" },
  { label: "<Undefined>", type: "Integer", section: "Repair Sound" },
];

// ---------------------------------------------------------------------------
// Vehicle Maker (class 7) — element 93 onwards
// ---------------------------------------------------------------------------

const VEHICLE_MAKER_SPECIFIC: FieldDef[] = [
  { label: "Vehicle ID", type: "Integer", section: "Vehicle Maker" },
];

// ---------------------------------------------------------------------------
// Control (class 9) — elements 93 onwards
// ---------------------------------------------------------------------------

const CONTROL_SPECIFIC: FieldDef[] = [
  { label: "Control Distance", type: "Integer", section: "Control" },
  { label: "Control Time", type: "Integer", section: "Control" },
  ...gfxBlock("Effect", "Control Effect Graphics"),
  { label: "Sound Fire Blob Name", type: "String", section: "Control Sound" },
  { label: "Sound Fire Blob ID", type: "String", section: "Control Sound" },
  { label: "Sound Fire Simultaneous", type: "Integer", section: "Control Sound" },
  { label: "<Undefined>", type: "Integer", section: "Control Sound" },
];

// ---------------------------------------------------------------------------
// Item Maker (class 14) — elements 93 onwards
// ---------------------------------------------------------------------------

const ITEM_MAKER_SPECIFIC: FieldDef[] = [
  { label: "Item Maker Item ID", type: "String", section: "Item Maker" },
  { label: "Item Maker Quantity", type: "Integer", section: "Item Maker" },
];

// ---------------------------------------------------------------------------
// Warp (class 17) — elements 93 onwards
// ---------------------------------------------------------------------------

const WARP_SPECIFIC: FieldDef[] = [
  { label: "Warp Mode", type: "Integer", section: "Warp" },
  { label: "Warp Group", type: "Integer", section: "Warp" },
  { label: "<Undefined>", type: "Integer", section: "Warp" },
  { label: "Area Effect Radius", type: "Integer", section: "Warp" },
  { label: "Accuracy Radius", type: "Integer", section: "Warp" },
  { label: "Portal Time", type: "Integer", section: "Warp" },
  { label: "Allow Summon Ball Carrier", type: "Integer", section: "Warp" },
  { label: "Allow Summon Flag Carrier", type: "Integer", section: "Warp" },
  ...gfxBlock("Warp", "Warp Graphics"),
  { label: "Sound Warp Blob Name", type: "String", section: "Warp Sound" },
  { label: "Sound Warp Blob ID", type: "String", section: "Warp Sound" },
  { label: "Sound Warp Simultaneous", type: "Integer", section: "Warp Sound" },
  { label: "<Undefined>", type: "Integer", section: "Warp Sound" },
];

// ---------------------------------------------------------------------------
// Multi-Use Items (class 8) — elements 93 onwards
// ---------------------------------------------------------------------------

const MULTI_USE_FIRING_SOUND: FieldDef[] = [
  { label: "Firing Sound Blob Name", type: "String", section: "Firing Sound" },
  { label: "Firing Sound Blob ID", type: "String", section: "Firing Sound" },
  { label: "Firing Sound Simultaneous", type: "Integer", section: "Firing Sound" },
  { label: "<Undefined>", type: "Integer", section: "Firing Sound" },
];

// Multi-Use child entries are dynamic (up to 32, starting after element 97)
// Each child has 6 fields. We generate labels for a max of 32 children.
function multiUseChildren(maxChildren: number): FieldDef[] {
  const out: FieldDef[] = [];
  for (let i = 0; i < maxChildren; i++) {
    const n = i + 1;
    out.push(
      { label: `Child ${n} Item ID`, type: "Integer", section: `Child ${n}` },
      { label: `Child ${n} Delta X`, type: "Integer", section: `Child ${n}` },
      { label: `Child ${n} Delta Y`, type: "Integer", section: `Child ${n}` },
      { label: `Child ${n} Delta Z`, type: "Integer", section: `Child ${n}` },
      { label: `Child ${n} Delta Angle`, type: "Integer", section: `Child ${n}` },
      { label: `Child ${n} Multi-Link Mode`, type: "Integer", section: `Child ${n}` },
    );
  }
  return out;
}

// ---------------------------------------------------------------------------
// Upgrade (class 10/15) — elements 31 onwards
// ---------------------------------------------------------------------------

function upgradeSlots(): FieldDef[] {
  const out: FieldDef[] = [];
  for (let i = 1; i <= 16; i++) {
    out.push(
      { label: `Input Item ${i}`, type: "Integer", section: "Upgrade Slots" },
      { label: `Output Item ${i}`, type: "Integer", section: "Upgrade Slots" },
    );
  }
  return out;
}

// ---------------------------------------------------------------------------
// Skills (class 16) — elements 31 onwards
// ---------------------------------------------------------------------------

function skillSlots(): FieldDef[] {
  const out: FieldDef[] = [];
  for (let i = 1; i <= 16; i++) {
    out.push(
      { label: `Skill ${i} Logic`, type: "String", section: "Skill Slots" },
      { label: `Skill ${i} ID`, type: "Integer", section: "Skill Slots" },
    );
  }
  return out;
}

// ---------------------------------------------------------------------------
// Shared combat prefix: used by classes 6, 7, 8, 9, 11, 12, 14, 17
// ---------------------------------------------------------------------------

/** The common 62-field combat block shared by most weapon-like items (indices 31-92). */
const COMBAT_BLOCK: FieldDef[] = [
  ...AMMO_AND_ENERGY,
  ...FIRE_TIMING,
  ...ROUTING,
  ...RECOIL_PREFIRE,
  ...CASH_SOCCER,
];

// ---------------------------------------------------------------------------
// Assembled schemas keyed by item kind
// ---------------------------------------------------------------------------

/**
 * Full per-kind field definition arrays. The array index corresponds to
 * the 0-based rawFields[] position.
 *
 * For any index beyond the schema length, the UI falls back to `col N`.
 */
export const ITEM_SCHEMAS: Record<number, FieldDef[]> = {
  // Class 1 — Multi Item
  1: [...GENERAL, ...ICON_GFX, ...MULTI_ITEM_SPECIFIC],

  // Class 4 — Ammo (stops after icon graphics)
  4: [...GENERAL, ...ICON_GFX],

  // Class 6 — Projectile / Weapon
  6: [
    ...GENERAL,
    ...ICON_GFX,
    ...COMBAT_BLOCK,
    ...PROJECTILE_PHYSICS,
    ...EXPLOSION_RECOIL,
    ...PROJECTILE_LIMITS,
    ...ANTI_EFFECTS,
    ...PROJECTILE_DAMAGE,
    ...PROJECTILE_GFX,
    ...PROJECTILE_SOUNDS,
  ],

  // Class 7 — Vehicle Maker
  7: [...GENERAL, ...ICON_GFX, ...COMBAT_BLOCK, ...VEHICLE_MAKER_SPECIFIC],

  // Class 8 — Multi-Use Items
  8: [
    ...GENERAL,
    ...ICON_GFX,
    ...COMBAT_BLOCK,
    ...MULTI_USE_FIRING_SOUND,
    ...multiUseChildren(32),
  ],

  // Class 9 — Control (may appear in other zone files)
  9: [...GENERAL, ...ICON_GFX, ...COMBAT_BLOCK, ...CONTROL_SPECIFIC],

  // Class 10 — Upgrade (may appear in other zone files)
  10: [...GENERAL, ...ICON_GFX, ...upgradeSlots()],

  // Class 11 — Repair
  11: [...GENERAL, ...ICON_GFX, ...COMBAT_BLOCK, ...REPAIR_SPECIFIC],

  // Class 12 — Control (verified against ctfpl.itm data)
  12: [...GENERAL, ...ICON_GFX, ...COMBAT_BLOCK, ...CONTROL_SPECIFIC],

  // Class 13 — Utility / Armor
  13: [...GENERAL, ...ICON_GFX, ...UTILITY_SPECIFIC],

  // Class 14 — Item Maker
  14: [...GENERAL, ...ICON_GFX, ...COMBAT_BLOCK, ...ITEM_MAKER_SPECIFIC],

  // Class 15 — Upgrade (verified against ctfpl.itm data)
  15: [...GENERAL, ...ICON_GFX, ...upgradeSlots()],

  // Class 16 — Skills (verified against ctfpl.itm data)
  16: [...GENERAL, ...ICON_GFX, ...skillSlots()],

  // Class 17 — Warp
  17: [...GENERAL, ...ICON_GFX, ...COMBAT_BLOCK, ...WARP_SPECIFIC],
};

/**
 * Get the label for a specific column index of a given item kind.
 * Returns `undefined` when the schema doesn't cover that index.
 */
export function getFieldDef(kind: number, index: number): FieldDef | undefined {
  return ITEM_SCHEMAS[kind]?.[index];
}

/**
 * Get the label string for a column, falling back to `col {index}`.
 */
export function getFieldLabel(kind: number, index: number): string {
  const def = getFieldDef(kind, index);
  if (!def || def.label === "<Undefined>") return `col ${index}`;
  return def.label;
}

/**
 * Build an ordered list of unique section names for a given kind,
 * preserving the order they first appear in the schema.
 */
export function getSections(kind: number): string[] {
  const schema = ITEM_SCHEMAS[kind];
  if (!schema) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const f of schema) {
    if (!seen.has(f.section)) {
      seen.add(f.section);
      out.push(f.section);
    }
  }
  return out;
}
