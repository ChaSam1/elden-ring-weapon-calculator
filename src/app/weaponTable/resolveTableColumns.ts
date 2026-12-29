import type { AttackPowerType } from "../../calculator/calculator.ts";
import type { WeaponTableColumnGroupDef } from "./tableTypes.ts";
import {
  orderByIds,
  emptyDamageColumn,
  applyFrozenGroups,
  columnId as getColumnId,
  type LayoutPreferences,
} from "./tablePreferences.ts";

/** Resolve visible, ordered and frozen columns without touching React or storage. */
export function resolveTableColumns(
  allColumnGroups: readonly WeaponTableColumnGroupDef[],
  hiddenSet: ReadonlySet<string>,
  columnLayout: LayoutPreferences,
  attackPowerTypes: ReadonlySet<AttackPowerType>,
  virtualActive: boolean,
): WeaponTableColumnGroupDef[] {
  const groups = allColumnGroups.flatMap((group) => {
    // Keep the main weapon name visible.
    if (group.key === "name") return [group];

    const columns = orderByIds(
      group.columns.filter(
        (column) =>
          !hiddenSet.has(getColumnId(group, column)) &&
          (!columnLayout.hideEmpty || !emptyDamageColumn(group, column, attackPowerTypes)),
      ),
      (column) => getColumnId(group, column),
      columnLayout.order,
    );

    // Remove empty groups.
    if (columns.length === 0) return [];

    // Preserve the original layout when nothing is hidden.
    if (columns.length === group.columns.length) {
      return [{ ...group, columns }];
    }

    const sx = group.sx;

    // Shrink groups when individual columns are hidden.
    if (sx && typeof sx === "object" && "width" in sx && typeof sx.width === "number") {
      const width = Math.max(
        80,
        Math.round(27 + ((sx.width - 27) * columns.length) / group.columns.length),
      );

      return [
        {
          ...group,
          columns,
          sx: { ...sx, width },
        },
      ];
    }

    return [{ ...group, columns }];
  });
  const ordered = orderByIds(
    groups.filter((g) => g.key !== "name"),
    (g) => g.key,
    columnLayout.groupOrder,
  );
  const arranged = applyFrozenGroups(
    [...groups.filter((g) => g.key === "name"), ...ordered],
    columnLayout,
  );
  // Keep horizontal geometry independent of which data rows are currently mounted.
  if (!virtualActive) return arranged;
  return arranged.map((group) => {
    const sx = group.sx;
    if (!sx || typeof sx !== "object") return group;
    const width =
      "width" in sx && typeof sx.width === "number"
        ? sx.width
        : "minWidth" in sx && typeof sx.minWidth === "number"
        ? sx.minWidth
        : undefined;
    if (width === undefined) return group;
    const flex =
      "position" in sx && sx.position === "sticky"
        ? `0 0 ${width}px`
        : group.key === "name" || group.key === "nameEnd"
        ? `1 0 ${width}px`
        : `0 0 ${width}px`;
    return { ...group, sx: { ...sx, width, minWidth: width, flex } };
  });
}
