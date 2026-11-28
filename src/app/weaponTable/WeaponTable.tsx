import {
  memo,
  type ReactNode,
  useMemo,
  useState,
  useEffect,
  isValidElement,
} from "react";
import * as ScrollArea from "@radix-ui/react-scroll-area";
import {
  Box,
  Typography,
  Button,
  Checkbox,
  FormControlLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider, TextField, MenuItem,
} from "@mui/material";
import type { SystemStyleObject, Theme } from "@mui/system";
import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import ArrowDropUpIcon from "@mui/icons-material/ArrowDropUp";
import { AttackPowerType } from "../../calculator/calculator.ts";
import type { Weapon, WeaponAttackResult } from "../../calculator/calculator.ts";
import type { SortBy } from "../../search/sortWeapons.ts";
import getWeaponTableColumns from "./getWeaponTableColumns.tsx";
import { InsightsTools, type InsightsToolsProps } from "./WeaponInsights.tsx";
import { metricDefinitions } from "./weaponInsights.ts";
import { defaultLayout, normalizeLayout, layoutKey, readStored, saveStored, orderByIds, moveId, emptyDamageColumn, applyFrozenGroups, affinityWinners, type LayoutPreferences, type SecondarySort } from "./tablePreferences.ts";
import { createShareURL } from "../shareSettings.ts";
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
}: {
  columnGroups: readonly WeaponTableColumnGroupDef[];
  row: WeaponTableRowData;
  winners?: ReadonlySet<SortBy>;
}) {
  return (
    <WeaponTableDataRow role="row">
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

const columnStorageKey =
  "err-calculator-hidden-columns-v3";
const legacyColumnStorageKey = "err-calculator-hidden-columns-v1";
const insightHiddenColumns=metricDefinitions.map(([key])=>"insightMetrics:"+key);
const defaultHiddenColumns = [...["str", "dex", "int", "fai", "arc"].map(
  attribute => "nextPointAR:" + attribute + "NextPointAR"
),...insightHiddenColumns];

function getColumnId(
  group: WeaponTableColumnGroupDef,
  column: WeaponTableColumnDef
): string {
  return group.key + ":" + column.key;
}

function getColumnLabel(
  column: WeaponTableColumnDef
): ReactNode {
  if (isValidElement<{
    title?: string;
    alt?: string;
    children?: ReactNode;
  }>(column.header)) {
    return column.header.props.title
      ?? column.header.props.alt
      ?? column.header.props.children
      ?? column.key;
  }

  return column.header ?? column.key;
}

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

interface ColumnPickerProps {
  layout: LayoutPreferences;
  onLayout(value:LayoutPreferences):void;
  secondarySort?: SecondarySort;
  onSecondarySort(value:SecondarySort|undefined):void;
  onApplyHidden(value:string[]):void;
  groups: readonly WeaponTableColumnGroupDef[];
  hidden: ReadonlySet<string>;
  onChange(ids: string[], hide: boolean): void;
  onReset(): void;
}

function ColumnPicker({
  groups,
  hidden,
  onChange,
  onReset,
  layout,onLayout,secondarySort,onSecondarySort,onApplyHidden,
}: ColumnPickerProps) {
  const [open, setOpen] = useState(false);
  const [query,setQuery]=useState("");
  const [presetName,setPresetName]=useState("");
  const [selectedPreset,setSelectedPreset]=useState("");
  const [presets,setPresets]=useState<Record<string,{hidden:string[];layout:LayoutPreferences}>>(()=>readStored("err-column-presets-v1",{}));
  const [shareLink,setShareLink]=useState("");
  useEffect(()=>saveStored("err-column-presets-v1",presets),[presets]);

  const optionalGroups = orderByIds(groups.filter(group=>group.key!=="name"),g=>g.key,layout.groupOrder).map(group=>({...group,columns:orderByIds(group.columns,c=>getColumnId(group,c),layout.order)}));
  const columnLabelText=(column:WeaponTableColumnDef)=>{const label=getColumnLabel(column);return typeof label==="string"||typeof label==="number"?String(label):column.key;};
  const needle=query.trim().toLowerCase();
  const displayedGroups=optionalGroups.map(g=>({...g,columns:g.columns.filter(c=>!needle||[g.key,g.header,c.key,columnLabelText(c)].some(v=>String(v??"").toLowerCase().includes(needle)))})).filter(g=>g.columns.length);
  const sortOptions=[...new Map(groups.flatMap(g=>g.columns.flatMap(c=>c.sortBy?[[c.sortBy, (g.header?g.header+": ":"")+columnLabelText(c)] as const]:[]))).entries()];

  const allIds = optionalGroups.flatMap(
    group => group.columns.map(
      column => getColumnId(group, column)
    )
  );

  const visibleCount = allIds.filter(
    id => !hidden.has(id)
  ).length;

  return (
    <>
      <Box
        display="flex"
        alignItems="center"
        flexWrap="wrap"
        gap={1}
      >
        <Button
          variant="outlined"
          size="small"
          onClick={() => setOpen(true)}
        >
          Customize Columns
        </Button>

        <Typography
          variant="caption"
          color="text.secondary"
        >
          {visibleCount} / {allIds.length} optional columns
        </Typography>
      </Box>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          Customize Weapon Columns
        </DialogTitle>

        <DialogContent dividers>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mb: 2 }}
          >
            Choose which columns appear in the weapon table. Your preferences are saved automatically.
          </Typography>

          <Box
            display="flex"
            flexWrap="wrap"
            gap={1}
            sx={{ mb: 2 }}
          >
            <Button
              size="small"
              variant="outlined"
              onClick={() => onChange(allIds, false)}
            >
              Show All
            </Button>

            <Button
              size="small"
              variant="outlined"
              onClick={() => onChange(allIds, true)}
            >
              Hide All Optional
            </Button>

            <Button
              size="small"
              onClick={onReset}
            >
              Reset Defaults
            </Button>
          </Box>

          <Box sx={{display:"grid",gap:1,mb:2}}>
            <TextField size="small" label="Find a column" value={query} onChange={e=>setQuery(e.target.value)}/>
            <Typography variant="subtitle2">Layout & comparison options</Typography>
            <Box sx={{display:"grid",gridTemplateColumns:{xs:"1fr",sm:"1fr 1fr"}}}>
              {([["compact","Compact display"],["stickyName","Freeze weapon name"],["stickyHeaders","Sticky table headers"],["hideEmpty","Hide empty damage columns"],["highlight","Highlight best affinity values"]] as const).map(([key,label])=><FormControlLabel key={key} label={label} control={<Checkbox size="small" checked={layout[key]} onChange={e=>onLayout({...layout,[key]:e.target.checked})}/>}/>)}
            </Box>
            <Box sx={{display:"flex",gap:1,flexWrap:"wrap"}}>
              <TextField select size="small" label="Secondary sort (tie-breaker)" value={secondarySort?.key??""} onChange={e=>onSecondarySort(e.target.value?{key:e.target.value as SortBy,reverse:secondarySort?.reverse??false}:undefined)} sx={{flex:1,minWidth:180}}><MenuItem value="">None</MenuItem>{sortOptions.map(([k,l])=><MenuItem key={k} value={k}>{l}</MenuItem>)}{secondarySort&&!sortOptions.some(([k])=>k===secondarySort.key)&&<MenuItem value={secondarySort.key}>{secondarySort.key} (not visible)</MenuItem>}</TextField>
              {secondarySort&&<FormControlLabel label="Reverse secondary" control={<Checkbox checked={secondarySort.reverse} onChange={e=>onSecondarySort({...secondarySort,reverse:e.target.checked})}/>}/>}
            </Box>
            <Typography variant="subtitle2">Saved column presets</Typography>
            <Box sx={{display:"flex",gap:1,flexWrap:"wrap"}}><TextField size="small" label="Preset name" value={presetName} onChange={e=>setPresetName(e.target.value)}/><Button size="small" onClick={()=>{const n=presetName.trim();if(n){setPresets(p=>({...p,[n]:{hidden:[...hidden],layout}}));setSelectedPreset(n);}}} disabled={!presetName.trim()}>Save current</Button></Box>
            <Box sx={{display:"flex",gap:1,flexWrap:"wrap"}}><TextField size="small" select label="Load preset" value={selectedPreset} onChange={e=>setSelectedPreset(e.target.value)} sx={{flex:1,minWidth:150}}><MenuItem value="">Select preset</MenuItem>{Object.keys(presets).map(n=><MenuItem key={n} value={n}>{n}</MenuItem>)}</TextField><Button size="small" disabled={!presets[selectedPreset]} onClick={()=>{const p=presets[selectedPreset];if(p){onApplyHidden(p.hidden);onLayout(normalizeLayout(p.layout));}}}>Load</Button><Button size="small" disabled={!presets[selectedPreset]} onClick={()=>{setPresets(p=>Object.fromEntries(Object.entries(p).filter(([n])=>n!==selectedPreset)));setSelectedPreset("");}}>Delete</Button></Box>
            <Box sx={{display:"flex",flexWrap:"wrap",gap:1}}>{[["Damage",["attack","scaling","requirements","nextPointAR"]],["Stagger",["misc","effectiveAttributes","insightMetrics"]],["Status",["statusEffects","scaling","requirements"]],["Defense",["guardCutRate","misc"]]].map(([label,groupKeys])=><Button size="small" variant="outlined" key={String(label)} onClick={()=>onApplyHidden(allIds.filter(id=>!(groupKeys as string[]).includes(id.split(":")[0])))}>{String(label)}</Button>)}</Box>
            <Box sx={{display:"flex",gap:1,flexWrap:"wrap"}}><Button size="small" onClick={()=>onLayout(defaultLayout)}>Reset layout</Button><Button size="small" onClick={()=>setShareLink(createShareURL())}>Share settings</Button></Box>
            {shareLink&&<Box sx={{display:"flex",gap:1}}><TextField size="small" fullWidth value={shareLink} label="Shareable URL" inputProps={{readOnly:true}} onFocus={e=>e.target.select()}/><Button size="small" onClick={()=>{void navigator.clipboard?.writeText(shareLink).catch((error)=>console.warn('Clipboard copy failed:', error));}}>Copy</Button></Box>}
            <Typography variant="caption">Move columns within a group or move whole groups with the arrows. Freeze selected columns to the left; the weapon name stays frozen while any other column is frozen.</Typography>
          </Box>
          {displayedGroups.map(group => {
            const ids = group.columns.map(
              column => getColumnId(group, column)
            );

            const allVisible = ids.every(
              id => !hidden.has(id)
            );

            const someVisible = ids.some(
              id => !hidden.has(id)
            );

            return (
              <Box key={group.key} sx={{ mb: 2 }}>
                <Divider sx={{ mb: 1 }} />
                <Box sx={{display:"flex",justifyContent:"flex-end"}}>{[-1,1].map(step=><Button key={step} size="small" title={step<0?"Move group left":"Move group right"} onClick={()=>onLayout({...layout,groupOrder:moveId(optionalGroups.map(g=>g.key),group.key,step)})}>{step<0?"←":"→"}</Button>)}</Box>
                <FormControlLabel
                  label={
                    <Typography fontWeight={600}>
                      {group.header ??
                        (group.key === "nameEnd"
                          ? "Trailing Weapon Name"
                          : group.key === "attack"
                            ? "Attack Power"
                            : group.key)}
                    </Typography>
                  }
                  control={
                    <Checkbox
                      checked={allVisible}
                      indeterminate={
                        someVisible && !allVisible
                      }
                      onChange={() =>
                        onChange(ids, allVisible)
                      }
                    />
                  }
                />

                <Box
                  display="grid"
                  sx={{
                    pl: 2,
                    gridTemplateColumns: {
                      xs: "1fr",
                      sm: "1fr 1fr",
                    },
                  }}
                >
                  {group.columns.map(column => {
                    const id = getColumnId(group, column);

                    return (
                      <Box key={id} sx={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:0.25}}>
                      <FormControlLabel
                        label={getColumnLabel(column)}
                        control={
                          <Checkbox
                            size="small"
                            checked={!hidden.has(id)}
                            onChange={event =>
                              onChange(
                                [id],
                                !event.target.checked
                              )
                            }
                          />
                        }
                      />
                      {[-1,1].map(step=><Button key={step} size="small" sx={{minWidth:24,p:0.25}} title={step<0?"Move column left":"Move column right"} onClick={()=>onLayout({...layout,order:optionalGroups.flatMap(g=>g.key===group.key?moveId(g.columns.map(c=>getColumnId(g,c)),id,step):g.columns.map(c=>getColumnId(g,c)))})}>{step<0?"←":"→"}</Button>)}
                      <Button size="small" sx={{minWidth:42,p:0.25}} onClick={()=>onLayout({...layout,frozen:layout.frozen.includes(id)?layout.frozen.filter(x=>x!==id):[...layout.frozen,id]})}>{layout.frozen.includes(id)?"Unfreeze":"Freeze"}</Button>
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            );
          })}
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setOpen(false)}>
            Done
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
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
    return applyFrozenGroups([...groups.filter(g=>g.key==="name"),...ordered],layout);
  }, [allColumnGroups, hiddenSet, layout, attackPowerTypes]);
  const highlighted=useMemo(()=>layout.highlight?affinityWinners(allFilteredRows,columnGroups):undefined,[layout.highlight,allFilteredRows,columnGroups]);

  function changeColumnVisibility(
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
  }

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
          onReset={() => setHiddenColumns([...defaultHiddenColumns])}
        />
        <InsightsTools rows={rowGroups.flatMap(group=>group.rows)} allFilteredRows={allFilteredRows} pinnedRows={pinnedRows} pinnedKeys={pinnedKeys} onPin={onPin} filters={filters} onFilters={onFilters}/>
        {Object.values(filters).some(v=>v!==undefined)&&<Button size="small" onClick={()=>onFilters({})}>Clear numeric filters</Button>}
        {showScalingEfficiency && <Typography variant="caption" component="div" sx={{ ml: { xs: 0, sm: "auto" } }}>
          Scaling: <Box component="span" sx={{ color: "success.main" }}>Efficient</Box> ·
          <Box component="span" sx={{ color: theme => theme.palette.mode === "dark" ? "#ffd54f" : "#846000" }}> Diminishing</Box> ·
          <Box component="span" sx={{ color: theme => theme.palette.mode === "dark" ? "#ffab40" : "#b34d00" }}> Severe</Box> ·
          <Box component="span" sx={{ color: "text.secondary" }}> Capped</Box>{showScalingTooltips ? " — hover over scaling for cap estimates." : ""}
        </Typography>}
      </Box>
      {regulationNotice}

    <ScalingEfficiencyContext.Provider value={{ colours: showScalingEfficiency, tooltips: showScalingTooltips }}>
    <ScrollArea.Root asChild type="auto">
      <WeaponTableBody role="table">
        <ScrollArea.Viewport style={{maxHeight:layout.stickyHeaders?"70vh":undefined,minWidth:0}}>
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
          {rowGroups.length > 0 ? (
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
          {footer != null && (
            <Box display="grid" sx={{ minHeight: "36px", px: "10px" }}>
              {footer}
            </Box>
          )}
          </Box>
        </ScrollArea.Viewport>
        {layout.stickyHeaders&&<ScrollArea.Scrollbar asChild orientation="vertical"><Scrollbar style={{width:10,height:"auto",flexDirection:"row"}}><ScrollArea.Thumb asChild><ScrollbarThumb/></ScrollArea.Thumb></Scrollbar></ScrollArea.Scrollbar>}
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
