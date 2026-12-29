import { useHelpTitle, columnHelp } from "../controlHelp.ts";
import { memo, isValidElement, cloneElement } from "react";
import { Box } from "@mui/material";
import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import ArrowDropUpIcon from "@mui/icons-material/ArrowDropUp";
import type { SortBy } from "../../search/sortWeapons.ts";
import type { WeaponTableColumnDef, WeaponTableColumnGroupDef } from "./tableTypes.ts";
import { equalDataRows, type DataRowProps } from "./rowMemo.ts";
import {
  WeaponTableColumn,
  WeaponTableColumnGroup,
  WeaponTableColumnHeaderRow,
  WeaponTableDataRow,
} from "./tableStyledComponents.tsx";

/**
 * The row in the weapon table containing headers for each column
 */
export const ColumnHeaderRow = memo(function ColumnHeaderRow({
  columnGroups,
  sortBy,
  reverse,
  onSortByChanged,
  onReverseChanged,
}: {
  columnGroups: readonly WeaponTableColumnGroupDef[];
  sortBy: SortBy;
  reverse: boolean;
  onSortByChanged(sortBy: SortBy): void;
  onReverseChanged(reverse: boolean): void;
}) {
  const help = useHelpTitle();
  const onColumnClicked = (column: WeaponTableColumnDef) => {
    if (column.sortBy) {
      if (column.sortBy === sortBy) {
        onReverseChanged(!reverse);
      } else {
        onSortByChanged(column.sortBy);
        onReverseChanged(false);
      }
    }
  };

  return (
    <WeaponTableColumnHeaderRow role="row">
      {columnGroups.map(({ key, sx, columns }) => (
        <WeaponTableColumnGroup key={key} sx={sx}>
          {columns.map((column) => (
            <Box
              key={column.key}
              title={help(
                columnHelp(key, column.key) +
                  (column.sortBy ? " Click to sort; click again to reverse." : ""),
              )}
              display="grid"
              sx={[
                {
                  flex: "1 1 0",
                  gridTemplateRows: "24px 1fr",
                  alignItems: "start",
                  justifyContent: "center",
                  borderRadius: "9999px",
                  position: "relative",
                  pt: 1,
                },
                column.sortBy
                  ? {
                      cursor: "pointer",
                      userSelect: "none",
                      ":hover": { backgroundColor: "rgba(245, 189, 99, 0.08)" },
                    }
                  : {},
                column.sx ?? {},
              ]}
              tabIndex={0}
              role="columnheader"
              aria-sort={
                column.sortBy === sortBy ? (reverse ? "ascending" : "descending") : undefined
              }
              onClick={column.sortBy ? () => onColumnClicked(column) : undefined}
              onKeyDown={
                column.sortBy
                  ? (evt) => {
                      if (evt.key === " " || evt.key === "Enter") {
                        onColumnClicked(column);
                        evt.preventDefault();
                      }
                    }
                  : undefined
              }
            >
              {isValidElement<{ title?: string; alt?: string }>(column.header) &&
              column.header.props.title &&
              help(columnHelp(key, column.key))
                ? cloneElement(column.header, {
                    title: `${column.header.props.title} — ${columnHelp(key, column.key)}${
                      column.sortBy ? " Click to sort; click again to reverse." : ""
                    }`,
                  })
                : column.header}
              {column.sortBy === sortBy &&
                (reverse ? (
                  <ArrowDropUpIcon sx={{ justifySelf: "center" }} fontSize="small" />
                ) : (
                  <ArrowDropDownIcon sx={{ justifySelf: "center" }} fontSize="small" />
                ))}
            </Box>
          ))}
        </WeaponTableColumnGroup>
      ))}
    </WeaponTableColumnHeaderRow>
  );
});

/**
 * A row in the weapon table containing a single weapon
 */
export const DataRow = memo(function DataRow({
  columnGroups,
  row,
  winners,
  virtualIndex,
  virtualStripe,
}: DataRowProps) {
  return (
    <WeaponTableDataRow
      role="row"
      data-weapon-row="true"
      data-virtual-stripe={virtualStripe}
      aria-rowindex={virtualIndex === undefined ? undefined : virtualIndex + 3}
    >
      {columnGroups.map(({ key, sx, columns }) => (
        <WeaponTableColumnGroup key={key} sx={sx}>
          {columns.map((column) => {
            const highlight = column.sortBy !== undefined && winners?.has(column.sortBy);
            const className = highlight ? "err-table-winner" : undefined;
            // Ordinary cells share one CSS rule; custom sx (e.g. the name
            // column) retains the original styled-component path.
            if (column.sx == null) {
              return (
                <div
                  key={column.key}
                  role="cell"
                  className={highlight ? "err-table-cell err-table-winner" : "err-table-cell"}
                >
                  {column.render(row)}
                </div>
              );
            }
            return (
              <WeaponTableColumn key={column.key} role="cell" className={className} sx={column.sx}>
                {column.render(row)}
              </WeaponTableColumn>
            );
          })}
        </WeaponTableColumnGroup>
      ))}
    </WeaponTableDataRow>
  );
},
equalDataRows);
