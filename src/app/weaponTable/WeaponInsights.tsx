import { useHelpTitle } from "../controlHelp.ts";
import { memo, useId, useMemo, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  TextField,
  MenuItem,
  Tabs,
  Tab,
} from "@mui/material";
import { allStatusTypes, type AttackPowerType } from "../../calculator/calculator.ts";
import { damageTypeLabels } from "../uiUtils.ts";
import type { WeaponTableRowData } from "./tableTypes.ts";
import { AttributeOptimizer, type OptimizerToolsProps } from "./AttributeOptimizer.tsx";
import { MultiWeaponBuild, type MultiWeaponBuildDraft } from "./MultiWeaponBuild.tsx";
import type { Weapon } from "../../calculator/weapon.ts";
import { attackOptions } from "../../calculator/weaponBatch.ts";
import { singleWeaponSelection } from "./multiWeaponCatalog.ts";
import { WeaponAnalysis } from "./WeaponAnalysis.tsx";
import { Compare } from "./WeaponComparison.tsx";
import { weaponKey, exportWeaponRows, type NumericFilters } from "./weaponInsights.ts";
export interface InsightsToolsProps extends OptimizerToolsProps {
  weaponCatalog: readonly Weapon[];
  rows: readonly WeaponTableRowData[];
  allFilteredRows: readonly WeaponTableRowData[];
  pinnedRows: readonly WeaponTableRowData[];
  pinnedKeys: readonly string[];
  onPin: (id: string) => void;
  filters: NumericFilters;
  onFilters: (f: NumericFilters) => void;
}
export const InsightsDialog = memo(function InsightsDialog({
  weaponCatalog,
  rows,
  allFilteredRows,
  pinnedRows,
  pinnedKeys,
  onPin,
  filters,
  onFilters,
  optimizerContext,
  onApplyOptimized,
  onOptimizerInvestment,
  onUndoOptimization,
  canUndoOptimization,
  open,
  onClose,
}: InsightsToolsProps & { open: boolean; onClose: () => void }) {
  const help = useHelpTitle();
  const tabsId = useId();
  const [tab, setTab] = useState("analysis");
  const [selected, setSelected] = useState("");
  const [search, setSearch] = useState("");
  // The dialog controller survives close/tab changes; the worker and results do not.
  const [multiWeaponDraft, setMultiWeaponDraft] = useState<MultiWeaponBuildDraft>({
    entries: [],
    locked: [],
    minimumLocks: {},
  });
  // Analysis and comparison still work with displayed/pinned table rows.
  const choices = useMemo(() => {
    if (!open || (tab !== "analysis" && tab !== "compare")) return [];
    const needle = search.toLowerCase();
    return rows.filter(([w]) => w.name.toLowerCase().includes(needle));
  }, [open, tab, rows, search]);
  const row =
    open && (tab === "analysis" || tab === "compare")
      ? rows.find(([w]) => weaponKey(w) === selected) ??
        pinnedRows.find(([w]) => weaponKey(w) === selected) ??
        choices[0]
      : undefined;
  // The single optimizer owns a separate selection and searches the decoded catalog.
  const [optimizerSearch, setOptimizerSearch] = useState("");
  const [optimizerSelected, setOptimizerSelected] = useState("");
  const optimizerCatalog = useMemo(
    () => new Map(weaponCatalog.map((w) => [weaponKey(w), w])),
    [weaponCatalog],
  );
  const optimizerSelection = useMemo(
    () =>
      open && tab === "optimizer"
        ? singleWeaponSelection(optimizerCatalog, optimizerSelected, optimizerSearch)
        : undefined,
    [open, tab, optimizerCatalog, optimizerSelected, optimizerSearch],
  );
  const optimizerWeapon = optimizerSelection?.weapon;
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>Weapon Tools</DialogTitle>
      {open && (
        <DialogContent dividers>
          <Tabs
            value={tab}
            onChange={(_, value: string) => setTab(value)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            aria-label="Weapon tools"
            sx={{
              mb: 2,
              minHeight: 38,
              borderBottom: 1,
              borderColor: "divider",
              "& .MuiTabs-indicator": { backgroundColor: "#ffb452" },
              "& .MuiTab-root": {
                minHeight: 38,
                minWidth: 0,
                px: 1.5,
                py: 1,
                textTransform: "none",
                color: "text.secondary",
                "&.Mui-selected": { color: "#ffb452" },
                "&.Mui-focusVisible": { outline: "2px solid #f1d29d", outlineOffset: -2 },
              },
            }}
          >
            <Tab
              value="analysis"
              label="Analysis"
              id={tabsId + "-analysis"}
              aria-controls={tabsId + "-panel-analysis"}
              title={help("Inspect AR curves, cap estimates and attribute contributions.")}
            />
            <Tab
              value="optimizer"
              label="Optimizer"
              id={tabsId + "-optimizer"}
              aria-controls={tabsId + "-panel-optimizer"}
              title={help(
                "Find a legal attribute distribution within the selected budget and locks.",
              )}
            />
            <Tab
              value="multi"
              label="Shared build"
              id={tabsId + "-multi"}
              aria-controls={tabsId + "-panel-multi"}
              title={help("Optimize multiple weapon and affinity variants together.")}
            />
            <Tab
              value="compare"
              label="Compare"
              id={tabsId + "-compare"}
              aria-controls={tabsId + "-panel-compare"}
              title={help("Compare pinned weapons and manage favourites.")}
            />
            <Tab
              value="filters"
              label="Filters"
              id={tabsId + "-filters"}
              aria-controls={tabsId + "-panel-filters"}
              title={help("Filter matching weapons by numerical statistics.")}
            />
            <Tab
              value="export"
              label="Export"
              id={tabsId + "-export"}
              aria-controls={tabsId + "-panel-export"}
              title={help("Download weapon statistics as a CSV file.")}
            />
          </Tabs>
          {["analysis", "optimizer", "multi", "compare", "filters", "export"]
            .filter((value) => value !== tab)
            .map((value) => (
              <Box
                key={value}
                role="tabpanel"
                id={tabsId + "-panel-" + value}
                aria-labelledby={tabsId + "-" + value}
                hidden
              />
            ))}
          <Box
            role="tabpanel"
            id={tabsId + "-panel-" + tab}
            aria-labelledby={tabsId + "-" + tab}
            tabIndex={0}
          >
            {(tab === "analysis" || tab === "compare") && (
              <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 2 }}>
                <TextField
                  size="small"
                  label="Search displayed weapons"
                  title={help("Narrow the displayed weapon selector by name.")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <TextField
                  select
                  size="small"
                  label="Weapon"
                  title={help("Choose a weapon to analyze or pin for comparison.")}
                  value={row ? weaponKey(row[0]) : ""}
                  onChange={(e) => setSelected(e.target.value)}
                  sx={{ flex: 1, minWidth: 180 }}
                >
                  {[
                    ...new Map(
                      [...choices, ...pinnedRows, ...(row ? [row] : [])].map((r) => [
                        weaponKey(r[0]),
                        r,
                      ]),
                    ).values(),
                  ].map(([w, r]) => (
                    <MenuItem key={weaponKey(w)} value={weaponKey(w)}>
                      {w.name} +{r.upgradeLevel}
                    </MenuItem>
                  ))}
                </TextField>
                {row && (
                  <Button
                    variant="outlined"
                    size="small"
                    title={help(
                      "Pin or unpin this weapon for comparison; pins persist when filters change.",
                    )}
                    onClick={() => onPin(weaponKey(row[0]))}
                  >
                    {pinnedKeys.includes(weaponKey(row[0])) ? "Unpin" : "Pin"}
                  </Button>
                )}
              </Box>
            )}
            {tab === "optimizer" && optimizerSelection && (
              <Box sx={{ display: "grid", gap: 1, mb: 2 }}>
                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                  <TextField
                    size="small"
                    label="Search all weapons"
                    title={help(
                      "Search the full decoded weapon catalog, independent of main table filters.",
                    )}
                    value={optimizerSearch}
                    onChange={(e) => setOptimizerSearch(e.target.value)}
                  />
                  <TextField
                    select
                    size="small"
                    label="Weapon / affinity"
                    value={optimizerWeapon ? optimizerSelected : ""}
                    onChange={(e) => setOptimizerSelected(e.target.value)}
                    sx={{ flex: 1, minWidth: 180 }}
                  >
                    <MenuItem value="">Select weapon</MenuItem>
                    {optimizerSelection.choices.map(([id, w]) => (
                      <MenuItem key={id} value={id}>
                        {w.name} +{attackOptions(w, optimizerContext.scenario).upgradeLevel}
                      </MenuItem>
                    ))}
                  </TextField>
                  {optimizerWeapon && (
                    <Button
                      variant="outlined"
                      size="small"
                      title={help(
                        "Pin or unpin this weapon for comparison; pins persist when filters change.",
                      )}
                      onClick={() => onPin(optimizerSelected)}
                    >
                      {pinnedKeys.includes(optimizerSelected) ? "Unpin" : "Pin"}
                    </Button>
                  )}
                </Box>
                <Typography variant="caption">
                  Search all weapon and affinity variants, regardless of main table filters. Showing
                  up to 200 matches plus your current selection. Choose a weapon from the dropdown;
                  searching does not change the selected weapon.
                </Typography>
                {optimizerSelection.matchCount === 0 && (
                  <Typography variant="body2">
                    No catalog matches for this search.{" "}
                    {optimizerWeapon
                      ? "Your selected weapon is unchanged."
                      : "Try another weapon name."}
                  </Typography>
                )}
                {optimizerSelected && !optimizerWeapon && (
                  <Typography color="warning.main" variant="body2">
                    The previously selected weapon is missing from the loaded database. Choose
                    another weapon.
                  </Typography>
                )}
              </Box>
            )}
            {tab === "analysis" &&
              (row ? <WeaponAnalysis row={row} /> : <Typography>No weapon available.</Typography>)}
            {tab === "optimizer" &&
              (optimizerWeapon ? (
                <AttributeOptimizer
                  recommendations={{
                    catalog: weaponCatalog,
                    filteredRows: allFilteredRows,
                    pinnedKeys,
                    onPin,
                  }}
                  key={weaponKey(optimizerWeapon)}
                  weapon={optimizerWeapon}
                  optimizerContext={optimizerContext}
                  onApplyOptimized={onApplyOptimized}
                  onOptimizerInvestment={onOptimizerInvestment}
                  onUndoOptimization={onUndoOptimization}
                  canUndoOptimization={canUndoOptimization}
                />
              ) : (
                <Typography>
                  Choose a weapon and affinity from the full catalog to optimize.
                </Typography>
              ))}
            {tab === "multi" && (
              <MultiWeaponBuild
                recommendations={{
                  catalog: weaponCatalog,
                  filteredRows: allFilteredRows,
                  pinnedKeys,
                  onPin,
                }}
                draft={multiWeaponDraft}
                setDraft={setMultiWeaponDraft}
                weaponCatalog={weaponCatalog}
                optimizerContext={optimizerContext}
                onApplyOptimized={onApplyOptimized}
                onOptimizerInvestment={onOptimizerInvestment}
                onUndoOptimization={onUndoOptimization}
                canUndoOptimization={canUndoOptimization}
              />
            )}
            {tab === "compare" && <Compare rows={pinnedRows} onRemove={onPin} />}
            {tab === "filters" && (
              <Box sx={{ display: "grid", gap: 2 }}>
                <Typography variant="body2">
                  Filters apply to all matching weapons before sorting and the display limit. Blank
                  fields are disabled.
                </Typography>
                {(
                  [
                    ["minAR", "Minimum AR"],
                    ["maxWeight", "Maximum weight"],
                    ["minPoise", "Minimum effective poise"],
                    ["minCrit", "Minimum effective critical rating"],
                    ["maxStamina", "Maximum effective stamina cost (%)"],
                    ["minStatus", "Minimum status buildup"],
                  ] as const
                ).map(([key, label]) => (
                  <TextField
                    key={key}
                    size="small"
                    type="number"
                    label={label}
                    title={help(
                      `${label}: enter a limit to filter all matching weapons; leave blank to disable.`,
                    )}
                    value={filters[key] ?? ""}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      onFilters({
                        ...filters,
                        [key]: e.target.value === "" || !Number.isFinite(n) ? undefined : n,
                      });
                    }}
                  />
                ))}
                <TextField
                  select
                  size="small"
                  label="Status type"
                  title={help(
                    "Select which buildup the minimum status filter applies to; Any uses the largest buildup.",
                  )}
                  value={filters.statusType === undefined ? "any" : String(filters.statusType)}
                  onChange={(e) =>
                    onFilters({
                      ...filters,
                      statusType:
                        e.target.value === "any"
                          ? undefined
                          : (Number(e.target.value) as AttackPowerType),
                    })
                  }
                >
                  <MenuItem value="any">Any status</MenuItem>
                  {allStatusTypes.map((t) => (
                    <MenuItem key={t} value={String(t)}>
                      {damageTypeLabels.get(t) ?? String(t)}
                    </MenuItem>
                  ))}
                </TextField>
                <Button title={help("Remove all numeric filters.")} onClick={() => onFilters({})}>
                  Clear filters
                </Button>
              </Box>
            )}
            {tab === "export" && (
              <Box sx={{ display: "grid", gap: 2 }}>
                <Typography>
                  CSV export includes base and effective weapon statistics, damage types, statuses
                  and next-point gains. Exports unrounded values.
                </Typography>
                <Button
                  variant="outlined"
                  title={help("Download only the currently displayed rows as CSV.")}
                  onClick={() => exportWeaponRows(rows)}
                  disabled={!rows.length}
                >
                  Export displayed rows ({rows.length})
                </Button>
                <Button
                  variant="outlined"
                  title={help(
                    "Download every matching filtered row, including rows beyond the display limit.",
                  )}
                  onClick={() => exportWeaponRows(allFilteredRows)}
                  disabled={!allFilteredRows.length}
                >
                  Export all filtered rows ({allFilteredRows.length})
                </Button>
              </Box>
            )}
          </Box>
        </DialogContent>
      )}
      <DialogActions>
        <Button title={help("Close Weapon Tools and return to the table.")} onClick={onClose}>
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
});
