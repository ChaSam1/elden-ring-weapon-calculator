import { useHelpTitle, groupHelp } from "../controlHelp.ts";
import { writeSetting } from "../settingsValidation.ts";
import { VirtualWeaponRows } from "./VirtualWeaponRows.tsx";
import { ColumnHeaderRow, DataRow } from "./TableRows.tsx";
import { measureWork, recordWork } from "../performanceMetrics.ts";
import { memo, Profiler, type ReactNode, useMemo, useCallback, useState, useEffect } from "react";
import * as ScrollArea from "@radix-ui/react-scroll-area";
import { Box, Typography, Button } from "@mui/material";
import { AttackPowerType } from "../../calculator/calculator.ts";
import type { SortBy } from "../../search/sortWeapons.ts";
import getWeaponTableColumns from "./getWeaponTableColumns.tsx";
import { InsightsTools, type InsightsToolsProps } from "./WeaponToolsLauncher.tsx";
import { columnStorageKey, defaultHiddenColumns, loadHiddenColumns } from "./columnVisibility.ts";
import {
  defaultLayout,
  normalizeLayout,
  layoutKey,
  readStored,
  saveStored,
  affinityWinners,
  type SecondarySort,
} from "./tablePreferences.ts";
import { resolveTableColumns } from "./resolveTableColumns.ts";
import { ColumnPicker } from "./ColumnPicker.tsx";
import { ScalingEfficiencyContext } from "./tableRenderers.tsx";
import {
  Scrollbar,
  ScrollbarThumb,
  WeaponTableBody,
  WeaponTableColumnGroup,
  WeaponTableColumnGroupHeaderRow,
  WeaponTableGroup,
  WeaponTableGroupHeaderRow,
} from "./tableStyledComponents.tsx";
import type { WeakRateType } from "../../calculator/weakRates.ts";

import type { WeaponTableRowData, WeaponTableRowGroup } from "./tableTypes.ts";
export type {
  WeaponTableRowData,
  WeaponTableRowGroup,
  WeaponTableColumnDef,
  WeaponTableColumnGroupDef,
} from "./tableTypes.ts";

interface Props extends Omit<InsightsToolsProps, "rows"> {
  budgetMode?: boolean;
  secondarySort?: SecondarySort;
  onSecondarySort(value: SecondarySort | undefined): void;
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

// React Profiler reports render work in development/profiling builds, not layout or paint.
function profileTableRender(_id: string, _phase: string, actualDuration: number) {
  recordWork("table React render", actualDuration);
}

function WeaponTable({
  weaponCatalog,
  allFilteredRows,
  pinnedRows,
  pinnedKeys,
  onPin,
  filters,
  onFilters,
  secondarySort,
  onSecondarySort,
  optimizerContext,
  onApplyOptimized,
  onOptimizerInvestment,
  onUndoOptimization,
  canUndoOptimization,
  regulationVersionName,
  budgetMode = false,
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
  const help = useHelpTitle();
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
    [
      regulationVersionName,
      splitDamage,
      showBaseDamage,
      splitSpellScaling,
      numericalScaling,
      showScalingAsPercent,
      attackPowerTypes,
      weakRateTypes,
      spellScaling,
    ],
  );

  const [layout, setLayout] = useState(() => normalizeLayout(readStored(layoutKey, defaultLayout)));
  useEffect(() => saveStored(layoutKey, layout), [layout]);
  const [hiddenColumns, setHiddenColumns] = useState<string[]>(loadHiddenColumns);

  useEffect(() => {
    try {
      writeSetting(columnStorageKey, JSON.stringify(hiddenColumns));
    } catch {
      // Column selection still works if storage is unavailable.
    }
  }, [hiddenColumns]);

  const hiddenSet = useMemo(() => new Set(hiddenColumns), [hiddenColumns]);

  const rowCount = useMemo(
    () => rowGroups.reduce((n, group) => n + group.rows.length, 0),
    [rowGroups],
  );
  const virtualActive =
    layout.virtualRows && rowCount > 60 && typeof ResizeObserver !== "undefined";
  // Only geometry-affecting preferences should invalidate column definitions.
  const { compact, stickyName, hideEmpty, order, groupOrder, frozen } = layout;
  const columnLayout = useMemo(
    () => ({ ...defaultLayout, compact, stickyName, hideEmpty, order, groupOrder, frozen }),
    [compact, stickyName, hideEmpty, order, groupOrder, frozen],
  );
  const columnGroups = useMemo(
    () =>
      resolveTableColumns(
        allColumnGroups,
        hiddenSet,
        columnLayout,
        attackPowerTypes,
        virtualActive,
      ),
    [allColumnGroups, hiddenSet, columnLayout, attackPowerTypes, virtualActive],
  );
  const displayedRows = useMemo(() => rowGroups.flatMap((group) => group.rows), [rowGroups]);
  const highlighted = useMemo(
    () =>
      layout.highlight
        ? measureWork("affinity highlighting", () =>
            affinityWinners(allFilteredRows, columnGroups, displayedRows),
          )
        : undefined,
    [layout.highlight, allFilteredRows, columnGroups, displayedRows],
  );

  const changeColumnVisibility = useCallback(function changeColumnVisibility(
    ids: string[],
    hide: boolean,
  ) {
    setHiddenColumns((previous) => {
      const next = new Set(previous);

      for (const id of ids) {
        if (hide) next.add(id);
        else next.delete(id);
      }

      return [...next];
    });
  },
  []);
  const resetColumns = useCallback(() => setHiddenColumns([...defaultHiddenColumns]), []);
  const scalingContext = useMemo(
    () => ({ colours: showScalingEfficiency, tooltips: showScalingTooltips }),
    [showScalingEfficiency, showScalingTooltips],
  );

  const renderVirtualRow = useCallback(
    (row: WeaponTableRowData, index: number, stripe: boolean) => (
      <DataRow
        columnGroups={columnGroups}
        row={row}
        winners={highlighted?.get(row)}
        virtualIndex={index}
        virtualStripe={stripe}
      />
    ),
    [columnGroups, highlighted],
  );
  const renderVirtualHeader = useCallback(
    (name: string, index: number) => (
      <WeaponTableGroupHeaderRow role="row" aria-rowindex={index + 3}>
        <Typography component="span" variant="subtitle2" role="columnheader">
          {name}
        </Typography>
      </WeaponTableGroupHeaderRow>
    ),
    [],
  );
  const virtualRowCount = virtualActive
    ? rowCount + rowGroups.filter((g) => g.name != null).length + 2
    : undefined;

  return (
    <>
      <Box display="flex" alignItems="center" flexWrap="wrap" gap={2}>
        <ColumnPicker
          groups={allColumnGroups}
          layout={layout}
          onLayout={setLayout}
          secondarySort={secondarySort}
          onSecondarySort={onSecondarySort}
          onApplyHidden={setHiddenColumns}
          hidden={hiddenSet}
          onChange={changeColumnVisibility}
          onReset={resetColumns}
        />
        <InsightsTools
          weaponCatalog={weaponCatalog}
          optimizerContext={optimizerContext}
          onApplyOptimized={onApplyOptimized}
          onOptimizerInvestment={onOptimizerInvestment}
          onUndoOptimization={onUndoOptimization}
          canUndoOptimization={canUndoOptimization}
          rows={displayedRows}
          allFilteredRows={allFilteredRows}
          pinnedRows={pinnedRows}
          pinnedKeys={pinnedKeys}
          onPin={onPin}
          filters={filters}
          onFilters={onFilters}
        />
        {virtualActive && (
          <Typography variant="caption" color="text.secondary">
            Virtual table · {rowCount.toLocaleString()} rows
          </Typography>
        )}
        {Object.values(filters).some((v) => v !== undefined) && (
          <Button
            title={help("Remove all numeric limits while retaining other filters.")}
            size="small"
            onClick={() => onFilters({})}
          >
            Clear numeric filters
          </Button>
        )}
        {showScalingEfficiency && (
          <Typography
            variant="caption"
            component="div"
            sx={{ ml: { xs: 0, sm: "auto" }, display: "flex", flexWrap: "wrap", gap: 1 }}
          >
            <Box
              component="span"
              title={
                showScalingTooltips
                  ? "AR and casting use numerical gains per point. For status guidance, 0.5 effective buildup equals one return unit. Hover over weapon values for individual scaling details."
                  : undefined
              }
            >
              Scaling efficiency:
            </Box>
            <Box
              component="span"
              sx={{ color: "success.main" }}
              title={
                showScalingTooltips ? "Efficient: 2 or more return units per point." : undefined
              }
            >
              Efficient
            </Box>
            <Box
              component="span"
              sx={{ color: (theme) => (theme.palette.mode === "dark" ? "#ffd54f" : "#846000") }}
              title={
                showScalingTooltips
                  ? "Diminishing returns: at least 1 but less than 2 return units per point."
                  : undefined
              }
            >
              Diminishing
            </Box>
            <Box
              component="span"
              sx={{ color: (theme) => (theme.palette.mode === "dark" ? "#ffab40" : "#b34d00") }}
              title={
                showScalingTooltips
                  ? "Severe diminishing returns: positive gains below 1 return unit per point."
                  : undefined
              }
            >
              Severe diminishing
            </Box>
            <Box
              component="span"
              sx={{ color: "text.secondary" }}
              title={
                showScalingTooltips
                  ? budgetMode
                    ? "No improving legal plan found in the bounded search. This does not necessarily mean a hard cap."
                    : "Hard capped: no further positive scaling gains."
                  : undefined
              }
            >
              {budgetMode ? "No improvement" : "Capped"}
            </Box>
          </Typography>
        )}
      </Box>
      {regulationNotice}

      <ScalingEfficiencyContext.Provider value={scalingContext}>
        <ScrollArea.Root asChild type="auto">
          <WeaponTableBody role="table" aria-rowcount={virtualRowCount}>
            <ScrollArea.Viewport
              data-err-table-viewport="true"
              tabIndex={virtualActive ? 0 : undefined}
              aria-label={virtualActive ? "Scrollable weapon table" : undefined}
              style={{
                maxHeight: layout.stickyHeaders || virtualActive ? "70vh" : undefined,
                minWidth: 0,
                overflowAnchor: virtualActive ? "none" : undefined,
              }}
            >
              <Box
                sx={
                  layout.compact
                    ? {
                        "& [role=row]": { minHeight: 28 },
                        "& [role=cell]": { fontSize: "0.78rem" },
                      }
                    : {}
                }
              >
                <Box
                  sx={
                    layout.stickyHeaders
                      ? { position: "sticky", top: 0, zIndex: 5, bgcolor: "background.paper" }
                      : undefined
                  }
                >
                  <WeaponTableColumnGroupHeaderRow role="row">
                    {columnGroups.map(({ key, sx, header }) => (
                      <WeaponTableColumnGroup
                        key={key}
                        sx={[sx ?? {}, { alignItems: "center", justifyContent: "center" }]}
                      >
                        {header && (
                          <Typography
                            component="span"
                            variant="subtitle2"
                            role="columnheader"
                            title={help(groupHelp[key])}
                          >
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
                    <VirtualWeaponRows
                      groups={rowGroups}
                      compact={layout.compact}
                      columnIdentity={columnGroups}
                      renderRow={renderVirtualRow}
                      renderHeader={renderVirtualHeader}
                    />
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
                            key={`${row[0].weaponName},${row[0].affinityId},${
                              row[0].variant ?? ""
                            }`}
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
            {(layout.stickyHeaders || virtualActive) && (
              <ScrollArea.Scrollbar asChild orientation="vertical">
                <Scrollbar style={{ width: 10, height: "auto", flexDirection: "row" }}>
                  <ScrollArea.Thumb asChild>
                    <ScrollbarThumb />
                  </ScrollArea.Thumb>
                </Scrollbar>
              </ScrollArea.Scrollbar>
            )}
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
