import type { EncodedRegulationDataJson, EncodedWeaponJson } from "./regulationData.ts";

// Lossless versioned representation: each row refers to a shared list of keys.
// Different shapes preserve absent optional fields versus explicitly null fields.
export interface PackedRegulationDataJson extends Omit<EncodedRegulationDataJson, "weapons"> {
  weaponEncoding: "shape-rows-v1";
  weaponShapes: string[][];
  weapons: unknown[][];
}

export type RegulationDataJson = EncodedRegulationDataJson | PackedRegulationDataJson;

export function packRegulationData(data: EncodedRegulationDataJson): PackedRegulationDataJson {
  const weaponShapes: string[][] = [];
  const ids = new Map<string, number>();
  const weapons = data.weapons.map((weapon) => {
    // Match JSON.stringify: optional undefined values are not emitted.
    const entries = Object.entries(weapon).filter(([, value]) => value !== undefined);
    const keys = entries.map(([key]) => key);
    const signature = JSON.stringify(keys);
    let id = ids.get(signature);
    if (id === undefined) {
      id = weaponShapes.length;
      ids.set(signature, id);
      weaponShapes.push(keys);
    }
    return [id, ...entries.map(([, value]) => value)];
  });
  return { ...data, weaponEncoding: "shape-rows-v1", weaponShapes, weapons };
}

export function unpackRegulationData(data: RegulationDataJson): EncodedRegulationDataJson {
  if (!("weaponEncoding" in data)) return data;
  const { weaponEncoding, weaponShapes, weapons, ...rest } = data;
  if (
    weaponEncoding !== "shape-rows-v1" ||
    !Array.isArray(weaponShapes) ||
    !Array.isArray(weapons)
  ) {
    throw new Error("Unsupported regulation weapon encoding");
  }
  for (const shape of weaponShapes) {
    if (
      !Array.isArray(shape) ||
      shape.some((key) => typeof key !== "string") ||
      new Set(shape).size !== shape.length
    ) {
      throw new Error("Invalid regulation weapon shape");
    }
  }
  const decoded = weapons.map((row, index) => {
    if (!Array.isArray(row) || !Number.isInteger(row[0]) || typeof row[0] !== "number") {
      throw new Error(`Invalid regulation weapon row ${index}`);
    }
    const shape = weaponShapes[row[0]];
    if (!shape || row.length !== shape.length + 1) {
      throw new Error(`Invalid regulation weapon row shape ${index}`);
    }
    // fromEntries creates own data properties, including keys such as __proto__.
    return Object.fromEntries(
      shape.map((key, i) => [key, row[i + 1]]),
    ) as unknown as EncodedWeaponJson;
  });
  return { ...rest, weapons: decoded };
}

export function parseRegulationData(json: string): EncodedRegulationDataJson {
  return unpackRegulationData(JSON.parse(json) as RegulationDataJson);
}
