#!/usr/bin/env node
"use strict";
// Compare the previous database to the rebuilt one, ignoring only the new
// display metadata. Nothing is changed or written by this script.
const fs = require("node:fs"),
  assert = require("node:assert/strict");
const old = process.argv[2],
  next = process.argv[3] || "public/regulation-reforged-v2.3.11.5.js";
if (!old) {
  console.error(
    "Usage: node scripts/err-verify-physical-metadata.cjs <backup-database> [new-database]",
  );
  process.exit(1);
}
function load(file) {
  const d = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!("weaponEncoding" in d)) return d;
  assert.equal(d.weaponEncoding, "shape-rows-v1");
  const { weaponEncoding, weaponShapes, weapons, ...rest } = d;
  return {
    ...rest,
    weapons: weapons.map(([shape, ...values]) =>
      Object.fromEntries(weaponShapes[shape].map((k, i) => [k, values[i]])),
    ),
  };
}
try {
  const before = load(old),
    after = load(next),
    valid = new Set(["standard", "strike", "slash", "pierce"]);
  const known = after.weapons.filter((w) => Array.isArray(w.physicalAttackTypes));
  assert(
    known.length > 0,
    "No physical attack-type metadata was exported. Check WitchyBND/param definitions.",
  );
  for (const w of known)
    assert(
      w.physicalAttackTypes.every((t) => valid.has(t)) &&
        new Set(w.physicalAttackTypes).size === w.physicalAttackTypes.length,
      `Invalid metadata: ${w.name}`,
    );
  const strip = (d) => ({ ...d, weapons: d.weapons.map(({ physicalAttackTypes, ...w }) => w) });
  try {
    assert.deepEqual(strip(after), strip(before));
  } catch {
    throw Error(
      "Database changed beyond the new physical metadata. Do not deploy until the discrepancy is reviewed. Confirm the exact v2.3.11.5 input files.",
    );
  }
  const counts = Object.fromEntries(
    [...valid].map((t) => [t, known.filter((w) => w.physicalAttackTypes.includes(t)).length]),
  );
  console.log(
    `PASS: ${known.length}/${after.weapons.length} variants have known attack-type metadata; all previous regulation fields are unchanged.`,
  );
  console.table(
    Object.fromEntries(
      Object.entries(counts).map(([type, count]) => [
        type === "standard" ? "True (stored Standard flag)" : type,
        count,
      ]),
    ),
  );
  if (known.length !== after.weapons.length)
    console.warn("Unknown attack types are excluded when a physical-type filter is active.");
} catch (e) {
  console.error("FAIL:", e.message);
  process.exitCode = 1;
}
