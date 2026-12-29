import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  LinearProgress,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { allAttributes, type Attribute, type Attributes } from "../../calculator/attributes.ts";
import {
  investmentMinimums,
  validOptimizerAllocation,
} from "../../calculator/attributeInvestment.ts";
import { attackOptions } from "../../calculator/weaponBatch.ts";
import {
  buildPriorityAvailability,
  effectiveBuildPriority,
  MAX_BUILD_WEAPONS,
  type MultiWeaponRequest,
  type MultiWeaponResponse,
  type MultiWeaponResult,
} from "../../calculator/multiWeaponOptimizer.ts";
import { percentGain, type OptimizerMetrics } from "../../calculator/attributeOptimizer.ts";
import { priorityLabels, type InvestmentPriority } from "../../calculator/jointInvestment.ts";
import { statusMetricEntries } from "../../calculator/statusObjectives.ts";
import type { OptimizerToolsProps } from "./AttributeOptimizer.tsx";
import type { Weapon } from "../../calculator/weapon.ts";
import { resolveBuildWeapons, searchBuildWeapons } from "./multiWeaponCatalog.ts";
import { weaponKey } from "./weaponInsights.ts";
import { BuildRecommendations, type RecommendationContext } from "./BuildRecommendations.tsx";
import { isDedicatedCatalyst } from "./optimizerDisplay.ts";
import { MultiWeaponClassComparison } from "./MultiWeaponClassComparison.tsx";

const signed = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(2)}`;
const label = (p: InvestmentPriority) => priorityLabels[p];
const tableStyle = {
  width: "100%",
  textAlign: "right",
  borderCollapse: "collapse",
  "& td, & th": { p: 0.5, borderBottom: 1, borderColor: "divider" },
  "& td:first-of-type, & th:first-of-type": { textAlign: "left" },
} as const;
const metrics: [keyof OptimizerMetrics, string][] = [
  ["ar", "AR"],
  ["sorcery", "Sorcery"],
  ["incantation", "Incantation"],
  ...statusMetricEntries.map(([, key, label]): [keyof OptimizerMetrics, string] => [
    key,
    label + " buildup",
  ]),
];
function BuildJob({
  request,
  onApply,
  recommendations,
  onUndo,
  canUndo,
}: {
  request: MultiWeaponRequest;
  onApply: (stats: Attributes) => void;
  recommendations?: RecommendationContext;
  onUndo: () => void;
  canUndo: boolean;
}) {
  const worker = useRef<Worker>();
  const [running, setRunning] = useState(false),
    [checked, setChecked] = useState(0),
    [error, setError] = useState(""),
    [result, setResult] = useState<MultiWeaponResult>();
  useEffect(
    () => () => {
      worker.current?.terminate();
      worker.current = undefined;
    },
    [],
  );
  const cancel = () => {
    worker.current?.terminate();
    worker.current = undefined;
    setRunning(false);
  };
  const run = () => {
    cancel();
    setError("");
    setChecked(0);
    setResult(undefined);
    if (typeof Worker === "undefined") {
      setError("Background workers are unavailable in this browser.");
      return;
    }
    try {
      const w = new Worker(new URL("./multiWeaponOptimizer.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.current = w;
      setRunning(true);
      w.onmessage = ({ data }: MessageEvent<MultiWeaponResponse>) => {
        if (worker.current !== w) return;
        if (data.kind === "progress") {
          setChecked(data.checked);
          return;
        }
        cancel();
        if (data.kind === "result") setResult(data.result);
        else setError(data.message);
      };
      w.onerror = (e) => {
        if (worker.current === w) {
          cancel();
          setError(e.message || "Build worker failed.");
        }
      };
      w.onmessageerror = () => {
        if (worker.current === w) {
          cancel();
          setError("Could not decode build worker response.");
        }
      };
      w.postMessage(request);
    } catch (e) {
      cancel();
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  const legal = validOptimizerAllocation(request.scenario.attributes, request.investment),
    floors = investmentMinimums(request.investment);
  const castingOnlyIds = new Set(
    request.weapons.filter((w) => isDedicatedCatalyst(w.weapon)).map((w) => w.id),
  );
  return (
    <Box sx={{ display: "grid", gap: 1.5 }}>
      {!legal && (
        <Alert severity="warning">
          Enable a valid attribute budget and correct below-minimum or over-budget stats first.
        </Alert>
      )}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Button variant="contained" disabled={!legal || running} onClick={run}>
          Optimize build
        </Button>
        {running && (
          <Button variant="outlined" onClick={cancel}>
            Cancel
          </Button>
        )}
        {canUndo && (
          <Button onClick={onUndo} aria-label="Undo last attribute optimization">
            Undo
          </Button>
        )}
      </Box>
      {running && (
        <Box>
          <LinearProgress />
          <Typography variant="caption">
            {checked.toLocaleString()} search transitions or allocations checked. Balanced or
            influence-clamped searches may take longer; cancel at any time.
          </Typography>
        </Box>
      )}
      {error && <Alert severity="error">{error}</Alert>}
      {result && (
        <>
          <Alert severity="success">
            Shared allocation found · {result.method} · {result.paidPoints}/{result.budget} paid
            points used · {result.budget - result.paidPoints} unused.
          </Alert>
          <Box component="table" sx={tableStyle}>
            <thead>
              <tr>
                <th>Stat</th>
                <th>Protected min.</th>
                <th>Legal min.</th>
                <th>Current</th>
                <th>Optimal</th>
                <th>Change</th>
              </tr>
            </thead>
            <tbody>
              {allAttributes.map((a) => (
                <tr key={a}>
                  <td>{a.toUpperCase()}</td>
                  <td>{floors[a]}</td>
                  <td>{result.minimums[a]}</td>
                  <td>{request.scenario.attributes[a]}</td>
                  <td>{result.stats[a]}</td>
                  <td>{signed(result.stats[a] - request.scenario.attributes[a])}</td>
                </tr>
              ))}
            </tbody>
          </Box>
          <Typography variant="subtitle2">
            Priority-tier balance (percentage of fixed all-99 potential)
          </Typography>
          {result.maximum && (
            <Typography variant="body2">
              {result.budget - result.paidPoints} levels available for other attributes. Full-budget
              reference: {result.maximum.paidPoints} points.
            </Typography>
          )}
          {result.tiers.map((t) => (
            <Typography key={`${t.tier}:${t.channel}`} variant="body2">
              Tier {t.tier} · {label(t.channel)}: weakest {t.score.toFixed(2)}% · geometric mean{" "}
              {t.balance.toFixed(2)}%
            </Typography>
          ))}
          <Box sx={{ overflowX: "auto" }}>
            <Box component="table" sx={tableStyle}>
              <thead>
                <tr>
                  <th>Weapon / tier</th>
                  <th>Metric</th>
                  <th>Current</th>
                  <th>Optimal</th>
                  {result.maximum && (
                    <>
                      <th>Full-budget reference</th>
                      <th>Difference</th>
                    </>
                  )}
                  <th>Change</th>
                </tr>
              </thead>
              <tbody>
                {result.weapons.flatMap((w) =>
                  metrics
                    .filter(
                      ([k]) =>
                        w.current[k] !== undefined && (k !== "ar" || !castingOnlyIds.has(w.id)),
                    )
                    .map(([k, l]) => {
                      const before = (w.nativeCurrent ?? w.current)[k] ?? 0,
                        after = (w.nativeOptimal ?? w.optimal)[k] ?? 0,
                        delta = after - before;
                      return (
                        <tr key={`${w.id}:${k}`}>
                          <td>
                            {w.name} +{w.upgrade} · T{w.tier} ({label(w.priority)})
                          </td>
                          <td>{l}</td>
                          <td>{before.toFixed(2)}</td>
                          <td>{after.toFixed(2)}</td>
                          {result.maximum && (
                            <>
                              <td>
                                {result.maximum.weapons
                                  .find((item) => item.id === w.id)
                                  ?.nativeOptimal?.[k]?.toFixed(2) ?? "—"}
                              </td>
                              <td>
                                {signed(
                                  after -
                                    (result.maximum.weapons.find((item) => item.id === w.id)
                                      ?.nativeOptimal?.[k] ?? after),
                                )}
                              </td>
                            </>
                          )}
                          <Box
                            component="td"
                            sx={{
                              color:
                                delta > 1e-9
                                  ? "success.main"
                                  : delta < -1e-9
                                  ? "error.main"
                                  : "text.secondary",
                            }}
                          >
                            {before === 0 && delta !== 0
                              ? signed(delta) + " absolute"
                              : signed(percentGain(after, before)) + "%"}
                          </Box>
                        </tr>
                      );
                    }),
                )}
              </tbody>
            </Box>
          </Box>
          {result.weapons.map((w) => (
            <Typography key={w.id} variant="caption">
              {w.name}: objective potential {w.currentPerformance.toFixed(2)}% →{" "}
              {w.performance.toFixed(2)}%
            </Typography>
          ))}
          {castingOnlyIds.size > 0 && (
            <Typography variant="caption">
              Dedicated casting tools use and display only their applicable spell scaling in shared
              builds; weapon catalysts retain AR and casting values.
            </Typography>
          )}
          <Typography variant="caption">
            Weapon tiers come first. Status balances AR and effective buildup scaling progress.
            Displayed buildup excludes the Arcane bonus. Displayed potential is actual weapon
            performance.
          </Typography>
          <Button variant="outlined" disabled={!legal} onClick={() => onApply(result.stats)}>
            Apply attributes
          </Button>
          {recommendations && (
            <BuildRecommendations
              key={JSON.stringify(result.stats)}
              context={recommendations}
              optimizerContext={request}
              stats={result.stats}
              selectedFamilies={request.weapons.map((w) => w.weapon.weaponName)}
            />
          )}
        </>
      )}
    </Box>
  );
}

export interface MultiWeaponBuildDraft {
  entries: { id: string; tier: number }[];
  locked: Attribute[];
  minimumLocks: Partial<Attributes>;
}

export function MultiWeaponBuild({
  weaponCatalog,
  optimizerContext,
  onApplyOptimized,
  onOptimizerInvestment,
  onUndoOptimization,
  canUndoOptimization,
  draft,
  setDraft,
  recommendations,
}: OptimizerToolsProps & {
  weaponCatalog: readonly Weapon[];
  draft: MultiWeaponBuildDraft;
  setDraft: Dispatch<SetStateAction<MultiWeaponBuildDraft>>;
}) {
  const { scenario, investment } = optimizerContext;
  const [search, setSearch] = useState(""),
    [pick, setPick] = useState("");
  const { entries, locked, minimumLocks } = draft;
  // Resolve against the decoded database, never the filtered attack-result rows.
  const catalog = useMemo(
    () => new Map(weaponCatalog.map((w) => [weaponKey(w), w])),
    [weaponCatalog],
  );
  const choices = useMemo(
    () => searchBuildWeapons(catalog, entries, search),
    [catalog, entries, search],
  );
  const weapons = resolveBuildWeapons(catalog, entries);
  const request: MultiWeaponRequest = { weapons, scenario, investment, locked, minimumLocks };
  const key = JSON.stringify({ entries, scenario, investment, locked, minimumLocks });
  const { ar, spell, status } = buildPriorityAvailability(weapons, scenario);
  const priority = effectiveBuildPriority(request);
  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Typography variant="h6">Multi-weapon build optimizer</Typography>
      <Typography variant="body2">
        Choose two to six specific weapon and affinity variants. All use one attribute distribution
        and the main calculator&apos;s upgrade and hand settings. Search the complete Reforged
        weapon database here, independent of the main weapon table filters.
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        <TextField
          size="small"
          label="Search all weapons"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPick("");
          }}
        />
        <TextField
          select
          size="small"
          label="Add weapon / affinity"
          value={choices.some(([id]) => id === pick) ? pick : ""}
          sx={{ flex: 1, minWidth: 180 }}
          onChange={(e) => setPick(e.target.value)}
        >
          <MenuItem value="">Select weapon</MenuItem>
          {choices.map(([id, w]) => (
            <MenuItem key={id} value={id}>
              {w.name} +{attackOptions(w, scenario).upgradeLevel}
            </MenuItem>
          ))}
        </TextField>
        <Button
          variant="outlined"
          disabled={entries.length >= MAX_BUILD_WEAPONS || !choices.some(([id]) => id === pick)}
          onClick={() => {
            setDraft((old) =>
              old.entries.length >= MAX_BUILD_WEAPONS || old.entries.some((e) => e.id === pick)
                ? old
                : { ...old, entries: [...old.entries, { id: pick, tier: 1 }] },
            );
            setPick("");
          }}
        >
          Add weapon
        </Button>
      </Box>
      <Typography variant="caption">
        Showing up to 200 available choices from the full database. Type a weapon or affinity name
        to narrow them. Main table filters do not affect this build. Your selected weapons, priority
        tiers and locks are retained when closing Weapon Tools or switching tabs, until the page is
        reloaded. Run the optimizer again after reopening.
      </Typography>
      <Box>
        <Button
          size="small"
          onClick={() => {
            setDraft({ entries: [], locked: [], minimumLocks: {} });
            setPick("");
            setSearch("");
          }}
          disabled={
            !entries.length &&
            !locked.length &&
            !Object.values(minimumLocks).some((v) => v !== undefined)
          }
        >
          Clear build
        </Button>
      </Box>
      {entries.map((e) => {
        const w = catalog.get(e.id);
        return (
          <Box key={e.id} sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
            <Typography sx={{ flex: 1 }}>
              {w
                ? `${w.name} +${attackOptions(w, scenario).upgradeLevel}`
                : "Weapon missing from loaded database"}
            </Typography>
            <TextField
              select
              size="small"
              label="Priority tier"
              value={e.tier}
              onChange={(event) =>
                setDraft((old) => ({
                  ...old,
                  entries: old.entries.map((item) =>
                    item.id === e.id ? { ...item, tier: Number(event.target.value) } : item,
                  ),
                }))
              }
              sx={{ minWidth: 120 }}
            >
              {Array.from({ length: MAX_BUILD_WEAPONS }, (_, i) => (
                <MenuItem key={i} value={i + 1}>
                  {i + 1}
                  {i === 0 ? " (highest)" : ""}
                </MenuItem>
              ))}
            </TextField>
            <Button
              onClick={() =>
                setDraft((old) => ({
                  ...old,
                  entries: old.entries.filter((item) => item.id !== e.id),
                }))
              }
            >
              Remove
            </Button>
          </Box>
        );
      })}
      <Typography variant="caption">
        Higher weapon tiers always come first. Within a tier, scaling priority orders AR, casting
        and buildup groups; balanced modes compare all selected weapons. Balances net returns after
        paid-level costs. Every selected weapon must meet its requirements.
      </Typography>
      <TextField
        select
        size="small"
        label="Scaling priority"
        value={priority === "status" ? "arStatus" : priority}
        disabled={!ar && !spell && !status}
        onChange={(e) =>
          onOptimizerInvestment({ ...investment, priority: e.target.value as InvestmentPriority })
        }
      >
        <MenuItem value="ar" disabled={!ar}>
          AR priority
        </MenuItem>
        <MenuItem value="spell" disabled={!spell}>
          Spell scaling priority
        </MenuItem>

        <MenuItem value="arStatus" disabled={!status}>
          Status buildup
        </MenuItem>
        <MenuItem value="equal">Equal priority</MenuItem>
      </TextField>
      <Typography variant="caption">
        AR and Spell prioritize their respective channel groups within each tier. Equal balances AR
        and casting; Status balances AR and buildup. Weapons without a selected channel retain an
        applicable metric.
      </Typography>

      <Box>
        <Typography variant="subtitle2">Exact attribute locks (optional)</Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap" }}>
          {allAttributes.map((a) => (
            <FormControlLabel
              key={a}
              control={
                <Checkbox
                  size="small"
                  checked={locked.includes(a)}
                  onChange={(_, v) =>
                    setDraft((old) => ({
                      ...old,
                      locked: v
                        ? [...old.locked.filter((k) => k !== a), a]
                        : old.locked.filter((k) => k !== a),
                    }))
                  }
                />
              }
              label={`${a.toUpperCase()} ${scenario.attributes[a]}`}
            />
          ))}
        </Box>
      </Box>
      <Box>
        <Typography variant="subtitle2">Minimum attribute locks (optional)</Typography>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", sm: "repeat(5,minmax(0,1fr))" },
            gap: 1,
            mt: 1,
          }}
        >
          {allAttributes.map((a) => (
            <TextField
              key={a}
              size="small"
              type="number"
              label={`${a.toUpperCase()} min`}
              value={minimumLocks[a] ?? ""}
              inputProps={{ min: 0, max: 99, step: 1 }}
              onChange={(e) => {
                const v = e.target.value;
                setDraft((old) => ({
                  ...old,
                  minimumLocks: {
                    ...old.minimumLocks,
                    [a]:
                      v === "" ? undefined : Math.max(0, Math.min(99, Math.trunc(Number(v) || 0))),
                  },
                }));
              }}
            />
          ))}
        </Box>
        <Button
          size="small"
          onClick={() => setDraft((old) => ({ ...old, locked: [], minimumLocks: {} }))}
        >
          Clear locks
        </Button>
      </Box>
      {canUndoOptimization &&
        (entries.length !== weapons.length || weapons.length < 2 || (!ar && !spell && !status)) && (
          <Box>
            <Button onClick={onUndoOptimization}>Undo</Button>
          </Box>
        )}
      {entries.length !== weapons.length ? (
        <Alert severity="warning">
          A selected weapon is missing from the loaded regulation database. Remove it or reload the
          correct data before optimizing. Main table filters do not affect this build.
        </Alert>
      ) : weapons.length < 2 ? (
        <Alert severity="info">Add at least two weapons.</Alert>
      ) : !ar && !spell && !status ? (
        <Alert severity="info">No applicable objective in the selected build.</Alert>
      ) : (
        <>
          <BuildJob
            key={"shared-build:" + key}
            request={request}
            onApply={onApplyOptimized}
            onUndo={onUndoOptimization}
            canUndo={canUndoOptimization}
            recommendations={recommendations}
          />
          <MultiWeaponClassComparison key={"shared-class:" + key} request={request} />
        </>
      )}
    </Box>
  );
}
