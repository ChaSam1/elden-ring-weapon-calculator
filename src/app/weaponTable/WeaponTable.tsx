import { VirtualWeaponRows } from "./VirtualWeaponRows.tsx";
import { measureWork, recordWork } from "../performanceMetrics.ts";
import {
  memo,
  Profiler,
  type ReactNode,
  useMemo,
  useCallback,
  useState,
  useEffect,
} from "react";
import * as ScrollArea from "@radix-ui/react-scroll-area";
import {
  Box,
  Typography,
  Button,
} from "@mui/material";
import type { SystemStyleObject, Theme } from "@mui/system";
import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import ArrowDropUpIcon from "@mui/icons-material/ArrowDropUp";
import { AttackPowerType } from "../../calculator/calculator.ts";
import type { Weapon, WeaponAttackResult } from "../../calculator/calculator.ts";
import type { SortBy } from "../../search/sortWeapons.ts";
import getWeaponTableColumns from "./getWeaponTableColumns.tsx";
import { InsightsTools, type InsightsToolsProps } from "./WeaponToolsLauncher.tsx";
import { metricDefinitions } from "./weaponInsights.ts";
import { defaultLayout, normalizeLayout, layoutKey, readStored, saveStored, orderByIds, emptyDamageColumn, applyFrozenGroups, affinityWinners, columnId as getColumnId, type SecondarySort } from "./tablePreferences.ts";
import { ColumnPicker } from "./ColumnPicker.tsx";
import { ScalingEfficiencyContext } from "./tableRenderers.tsx";
import {
  Scrollbar,
  ScrollbarThumb,
  WeaponTableBody,
  WeaponTableColumn,
  WeaponTableColumnGroup,
  WeaponTableColumnGroupHeaderRow,
  WeaponTableColumnHeaderRow,
  WeaponTableDataRow,
  WeaponTableGroup,
  WeaponTableGroupHeaderRow,
} from "./tableStyledComponents.tsx";
import type { WeakRateType } from "../../calculator/weakRates.ts";

export type WeaponTableRowData = [Weapon, WeaponAttackResult];

export interface WeaponTableRowGroup {
  key: string;
  name?: string;
  rows: readonly WeaponTableRowData[];
}

export interface WeaponTableColumnDef {
  key: string;
  sortBy?: SortBy;
  header: ReactNode;
  render(row: WeaponTableRowData): ReactNode;
  sx?: SystemStyleObject<Theme> | ((theme: Theme) => SystemStyleObject<Theme>);
}

export interface WeaponTableColumnGroupDef {
  key: string;
  header?: string;
  columns: readonly WeaponTableColumnDef[];
  sx?: SystemStyleObject<Theme> | ((theme: Theme) => SystemStyleObject<Theme>);
}

interface Props extends Omit<InsightsToolsProps, "rows"> {
  secondarySort?: SecondarySort;
  onSecondarySort(value: SecondarySort | undefined):void;
  regulationVersionName: string;
  showScalingEfficiency: boolean;
  showScalingTooltips: boolean;
  regulationNotice?: ReactNode;

  rowGroups: readonly WeaponTableRowGroup[];
  placeholder?: ReactNode;
  footer?: ReactNode;
  sortBy: SortBy;
  reverse: boolean;

  /**
   * If true, include columns for each individual damage type as well as total attack power
   */
  splitDamage: boolean;

  /**
   * If true, the columns for each individual damage type will display in the format "base + scaling" just like in the games
   */
  showBaseDamage: boolean;

  /**
   * If true, include columns for each individual damage type for Spell Scaling
   */
  splitSpellScaling: boolean;

  /**
   * If true, show scaling as integers instead of S/A/B/C/D/E ranks
   */
  numericalScaling: boolean;

  /**
   * If true, table show a percentage indicating the % bonus from weapon scaling
   */
  showScalingAsPercent: boolean;

  /**
   * Attack power types that must be included as columns in the table
   */
  attackPowerTypes: ReadonlySet<AttackPowerType>;

  /**
   * Weak rate types that must be included as columns in the table
   */
  weakRateTypes: ReadonlySet<WeakRateType>;

  /**
   * Include spell scaling columns in the table
   */
  spellScaling: boolean;

  onSortByChanged(sortBy: SortBy): void;
  onReverseChanged(reverse: boolean): void;
}

/**
 * The row in the weapon table containing headers for each column
 */
const ColumnHeaderRow = memo(function ColumnHeaderRow({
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
              {column.header}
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
const DataRow = memo(function DataRow({
  columnGroups,
  row,
  winners,
  virtualIndex,
  virtualStripe,
}: {
  columnGroups: readonly WeaponTableColumnGroupDef[];
  row: WeaponTableRowData;
  winners?: ReadonlySet<SortBy>;
  virtualIndex?: number;
  virtualStripe?: boolean;
}) {
  return (
    <WeaponTableDataRow role="row" data-weapon-row="true" data-virtual-stripe={virtualStripe} aria-rowindex={virtualIndex === undefined ? undefined : virtualIndex + 3}>
      {columnGroups.map(({ key, sx, columns }) => (
        <WeaponTableColumnGroup key={key} sx={sx}>
          {columns.map((column) => (
            <WeaponTableColumn key={column.key} role="cell" sx={[column.sx??{},column.sortBy&&winners?.has(column.sortBy)?{boxShadow:"inset 0 -2px 0 #78a96e",bgcolor:"rgba(100,170,100,0.10)"}:{}]}>
              {column.render(row)}
            </WeaponTableColumn>
          ))}
        </WeaponTableColumnGroup>
      ))}
    </WeaponTableDataRow>
  );
});

// React Profiler reports render work in development/profiling builds, not layout or paint.
function profileTableRender(_id: string, _phase: string, actualDuration: number) {
  recordWork("table React render", actualDuration);
}

const columnStorageKey =
  "err-calculator-hidden-columns-v3";
const legacyColumnStorageKey = "err-calculator-hidden-columns-v1";
const insightHiddenColumns=metricDefinitions.map(([key])=>"insightMetrics:"+key);
const defaultHiddenColumns = [...["str", "dex", "int", "fai", "arc"].map(
  attribute => "nextPointAR:" + attribute + "NextPointAR"
),...insightHiddenColumns];

function loadHiddenColumns(): string[] {
  try {
    const current = window.localStorage.getItem(columnStorageKey);
    const previous=window.localStorage.getItem("err-calculator-hidden-columns-v2");
    const saved = JSON.parse(current ?? previous ?? window.localStorage.getItem(legacyColumnStorageKey) ?? "[]");
    const valid = Array.isArray(saved)
      ? saved.filter((value): value is string => typeof value === "string")
      : [];
    return current === null ? [...new Set([...valid, ...(previous===null?defaultHiddenColumns:insightHiddenColumns)])] : valid;
  } catch {
    return [...defaultHiddenColumns];
  }
}

function WeaponTable({
  allFilteredRows, pinnedRows, pinnedKeys, onPin, filters, onFilters, secondarySort, onSecondarySort,
  regulationVersionName,
  showScalingEfficiency,
  showScalingTooltips,
  regulationNotice,
  rowGroups,
  placeholder,
  footer,
  sortBy,
  reverse,
  splitDamage,
  showBaseDamage,
  splitSpellScaling,
  numericalScaling,
  showScalingAsPercent,
  attackPowerTypes,
  weakRateTypes,
  spellScaling,
  onSortByChanged,
  onReverseChanged,
}: Props) {
  const allColumnGroups = useMemo(
    () =>
      getWeaponTableColumns({
        regulationVersionName,
        splitDamage,
        showBaseDamage,
        splitSpellScaling,
        numericalScaling,
        showScalingAsPercent,
        attackPowerTypes,
        weakRateTypes,
        spellScaling,
      }),
    [regulationVersionName, splitDamage, showBaseDamage, splitSpellScaling, numericalScaling, showScalingAsPercent, attackPowerTypes, weakRateTypes, spellScaling],
  );

  const [layout,setLayout]=useState(()=>normalizeLayout(readStored(layoutKey,defaultLayout)));
  useEffect(()=>saveStored(layoutKey,layout),[layout]);
  const [hiddenColumns, setHiddenColumns] =
    useState<string[]>(loadHiddenColumns);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        columnStorageKey,
        JSON.stringify(hiddenColumns)
      );
    } catch {
      // Column selection still works if storage is unavailable.
    }
  }, [hiddenColumns]);

  const hiddenSet = useMemo(
    () => new Set(hiddenColumns),
    [hiddenColumns]
  );

  const rowCount = useMemo(() => rowGroups.reduce((n, group) => n + group.rows.length, 0), [rowGroups]);
  const virtualActive = layout.virtualRows && rowCount > 60 && typeof ResizeObserver !== "undefined";
  const columnGroups = useMemo<
    WeaponTableColumnGroupDef[]
  >(() => {
    const groups=allColumnGroups.flatMap(group => {
      // Keep the main weapon name visible.
      if (group.key === "name") return [group];

      const columns = orderByIds(group.columns.filter(column=>!hiddenSet.has(getColumnId(group,column))&&(!layout.hideEmpty||!emptyDamageColumn(group,column,attackPowerTypes))),column=>getColumnId(group,column),layout.order);

      // Remove empty groups.
      if (columns.length === 0) return [];

      // Preserve the original layout when nothing is hidden.
      if (columns.length === group.columns.length) {
        return [{...group,columns}];
      }

      const sx = group.sx;

      // Shrink groups when individual columns are hidden.
      if (
        sx &&
        typeof sx === "object" &&
        "width" in sx &&
        typeof sx.width === "number"
      ) {
        const width = Math.max(
          80,
          Math.round(
            27 + (sx.width - 27) *
            columns.length / group.columns.length
          )
        );

        return [{
          ...group,
          columns,
          sx: { ...sx, width },
        }];
      }

      return [{ ...group, columns }];
    });
    const ordered=orderByIds(groups.filter(g=>g.key!=="name"),g=>g.key,layout.groupOrder);
    const arranged = applyFrozenGroups([...groups.filter(g=>g.key==="name"),...ordered],layout);
    // Keep horizontal geometry independent of which data rows are currently mounted.
    if (!virtualActive) return arranged;
    return arranged.map(group => {
      const sx = group.sx;
      if (!sx || typeof sx !== "object") return group;
      const width = "width" in sx && typeof sx.width === "number" ? sx.width : "minWidth" in sx && typeof sx.minWidth === "number" ? sx.minWidth : undefined;
      if (width === undefined) return group;
      const flex = "position" in sx && sx.position === "sticky" ? `0 0 ${width}px` : group.key === "name" || group.key === "nameEnd" ? `1 0 ${width}px` : `0 0 ${width}px`;
      return { ...group, sx: { ...sx, width, minWidth: width, flex } };
    });
  }, [allColumnGroups, hiddenSet, layout, attackPowerTypes, virtualActive]);
  const displayedRows = useMemo(() => rowGroups.flatMap(group => group.rows), [rowGroups]);
  const highlighted = useMemo(
    () => layout.highlight ? measureWork("affinity highlighting", () => affinityWinners(allFilteredRows, columnGroups, displayedRows)) : undefined,
    [layout.highlight, allFilteredRows, columnGroups, displayedRows],
  );

  const changeColumnVisibility = useCallback(function changeColumnVisibility(
    ids: string[],
    hide: boolean
  ) {
    setHiddenColumns(previous => {
      const next = new Set(previous);

      for (const id of ids) {
        if (hide) next.add(id);
        else next.delete(id);
      }

      return [...next];
    });
  }, []);
  const resetColumns = useCallback(() => setHiddenColumns([...defaultHiddenColumns]), []);
  const scalingContext = useMemo(() => ({ colours: showScalingEfficiency, tooltips: showScalingTooltips }),
    [showScalingEfficiency, showScalingTooltips]);

  const renderVirtualRow = useCallback((row: WeaponTableRowData, index: number, stripe: boolean) => (
    <DataRow columnGroups={columnGroups} row={row} winners={highlighted?.get(row)} virtualIndex={index} virtualStripe={stripe}/>
  ), [columnGroups, highlighted]);
  const renderVirtualHeader = useCallback((name: string, index: number) => (
    <WeaponTableGroupHeaderRow role="row" aria-rowindex={index + 3}>
      <Typography component="span" variant="subtitle2" role="columnheader">{name}</Typography>
    </WeaponTableGroupHeaderRow>
  ), []);
  const virtualRowCount = virtualActive ? rowCount + rowGroups.filter(g => g.name != null).length + 2 : undefined;

  return (
    <>
      <Box display="flex" alignItems="center" flexWrap="wrap" gap={2}>
        <ColumnPicker
          groups={allColumnGroups}
          layout={layout} onLayout={setLayout}
          secondarySort={secondarySort} onSecondarySort={onSecondarySort}
          onApplyHidden={setHiddenColumns}
          hidden={hiddenSet}
          onChange={changeColumnVisibility}
          onReset={resetColumns}
        />
        <InsightsTools rows={displayedRows} allFilteredRows={allFilteredRows} pinnedRows={pinnedRows} pinnedKeys={pinnedKeys} onPin={onPin} filters={filters} onFilters={onFilters}/>
        {virtualActive && <Typography variant="caption" color="text.secondary">Virtual table · {rowCount.toLocaleString()} rows</Typography>}
        {Object.values(filters).some(v=>v!==undefined)&&<Button size="small" onClick={()=>onFilters({})}>Clear numeric filters</Button>}
        {showScalingEfficiency && <Typography variant="caption" component="div" sx={{ ml: { xs: 0, sm: "auto" } }}>
          Scaling: <Box component="span" sx={{ color: "success.main" }}>Efficient</Box> ·
          <Box component="span" sx={{ color: theme => theme.palette.mode === "dark" ? "#ffd54f" : "#846000" }}> Diminishing</Box> ·
          <Box component="span" sx={{ color: theme => theme.palette.mode === "dark" ? "#ffab40" : "#b34d00" }}> Severe</Box> ·
          <Box component="span" sx={{ color: "text.secondary" }}> Capped</Box>{showScalingTooltips ? " — hover over scaling for cap estimates." : ""}
        </Typography>}
      </Box>
      {regulationNotice}

    <ScalingEfficiencyContext.Provider value={scalingContext}>
    <ScrollArea.Root asChild type="auto">
      <WeaponTableBody role="table" aria-rowcount={virtualRowCount}>
        <ScrollArea.Viewport data-err-table-viewport="true" tabIndex={virtualActive ? 0 : undefined} aria-label={virtualActive ? "Scrollable weapon table" : undefined} style={{maxHeight:layout.stickyHeaders||virtualActive?"70vh":undefined,minWidth:0,overflowAnchor:virtualActive?"none":undefined}}>
          <Box sx={layout.compact?{"& [role=row]":{minHeight:28},"& [role=cell]":{fontSize:"0.78rem"}}:{}}>
          <Box sx={layout.stickyHeaders?{position:"sticky",top:0,zIndex:5,bgcolor:"background.paper"}:undefined}>
          <WeaponTableColumnGroupHeaderRow role="row">
            {columnGroups.map(({ key, sx, header }) => (
              <WeaponTableColumnGroup
                key={key}
                sx={[sx ?? {}, { alignItems: "center", justifyContent: "center" }]}
              >
                {header && (
                  <Typography component="span" variant="subtitle2" role="columnheader">
                    {header}
                  </Typography>
                )}
              </WeaponTableColumnGroup>
            ))}
          </WeaponTableColumnGroupHeaderRow>

          <ColumnHeaderRow
            columnGroups={columnGroups}
            sortBy={sortBy}
            reverse={reverse}
            onSortByChanged={onSortByChanged}
            onReverseChanged={onReverseChanged}
          />
          </Box>
          <Profiler id="weapon-table-rows" onRender={profileTableRender}>
          {virtualActive ? (
            <VirtualWeaponRows groups={rowGroups} compact={layout.compact} columnIdentity={columnGroups} renderRow={renderVirtualRow} renderHeader={renderVirtualHeader}/>
          ) : rowGroups.length > 0 ? (
            rowGroups.map(({ key, name, rows }) => (
              <WeaponTableGroup key={key} role="rowgroup">
                {name != null && (
                  <WeaponTableGroupHeaderRow role="row">
                    <Typography component="span" variant="subtitle2" role="columnheader">
                      {name}
                    </Typography>
                  </WeaponTableGroupHeaderRow>
                )}

                {rows.map((row) => (
                  <DataRow
                    key={`${row[0].weaponName},${row[0].affinityId},${row[0].variant ?? ""}`}
                    columnGroups={columnGroups}
                    row={row}
                    winners={highlighted?.get(row)}
                  />
                ))}
              </WeaponTableGroup>
            ))
          ) : (
            <Box display="grid" sx={{ minHeight: "480px", px: "10px", gap: 3 }}>
              {placeholder}
            </Box>
          )}
          </Profiler>
          {footer != null && (
            <Box display="grid" sx={{ minHeight: "36px", px: "10px" }}>
              {footer}
            </Box>
          )}
          </Box>
        </ScrollArea.Viewport>
        {(layout.stickyHeaders||virtualActive)&&<ScrollArea.Scrollbar asChild orientation="vertical"><Scrollbar style={{width:10,height:"auto",flexDirection:"row"}}><ScrollArea.Thumb asChild><ScrollbarThumb/></ScrollArea.Thumb></Scrollbar></ScrollArea.Scrollbar>}
        <ScrollArea.Scrollbar asChild orientation="horizontal">
          <Scrollbar>
            <ScrollArea.Thumb asChild>
              <ScrollbarThumb />
            </ScrollArea.Thumb>
          </Scrollbar>
        </ScrollArea.Scrollbar>
      </WeaponTableBody>
    </ScrollArea.Root>
    </ScalingEfficiencyContext.Provider>
    </>
  );
}

export default memo(WeaponTable);
