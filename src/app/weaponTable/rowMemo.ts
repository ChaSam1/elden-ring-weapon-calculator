import type { SortBy } from "../../search/sortWeapons.ts";
import type { WeaponTableColumnGroupDef, WeaponTableRowData } from "./WeaponTable.tsx";

export interface DataRowProps {
  columnGroups: readonly WeaponTableColumnGroupDef[];
  row: WeaponTableRowData;
  winners?: ReadonlySet<SortBy>;
  virtualIndex?: number;
  virtualStripe?: boolean;
}

// Highlight sets are rebuilt after sorting/filtering. Equal membership means
// the same visual result, even when the Set object itself has changed.
export function equalWinnerSets(a?: ReadonlySet<SortBy>, b?: ReadonlySet<SortBy>): boolean {
  if (a === b) return true;
  if ((a?.size ?? 0) !== (b?.size ?? 0)) return false;
  if (!a?.size) return true;
  if (!b) return false;
  for (const value of a) if (!b.has(value)) return false;
  return true;
}

export function equalDataRows(a: DataRowProps, b: DataRowProps): boolean {
  return (
    a.columnGroups === b.columnGroups &&
    a.row === b.row &&
    a.virtualIndex === b.virtualIndex &&
    a.virtualStripe === b.virtualStripe &&
    equalWinnerSets(a.winners, b.winners)
  );
}
