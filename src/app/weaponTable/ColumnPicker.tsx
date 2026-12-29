import { useHelpTitle, columnHelp } from "../controlHelp.ts";
import {
  normalizePresets,
  validPresetName,
  readJSON,
  type ColumnPresets,
} from "../settingsValidation.ts";
import { memo, type ReactNode, useState, useEffect, isValidElement, useMemo } from "react";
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
  Divider,
  TextField,
  MenuItem,
  Tabs,
  Tab,
  Tooltip,
  IconButton,
  Alert,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardIcon from "@mui/icons-material/ArrowForwardRounded";
import PushPinIcon from "@mui/icons-material/PushPin";
import PushPinOutlinedIcon from "@mui/icons-material/PushPinOutlined";
import type { SortBy } from "../../search/sortWeapons.ts";
import type { WeaponTableColumnDef, WeaponTableColumnGroupDef } from "./WeaponTable.tsx";
import {
  defaultLayout,
  normalizeLayout,
  saveStored,
  orderByIds,
  moveId,
  columnId as getColumnId,
  type LayoutPreferences,
  type SecondarySort,
} from "./tablePreferences.ts";
import { createShareURL } from "../shareSettings.ts";

const groupNames: Record<string, string> = {
  name: "Weapon name",
  nameEnd: "Trailing weapon name",
  attack: "Attack power",
  spellScaling: "Spell scaling",
  statusEffects: "Status effects",
  scaling: "Attribute scaling",
  insightMetrics: "Weapon efficiency & potential",
  nextPointAR: "Next-point AR gain",
  requirements: "Attributes required",
  misc: "Other properties",
  effectiveAttributes: "Effective weapon properties",
  weakRate: "Enemy type damage",
  guardCutRate: "Guard properties",
};
const metricNames: Record<string, string> = {
  arPerWeight: "AR per weight",
  poisePerWeight: "Poise per weight",
  arPerStamina: "Relative AR efficiency",
  poisePerStamina: "Relative poise efficiency",
  guardPerWeight: "Physical guard per weight",
  maxWeaponAR: "Maximum AR (all stats 99)",
  remainingWeaponAR: "Remaining AR potential",
  scalingSaturation: "Scaling saturation",
};
const layoutOptions = [
  ["compact", "Compact display", "Fit more statistics and rows on screen."],
  [
    "virtualRows",
    "Virtualize large tables",
    "Render only nearby rows; disable for full-page Find or printing.",
  ],
  ["stickyName", "Freeze weapon name", "Keep the weapon name visible during horizontal scrolling."],
  [
    "stickyHeaders",
    "Sticky table headers",
    "Keep column headings visible during vertical scrolling.",
  ],
  ["hideEmpty", "Hide empty damage columns", "Automatically hide unused damage and status types."],
  [
    "highlight",
    "Highlight best affinity values",
    "Mark the best values among matching filtered weapon affinities.",
  ],
] as const;
const quickPresets = [
  ["Damage", ["attack", "scaling", "requirements", "nextPointAR"]],
  ["Stagger", ["misc", "effectiveAttributes", "insightMetrics"]],
  ["Status", ["statusEffects", "scaling", "requirements"]],
  ["Defense", ["guardCutRate", "misc"]],
] as const;

function groupLabel(group: WeaponTableColumnGroupDef): string {
  return groupNames[group.key] ?? group.header ?? group.key;
}
function columnLabels(group: WeaponTableColumnGroupDef, column: WeaponTableColumnDef) {
  const header = column.header;
  const props = isValidElement<{ title?: string; alt?: string; children?: ReactNode }>(header)
    ? header.props
    : undefined;
  const raw = props?.title ?? props?.alt ?? props?.children ?? header;
  const description = typeof raw === "string" || typeof raw === "number" ? String(raw) : column.key;
  let label = description;
  if (group.key === "insightMetrics") label = metricNames[column.key] ?? label;
  if (group.key === "nextPointAR") label = label.replace(/^Next-point AR gain:\s*/i, "");
  if (group.key === "guardCutRate") {
    label = label.replace(/ Attack$/, " negation").replace(/ Buildup$/, " buildup negation");
  }
  return { label, description: group.key === "guardCutRate" ? label : description };
}

interface ColumnPickerProps {
  layout: LayoutPreferences;
  onLayout(value: LayoutPreferences): void;
  secondarySort?: SecondarySort;
  onSecondarySort(value: SecondarySort | undefined): void;
  onApplyHidden(value: string[]): void;
  groups: readonly WeaponTableColumnGroupDef[];
  hidden: ReadonlySet<string>;
  onChange(ids: string[], hide: boolean): void;
  onReset(): void;
}

export const ColumnPicker = memo(function ColumnPicker({
  groups,
  hidden,
  onChange,
  onReset,
  layout,
  onLayout,
  secondarySort,
  onSecondarySort,
  onApplyHidden,
}: ColumnPickerProps) {
  const help = useHelpTitle();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [category, setCategory] = useState("attack");
  const [query, setQuery] = useState("");
  const [presetName, setPresetName] = useState("");
  const [selectedPreset, setSelectedPreset] = useState("");
  const [presets, setPresets] = useState<ColumnPresets>(() =>
    normalizePresets(readJSON("err-column-presets-v1")),
  );
  const [shareLink, setShareLink] = useState("");
  const [shareError, setShareError] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => saveStored("err-column-presets-v1", presets), [presets]);

  const optionalGroups = useMemo(
    () =>
      orderByIds(
        groups.filter((g) => g.key !== "name"),
        (g) => g.key,
        layout.groupOrder,
      ).map((g) => ({
        ...g,
        columns: orderByIds(g.columns, (c) => getColumnId(g, c), layout.order),
      })),
    [groups, layout.groupOrder, layout.order],
  );
  const allIds = useMemo(
    () => optionalGroups.flatMap((g) => g.columns.map((c) => getColumnId(g, c))),
    [optionalGroups],
  );
  const visibleCount = allIds.filter((id) => !hidden.has(id)).length;
  const activeCategory = optionalGroups.some((g) => g.key === category)
    ? category
    : optionalGroups[0]?.key ?? "";
  const needle = query.trim().toLowerCase();
  const displayedGroups =
    open && tab === 0
      ? optionalGroups
          .filter((g) => needle || g.key === activeCategory)
          .map((g) => ({
            ...g,
            columns: g.columns.filter((c) => {
              const { label, description } = columnLabels(g, c);
              return (
                !needle ||
                [groupLabel(g), g.key, c.key, label, description].some((v) =>
                  v.toLowerCase().includes(needle),
                )
              );
            }),
          }))
          .filter((g) => g.columns.length)
      : [];
  const sortOptions =
    open && tab === 1
      ? [
          ...new Map(
            groups.flatMap((g) =>
              g.columns.flatMap((c) =>
                c.sortBy
                  ? [[c.sortBy, `${groupLabel(g)}: ${columnLabels(g, c).label}`] as const]
                  : [],
              ),
            ),
          ).entries(),
        ]
      : [];
  const selected = presets[selectedPreset];

  function openDialog() {
    setOpen(true);
    setTab(0);
    setQuery("");
    setShareLink("");
    setShareError("");
    setCopied(false);
  }
  function chooseCategory(key: string) {
    setCategory(key);
    setQuery("");
  }
  function moveGroup(key: string, step: number) {
    onLayout({
      ...layout,
      groupOrder: moveId(
        optionalGroups.map((g) => g.key),
        key,
        step,
      ),
    });
  }
  function moveColumn(groupKey: string, id: string, step: number) {
    onLayout({
      ...layout,
      order: optionalGroups.flatMap((g) => {
        const ids = g.columns.map((c) => getColumnId(g, c));
        return g.key === groupKey ? moveId(ids, id, step) : ids;
      }),
    });
  }
  function toggleFreeze(id: string) {
    onLayout({
      ...layout,
      frozen: layout.frozen.includes(id)
        ? layout.frozen.filter((x) => x !== id)
        : [...layout.frozen, id],
    });
  }
  function savePreset() {
    const name = presetName.trim();
    if (!validPresetName(name)) return;
    setPresets((p) => ({ ...p, [name]: { hidden: [...hidden], layout } }));
    setSelectedPreset(name);
  }
  function generateShareLink() {
    setCopied(false);
    try {
      setShareLink(createShareURL());
      setShareError("");
    } catch (error) {
      setShareLink("");
      setShareError(error instanceof Error ? error.message : "Unable to create share link.");
    }
  }
  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(shareLink);
      setCopied(true);
      setShareError("");
    } catch {
      setShareError("Unable to copy automatically. Select the URL and copy it manually.");
    }
  }

  return (
    <>
      <Box display="flex" alignItems="center" flexWrap="wrap" gap={1}>
        <Button
          title={help(
            "Choose visible columns, change column order, freeze columns, configure layout, save presets and share settings.",
          )}
          variant="outlined"
          size="small"
          onClick={openDialog}
        >
          Customize Columns
        </Button>
        <Typography variant="caption" color="text.secondary">
          {visibleCount} / {allIds.length} optional columns
        </Typography>
      </Box>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="md"
        aria-labelledby="err-column-picker-title"
        PaperProps={{
          sx: {
            m: { xs: 1, sm: 4 },
            width: { xs: "calc(100% - 16px)", sm: "calc(100% - 64px)" },
            maxHeight: "90vh",
          },
        }}
      >
        <DialogTitle id="err-column-picker-title" sx={{ pb: 1 }}>
          <Typography component="span" variant="h6">
            Customize weapon columns
          </Typography>
          <Typography
            component="span"
            display="block"
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.5 }}
          >
            Choose what appears in your table. Changes are saved automatically.
          </Typography>
        </DialogTitle>
        <Tabs
          value={tab}
          onChange={(_, value: number) => setTab(value)}
          variant="scrollable"
          scrollButtons="auto"
          aria-label="Column customization sections"
          sx={{ px: { xs: 1, sm: 3 }, flexShrink: 0 }}
        >
          <Tab
            label="Columns"
            title={help("Choose visible statistics and their order.")}
            id="err-columns-tab"
            aria-controls="err-columns-panel"
          />
          <Tab
            label="Layout"
            title={help("Change the table layout, performance and sorting options.")}
            id="err-layout-tab"
            aria-controls="err-layout-panel"
          />
          <Tab
            label="Presets & sharing"
            title={help("Save reusable column layouts and share calculator settings.")}
            id="err-presets-tab"
            aria-controls="err-presets-panel"
          />
        </Tabs>
        {open && (
          <DialogContent dividers sx={{ p: { xs: 1.5, sm: 3 }, minHeight: { sm: 390 } }}>
            {tab === 0 && (
              <Box role="tabpanel" id="err-columns-panel" aria-labelledby="err-columns-tab">
                <Box
                  sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1, mb: 2 }}
                >
                  <TextField
                    size="small"
                    label="Search all columns"
                    title={help("Search all column categories by name.")}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    sx={{ flex: "1 1 180px" }}
                  />
                  {query && (
                    <Button
                      size="small"
                      title={help("Clear the column search.")}
                      onClick={() => setQuery("")}
                    >
                      Clear search
                    </Button>
                  )}
                  <Button
                    size="small"
                    variant="outlined"
                    title={help("Show every optional column.")}
                    onClick={() => onChange(allIds, false)}
                  >
                    Show all
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    title={help("Hide optional columns while keeping the main weapon name.")}
                    onClick={() => onChange(allIds, true)}
                  >
                    Hide all
                  </Button>
                  <Button
                    size="small"
                    title={help("Restore default column visibility.")}
                    onClick={onReset}
                  >
                    Reset defaults
                  </Button>
                </Box>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "minmax(0,1fr)", sm: "210px minmax(0,1fr)" },
                    gap: 2,
                  }}
                >
                  <Box component="nav" aria-label="Column categories" sx={{ minWidth: 0 }}>
                    <Box sx={{ display: { xs: "block", sm: "none" }, mb: 1 }}>
                      <TextField
                        select
                        fullWidth
                        size="small"
                        label="Category"
                        title={help("Choose the category of columns to customize.")}
                        value={activeCategory}
                        onChange={(e) => chooseCategory(e.target.value)}
                      >
                        {optionalGroups.map((g) => (
                          <MenuItem key={g.key} value={g.key}>
                            {groupLabel(g)}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Box>
                    <Box
                      sx={{
                        display: { xs: "none", sm: "flex" },
                        flexDirection: "column",
                        gap: 0.5,
                        borderRight: 1,
                        borderColor: "divider",
                        pr: 1.5,
                      }}
                    >
                      <Typography variant="overline" color="text.secondary" sx={{ px: 1 }}>
                        Categories
                      </Typography>
                      {optionalGroups.map((g, index) => {
                        const count = g.columns.filter(
                          (c) => !hidden.has(getColumnId(g, c)),
                        ).length;
                        const active = !needle && g.key === activeCategory;
                        return (
                          <Button
                            key={g.key}
                            color={active ? "primary" : "inherit"}
                            variant={active ? "outlined" : "text"}
                            aria-pressed={active}
                            onClick={() => chooseCategory(g.key)}
                            sx={{
                              justifyContent: "space-between",
                              textAlign: "left",
                              textTransform: "none",
                              gap: 1,
                              px: 1,
                              py: 0.8,
                              minWidth: 0,
                            }}
                          >
                            <Box component="span" sx={{ minWidth: 0, lineHeight: 1.35 }}>
                              <Typography
                                component="span"
                                variant="caption"
                                color="text.secondary"
                                sx={{ mr: 0.75 }}
                              >
                                {index + 1}.
                              </Typography>
                              {groupLabel(g)}
                            </Box>
                            <Typography
                              component="span"
                              variant="caption"
                              color="text.secondary"
                              sx={{ flexShrink: 0 }}
                            >
                              {count}/{g.columns.length}
                            </Typography>
                          </Button>
                        );
                      })}
                    </Box>
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    {needle && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                        {displayedGroups.reduce((n, g) => n + g.columns.length, 0)} matching columns
                        across all categories
                      </Typography>
                    )}
                    {!displayedGroups.length && (
                      <Typography color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
                        No matching columns.
                      </Typography>
                    )}
                    {displayedGroups.map((g) => {
                      const fullGroup = optionalGroups.find((x) => x.key === g.key) ?? g;
                      const ids = fullGroup.columns.map((c) => getColumnId(fullGroup, c));
                      const count = ids.filter((id) => !hidden.has(id)).length;
                      const groupIndex = optionalGroups.findIndex((x) => x.key === g.key);
                      return (
                        <Box
                          key={g.key}
                          sx={{
                            border: 1,
                            borderColor: "divider",
                            borderRadius: 1,
                            overflow: "hidden",
                            mb: 2,
                          }}
                        >
                          <Box
                            sx={{
                              px: 1.5,
                              py: 1.25,
                              bgcolor: "action.hover",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: 1,
                            }}
                          >
                            <Box sx={{ minWidth: 0 }}>
                              <Typography variant="subtitle1" fontWeight={600}>
                                {groupLabel(g)}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {count} of {ids.length} visible · Group {groupIndex + 1}
                              </Typography>
                            </Box>
                            <Box
                              sx={{
                                display: "flex",
                                alignItems: "center",
                                flexShrink: 0,
                                gap: 0.25,
                              }}
                            >
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{ display: { xs: "none", md: "block" } }}
                              >
                                Group order
                              </Typography>
                              <Tooltip title="Move group earlier">
                                <span>
                                  <IconButton
                                    size="small"
                                    color="primary"
                                    aria-label={`Move ${groupLabel(g)} group earlier`}
                                    disabled={groupIndex === 0}
                                    onClick={() => moveGroup(g.key, -1)}
                                  >
                                    <ArrowBackIcon fontSize="small" />
                                  </IconButton>
                                </span>
                              </Tooltip>
                              <Tooltip title="Move group later">
                                <span>
                                  <IconButton
                                    size="small"
                                    color="primary"
                                    aria-label={`Move ${groupLabel(g)} group later`}
                                    disabled={groupIndex === optionalGroups.length - 1}
                                    onClick={() => moveGroup(g.key, 1)}
                                  >
                                    <ArrowForwardIcon fontSize="small" />
                                  </IconButton>
                                </span>
                              </Tooltip>
                            </Box>
                          </Box>
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              px: 1,
                              py: 0.25,
                              borderBottom: 1,
                              borderColor: "divider",
                            }}
                          >
                            <FormControlLabel
                              title={help("Show or hide all columns in this category.")}
                              sx={{ m: 0 }}
                              label={<Typography variant="body2">Show entire category</Typography>}
                              control={
                                <Checkbox
                                  size="small"
                                  checked={count === ids.length}
                                  indeterminate={count > 0 && count < ids.length}
                                  onChange={() => onChange(ids, count === ids.length)}
                                />
                              }
                            />
                          </Box>
                          <Box
                            sx={{
                              display: "grid",
                              gridTemplateColumns: "minmax(0,1fr) 68px 44px",
                              alignItems: "center",
                              px: 1.25,
                              py: 0.75,
                              bgcolor: "action.hover",
                              borderBottom: 1,
                              borderColor: "divider",
                            }}
                          >
                            <Typography variant="caption" color="text.secondary">
                              Visible / Column
                            </Typography>
                            <Typography variant="caption" color="text.secondary" align="center">
                              Order
                            </Typography>
                            <Typography variant="caption" color="text.secondary" align="center">
                              Freeze
                            </Typography>
                          </Box>
                          {g.columns.map((c, index) => {
                            const id = getColumnId(g, c);
                            const { label, description } = columnLabels(g, c);
                            const position = ids.indexOf(id);
                            const frozen = layout.frozen.includes(id);
                            return (
                              <Box
                                key={id}
                                sx={{
                                  display: "grid",
                                  gridTemplateColumns: "minmax(0,1fr) 68px 44px",
                                  alignItems: "center",
                                  px: 1,
                                  minHeight: 46,
                                  borderBottom: index < g.columns.length - 1 ? 1 : 0,
                                  borderColor: "divider",
                                  "&:hover": { bgcolor: "action.hover" },
                                }}
                              >
                                <FormControlLabel
                                  sx={{
                                    m: 0,
                                    minWidth: 0,
                                    py: 0.25,
                                    "& .MuiFormControlLabel-label": { minWidth: 0 },
                                  }}
                                  label={
                                    <Typography
                                      variant="body2"
                                      title={
                                        help(
                                          columnHelp(g.key, c.key) + " Check to show this column.",
                                        ) ?? description
                                      }
                                      sx={{ overflowWrap: "anywhere" }}
                                    >
                                      {label}
                                    </Typography>
                                  }
                                  control={
                                    <Checkbox
                                      size="small"
                                      checked={!hidden.has(id)}
                                      onChange={(e) => onChange([id], !e.target.checked)}
                                    />
                                  }
                                />
                                <Box sx={{ display: "flex", justifyContent: "center" }}>
                                  <Tooltip title="Move column earlier">
                                    <span>
                                      <IconButton
                                        size="small"
                                        color="primary"
                                        aria-label={`Move ${label} earlier`}
                                        disabled={position === 0}
                                        onClick={() => moveColumn(g.key, id, -1)}
                                      >
                                        <ArrowBackIcon fontSize="small" />
                                      </IconButton>
                                    </span>
                                  </Tooltip>
                                  <Tooltip title="Move column later">
                                    <span>
                                      <IconButton
                                        size="small"
                                        color="primary"
                                        aria-label={`Move ${label} later`}
                                        disabled={position === ids.length - 1}
                                        onClick={() => moveColumn(g.key, id, 1)}
                                      >
                                        <ArrowForwardIcon fontSize="small" />
                                      </IconButton>
                                    </span>
                                  </Tooltip>
                                </Box>
                                <Box sx={{ display: "flex", justifyContent: "center" }}>
                                  <Tooltip title={frozen ? "Unfreeze column" : "Freeze column"}>
                                    <IconButton
                                      size="small"
                                      color={frozen ? "primary" : "default"}
                                      aria-label={`${frozen ? "Unfreeze" : "Freeze"} ${label}`}
                                      aria-pressed={frozen}
                                      onClick={() => toggleFreeze(id)}
                                    >
                                      {frozen ? (
                                        <PushPinIcon fontSize="small" />
                                      ) : (
                                        <PushPinOutlinedIcon fontSize="small" />
                                      )}
                                    </IconButton>
                                  </Tooltip>
                                </Box>
                              </Box>
                            );
                          })}
                        </Box>
                      );
                    })}
                    <Typography variant="caption" color="text.secondary">
                      Arrows move columns within their category. Frozen columns move to the left
                      with the weapon name.
                    </Typography>
                  </Box>
                </Box>
              </Box>
            )}
            {tab === 1 && (
              <Box
                role="tabpanel"
                id="err-layout-panel"
                aria-labelledby="err-layout-tab"
                sx={{ display: "grid", gap: 2 }}
              >
                <Typography variant="subtitle1" fontWeight={600}>
                  Table display
                </Typography>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                    gap: 1.5,
                  }}
                >
                  {layoutOptions.map(([key, label, description]) => (
                    <Box
                      key={key}
                      sx={{ border: 1, borderColor: "divider", borderRadius: 1, p: 1 }}
                    >
                      <FormControlLabel
                        title={help(description)}
                        sx={{ m: 0, alignItems: "flex-start" }}
                        control={
                          <Checkbox
                            size="small"
                            checked={layout[key]}
                            onChange={(e) => onLayout({ ...layout, [key]: e.target.checked })}
                          />
                        }
                        label={
                          <Box sx={{ pt: 0.65 }}>
                            <Typography variant="body2" fontWeight={600}>
                              {label}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block">
                              {description}
                            </Typography>
                          </Box>
                        }
                      />
                    </Box>
                  ))}
                </Box>
                <Divider />
                <Typography variant="subtitle1" fontWeight={600}>
                  Sorting
                </Typography>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                  <TextField
                    select
                    size="small"
                    label="Secondary sort (tie-breaker)"
                    title={help("Break ties in the primary sort using another statistic.")}
                    value={secondarySort?.key ?? ""}
                    onChange={(e) =>
                      onSecondarySort(
                        e.target.value
                          ? {
                              key: e.target.value as SortBy,
                              reverse: secondarySort?.reverse ?? false,
                            }
                          : undefined,
                      )
                    }
                    sx={{ flex: "1 1 220px" }}
                  >
                    <MenuItem value="">None</MenuItem>
                    {sortOptions.map(([key, label]) => (
                      <MenuItem key={key} value={key}>
                        {label}
                      </MenuItem>
                    ))}
                    {secondarySort && !sortOptions.some(([key]) => key === secondarySort.key) && (
                      <MenuItem value={secondarySort.key}>
                        {secondarySort.key} (not visible)
                      </MenuItem>
                    )}
                  </TextField>
                  {secondarySort && (
                    <FormControlLabel
                      title={help("Reverse the direction of the secondary sort only.")}
                      label="Reverse secondary"
                      control={
                        <Checkbox
                          checked={secondarySort.reverse}
                          onChange={(e) =>
                            onSecondarySort({ ...secondarySort, reverse: e.target.checked })
                          }
                        />
                      }
                    />
                  )}
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                  <Button
                    variant="outlined"
                    size="small"
                    title={help("Restore default layout, column ordering and freezing.")}
                    onClick={() => onLayout(defaultLayout)}
                  >
                    Reset layout
                  </Button>
                  <Typography variant="caption" color="text.secondary">
                    Restores display options, column order and frozen columns.
                  </Typography>
                </Box>
              </Box>
            )}
            {tab === 2 && (
              <Box
                role="tabpanel"
                id="err-presets-panel"
                aria-labelledby="err-presets-tab"
                sx={{ display: "grid", gap: 2 }}
              >
                <Box>
                  <Typography variant="subtitle1" fontWeight={600}>
                    Quick presets
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Change the visible columns for a particular comparison.
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                  {quickPresets.map(([label, keys]) => (
                    <Button
                      key={label}
                      title={help(
                        `Show the ${label} preset columns without changing character attributes.`,
                      )}
                      variant="outlined"
                      size="small"
                      onClick={() =>
                        onApplyHidden(
                          allIds.filter(
                            (id) => !(keys as readonly string[]).includes(id.split(":")[0]),
                          ),
                        )
                      }
                    >
                      {label}
                    </Button>
                  ))}
                </Box>
                <Divider />
                <Box>
                  <Typography variant="subtitle1" fontWeight={600}>
                    Saved presets
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Save visibility, ordering and display options as a reusable layout.
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
                  <TextField
                    size="small"
                    label="Preset name"
                    title={help("Name a reusable column visibility and layout preset.")}
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    sx={{ flex: "1 1 180px" }}
                  />
                  <Button
                    variant="outlined"
                    size="small"
                    disabled={!validPresetName(presetName.trim())}
                    title={help(
                      "Save the current visibility and layout under the entered preset name.",
                    )}
                    onClick={savePreset}
                  >
                    {presets[presetName.trim()] ? "Update preset" : "Save current"}
                  </Button>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
                  <TextField
                    select
                    size="small"
                    label="Saved preset"
                    title={help("Select a previously saved layout to load or delete.")}
                    value={selectedPreset}
                    onChange={(e) => setSelectedPreset(e.target.value)}
                    sx={{ flex: "1 1 180px" }}
                  >
                    <MenuItem value="">Select preset</MenuItem>
                    {Object.keys(presets).map((name) => (
                      <MenuItem key={name} value={name}>
                        {name}
                      </MenuItem>
                    ))}
                  </TextField>
                  <Button
                    size="small"
                    variant="outlined"
                    disabled={!selected}
                    title={help("Apply the selected saved visibility and layout.")}
                    onClick={() => {
                      if (selected) {
                        onApplyHidden(selected.hidden);
                        onLayout(normalizeLayout(selected.layout));
                      }
                    }}
                  >
                    Load
                  </Button>
                  <Button
                    size="small"
                    disabled={!selected}
                    title={help(
                      "Delete the selected saved preset without changing the current layout.",
                    )}
                    onClick={() => {
                      setPresets((p) =>
                        Object.fromEntries(
                          Object.entries(p).filter(([name]) => name !== selectedPreset),
                        ),
                      );
                      setSelectedPreset("");
                    }}
                  >
                    Delete
                  </Button>
                </Box>
                <Divider />
                <Box>
                  <Typography variant="subtitle1" fontWeight={600}>
                    Share settings
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Create a link to the current calculator settings. Personal favourites and saved
                    presets are not included.
                  </Typography>
                </Box>
                <Box>
                  <Button
                    variant="outlined"
                    size="small"
                    title={help("Create a URL containing your current shareable settings.")}
                    onClick={generateShareLink}
                  >
                    Generate share link
                  </Button>
                </Box>
                {shareError && <Alert severity="warning">{shareError}</Alert>}
                {shareLink && (
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <TextField
                      size="small"
                      fullWidth
                      label="Shareable URL"
                      title={help(
                        "Copy this URL to share calculator settings without personal favourites.",
                      )}
                      value={shareLink}
                      inputProps={{ readOnly: true }}
                      onFocus={(e) => e.target.select()}
                    />
                    <Button
                      size="small"
                      title={help("Copy the generated share URL to your clipboard.")}
                      onClick={() => {
                        void copyShareLink();
                      }}
                    >
                      {copied ? "Copied" : "Copy"}
                    </Button>
                  </Box>
                )}
              </Box>
            )}
          </DialogContent>
        )}
        <DialogActions sx={{ px: { xs: 1.5, sm: 3 }, py: 1.5, justifyContent: "space-between" }}>
          <Typography variant="caption" color="text.secondary">
            {visibleCount} of {allIds.length} optional columns visible ·{" "}
            {allIds.filter((id) => layout.frozen.includes(id) && !hidden.has(id)).length} frozen
          </Typography>
          <Button
            variant="contained"
            title={help("Close the dialog; changes are already saved.")}
            onClick={() => setOpen(false)}
          >
            Done
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
});
