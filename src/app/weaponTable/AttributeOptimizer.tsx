import { useEffect, useRef, useState } from "react";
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
import { allDamageTypes } from "../../calculator/attackPowerTypes.ts";
import { hasStatusBuildup } from "../../calculator/statusObjectives.ts";
import type { Weapon } from "../../calculator/weapon.ts";
import {
  availablePriority,
  priorityLabels,
  type InvestmentPriority,
} from "../../calculator/jointInvestment.ts";
import {
  investmentMinimums,
  validOptimizerAllocation,
  type AttributeInvestment,
} from "../../calculator/attributeInvestment.ts";
import { attackOptions } from "../../calculator/weaponBatch.ts";
import {
  optimizerTradeoffs,
  percentGain,
  type OptimizerContext,
  type OptimizerRequest,
  type OptimizerResponse,
  type OptimizerResult,
} from "../../calculator/attributeOptimizer.ts";
import { useHelpTitle } from "../controlHelp.ts";
import { BuildRecommendations, type RecommendationContext } from "./BuildRecommendations.tsx";
import { isDedicatedCatalyst } from "./optimizerDisplay.ts";
import { StartingClassComparison } from "./StartingClassComparison.tsx";
import { damageTypeLabels } from "../uiUtils.ts";

export interface OptimizerToolsProps {
  recommendations?: RecommendationContext;
  optimizerContext: OptimizerContext;
  onApplyOptimized: (stats: Attributes) => void;
  onOptimizerInvestment: (investment: AttributeInvestment) => void;
  onUndoOptimization: () => void;
  canUndoOptimization: boolean;
}
const labels = priorityLabels;
const signed = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(2)}`;

function OptimizerJob({
  request,
  onApply,
  recommendations,
  onUndo,
  canUndo,
}: {
  request: OptimizerRequest;
  onApply: (stats: Attributes) => void;
  recommendations?: RecommendationContext;
  onUndo: () => void;
  canUndo: boolean;
}) {
  const help = useHelpTitle();
  const worker = useRef<Worker>();
  const [running, setRunning] = useState(false);
  const [checked, setChecked] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<OptimizerResult>();
  const [choice, setChoice] = useState(0);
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
    setChoice(0);
    if (typeof Worker === "undefined") {
      setError(
        "Background workers are unavailable in this browser. No main-thread search was started.",
      );
      return;
    }
    try {
      const w = new Worker(new URL("./attributeOptimizer.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.current = w;
      setRunning(true);
      w.onmessage = ({ data }: MessageEvent<OptimizerResponse>) => {
        if (worker.current !== w) return;
        if (data.kind === "progress") {
          setChecked(data.checked);
          return;
        }
        cancel();
        if (data.kind === "result") {
          setResult(data.result);
          setChecked(data.result.checked);
        } else setError(data.message);
      };
      w.onerror = (e) => {
        if (worker.current === w) {
          cancel();
          setError(e.message || "Optimizer worker failed.");
        }
      };
      w.onmessageerror = () => {
        if (worker.current === w) {
          cancel();
          setError("Optimizer response could not be decoded.");
        }
      };
      w.postMessage(request);
    } catch (e) {
      cancel();
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  const legal = validOptimizerAllocation(request.scenario.attributes, request.investment);
  const floors = investmentMinimums(request.investment);
  const selected = result
    ? [result.stats, ...result.alternatives][choice] ?? result.stats
    : undefined;
  const before = selected
    ? optimizerTradeoffs(request.weapon, request.scenario, request.scenario.attributes)
    : undefined;
  const after = selected
    ? optimizerTradeoffs(request.weapon, request.scenario, selected)
    : undefined;
  const full = result?.maximum
    ? optimizerTradeoffs(request.weapon, request.scenario, result.maximum.stats)
    : undefined;
  const castingOnly = isDedicatedCatalyst(request.weapon);
  const metrics =
    before && after
      ? [
          { label: "Total AR", before: before.ar, after: after.ar, full: full?.ar },
          {
            label: "Sorcery scaling",
            before: before.sorcery,
            after: after.sorcery,
            full: full?.sorcery,
            casting: true,
          },
          {
            label: "Incantation scaling",
            before: before.incantation,
            after: after.incantation,
            full: full?.incantation,
            casting: true,
          },
          {
            label: "Effective poise damage",
            before: before.poise,
            after: after.poise,
            full: full?.poise,
          },
          {
            label: "Effective critical rating",
            before: before.critical,
            after: after.critical,
            full: full?.critical,
          },
          {
            label: "Effective stamina cost %",
            before: before.stamina,
            after: after.stamina,
            full: full?.stamina,
            lower: true,
          },
          ...before.statuses
            .map((m, i) => ({
              label: `${damageTypeLabels.get(m.type) ?? m.type} buildup`,
              before: m.value,
              after: after.statuses[i].value,
              full: full?.statuses[i].value,
            }))
            .filter((m) => m.before !== 0 || m.after !== 0),
        ].filter(
          (m) =>
            m.before !== undefined &&
            m.after !== undefined &&
            (!castingOnly || ("casting" in m && m.casting === true)),
        )
      : [];
  return (
    <Box sx={{ display: "grid", gap: 1.5 }}>
      {!legal && (
        <Alert severity="warning">
          {request.investment.budget === null
            ? "Enable the attribute point budget in the main calculator first."
            : "Correct the below-minimum or over-budget attribute values first."}
        </Alert>
      )}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Button
          variant="contained"
          disabled={!legal || running}
          onClick={run}
          title={help(
            "Search every legal allocation within the paid-point budget for this weapon and priority.",
          )}
        >
          Optimize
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
            Searching in a background worker · {checked.toLocaleString()} transitions or allocations
            checked. Nonlinear scaling may take longer; you can cancel.
          </Typography>
        </Box>
      )}
      {error && <Alert severity="error">{error}</Alert>}
      {result && selected && (
        <>
          <Alert severity="success">
            Best legal allocation found for {labels[result.priority]}. {result.method};{" "}
            {result.checked.toLocaleString()} search transitions or allocations.{" "}
            {allAttributes.reduce((n, a) => n + selected[a] - floors[a], 0)} / {result.budget} paid
            points used;{" "}
            {result.budget - allAttributes.reduce((n, a) => n + selected[a] - floors[a], 0)} unused.
          </Alert>
          {result.maximum && (
            <Typography variant="body2">
              {result.budget - result.paidPoints} levels available for other attributes. Full-budget
              reference: {result.maximum.paidPoints} points.
            </Typography>
          )}
          {result.alternatives.length > 0 && (
            <>
              <TextField
                select
                size="small"
                label="Equally optimal allocation"
                value={choice}
                onChange={(e) => setChoice(Number(e.target.value))}
              >
                {[result.stats, ...result.alternatives].map((stats, i) => (
                  <MenuItem key={i} value={i}>
                    {i === 0 ? "Recommended" : "Alternative " + i} ·{" "}
                    {allAttributes.map((a) => `${a.toUpperCase()} ${stats[a]}`).join(" / ")}
                  </MenuItem>
                ))}
              </TextField>
              <Typography variant="caption">
                Up to four verified alternatives with equal point cost are shown; more may exist.
                The chosen objective is equal within numerical tolerance, but other weapon
                properties may differ.
              </Typography>
            </>
          )}
          <Box
            component="table"
            sx={{
              width: "100%",
              textAlign: "right",
              borderCollapse: "collapse",
              "& td, & th": { p: 0.5, borderBottom: 1, borderColor: "divider" },
              "& td:first-of-type, & th:first-of-type": { textAlign: "left" },
            }}
          >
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
                  <td>
                    {a.toUpperCase()}
                    {request.locked.includes(a) ? " (locked)" : ""}
                  </td>
                  <td>{floors[a]}</td>
                  <td>{result.minimums[a]}</td>
                  <td>{request.scenario.attributes[a]}</td>
                  <td>{selected[a]}</td>
                  <td>
                    {selected[a] - request.scenario.attributes[a] > 0 ? "+" : ""}
                    {selected[a] - request.scenario.attributes[a]}
                  </td>
                </tr>
              ))}
            </tbody>
          </Box>
          <Box
            component="table"
            sx={{
              width: "100%",
              textAlign: "right",
              borderCollapse: "collapse",
              "& td, & th": { p: 0.5, borderBottom: 1, borderColor: "divider" },
              "& td:first-of-type, & th:first-of-type": { textAlign: "left" },
            }}
          >
            <thead>
              <tr>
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
              {metrics.map((m) => {
                const current = m.before ?? 0,
                  optimal = m.after ?? 0,
                  delta = optimal - current;
                const beneficial = "lower" in m && m.lower ? delta < 0 : delta > 0;
                const changed = Math.abs(delta) > 1e-9;
                return (
                  <tr key={m.label}>
                    <td>{m.label}</td>
                    <td>{current.toFixed(2)}</td>
                    <td>{optimal.toFixed(2)}</td>
                    {result.maximum && (
                      <>
                        <td>{m.full?.toFixed(2) ?? "—"}</td>
                        <td>{m.full === undefined ? "—" : signed(optimal - m.full)}</td>
                      </>
                    )}
                    <Box
                      component="td"
                      sx={{
                        color: changed
                          ? beneficial
                            ? "success.main"
                            : "error.main"
                          : "text.secondary",
                      }}
                    >
                      {current === 0 && changed
                        ? signed(delta) + " (absolute)"
                        : signed(percentGain(optimal, current)) + "%"}
                    </Box>
                  </tr>
                );
              })}
            </tbody>
          </Box>
          {castingOnly && (
            <Typography variant="caption">
              Dedicated casting tool: only applicable spell scaling is displayed. The selected
              optimization objective and internal AR calculation are unchanged.
            </Typography>
          )}
          <Typography>
            {result.maximum
              ? "Efficient allocation: performance can decrease in exchange for free levels."
              : "Objective improvement: " + signed(result.objectiveGain) + "%"}
            {!result.maximum && result.efficiency !== undefined
              ? " · Current budget efficiency: " + result.efficiency.toFixed(2) + "%"
              : ""}
          </Typography>
          <Typography variant="caption">
            AR and casting use efficient investment; Status balances normalized AR and effective
            buildup progress. Unused levels can be invested elsewhere.
          </Typography>
          <Button
            variant="outlined"
            disabled={!legal}
            onClick={() => onApply(selected)}
            title={help(
              "Apply all five optimized attributes together. Your class, runes, budget and other settings are unchanged.",
            )}
          >
            Apply attributes
          </Button>
          {recommendations && (
            <BuildRecommendations
              key={JSON.stringify(selected)}
              context={recommendations}
              optimizerContext={request}
              stats={selected}
              selectedFamilies={[request.weapon.weaponName]}
            />
          )}
        </>
      )}
    </Box>
  );
}

export function AttributeOptimizer({
  weapon,
  optimizerContext,
  onApplyOptimized,
  onOptimizerInvestment,
  onUndoOptimization,
  canUndoOptimization,
  recommendations,
}: OptimizerToolsProps & { weapon: Weapon }) {
  const help = useHelpTitle();
  const [locked, setLocked] = useState<Attribute[]>([]);
  const [minimumLocks, setMinimumLocks] = useState<Partial<Attributes>>({});
  const { scenario, investment } = optimizerContext;
  const options = attackOptions(weapon, scenario);
  const ar = allDamageTypes.some((t) => (weapon.attack[options.upgradeLevel][t] ?? 0) > 0),
    spell = !!(weapon.sorceryTool || weapon.incantationTool);
  const status = hasStatusBuildup(weapon, options.upgradeLevel);
  const priority = availablePriority(investment.priority, ar, spell, status);
  const request: OptimizerRequest = { weapon, scenario, investment, locked, minimumLocks };
  // Remount only the job when the live scenario or locks change. Old results are
  // immediately ineligible for applying; unmount terminates the obsolete worker.
  const jobKey = JSON.stringify({ scenario, investment, locked, minimumLocks });
  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Typography variant="h6">
        {weapon.name} +{options.upgradeLevel}
      </Typography>
      <Typography variant="body2">
        Search the whole legal paid-point budget, respecting starting class, rune-protected
        minimums, requirements, hand setting and attribute locks. Entered totals already include
        rune bonuses.
      </Typography>
      <TextField
        select
        size="small"
        label="Scaling priority"
        value={priority === "status" ? "arStatus" : priority}
        onChange={(e) =>
          onOptimizerInvestment({ ...investment, priority: e.target.value as InvestmentPriority })
        }
        title={help("Equal balances AR and casting. Status balances AR and effective buildup.")}
      >
        <MenuItem value="equal">Equal priority</MenuItem>
        <MenuItem value="ar" disabled={!ar}>
          AR priority
        </MenuItem>
        <MenuItem value="spell" disabled={!spell}>
          Spell scaling priority
        </MenuItem>

        <MenuItem value="arStatus" disabled={!status}>
          Status buildup
        </MenuItem>
      </TextField>
      <Typography variant="caption">
        Equal balances AR and casting. Status balances AR and effective buildup scaling progress.
        Displayed buildup excludes the Arcane bonus. Only applicable modes are enabled.
      </Typography>

      <Box>
        <Typography variant="subtitle2">Lock attributes at current values (optional)</Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap" }}>
          {allAttributes.map((a) => (
            <FormControlLabel
              key={a}
              control={
                <Checkbox
                  size="small"
                  checked={locked.includes(a)}
                  onChange={(_, checked) =>
                    setLocked((old) => (checked ? [...old, a] : old.filter((k) => k !== a)))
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
        <Typography variant="caption">
          Leave blank for the normal class, rune and requirement minimum. A custom minimum can
          increase but cannot be reduced by optimization. Exact locks fix the current value.
        </Typography>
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
                setMinimumLocks((old) => ({
                  ...old,
                  [a]: v === "" ? undefined : Math.max(0, Math.min(99, Math.trunc(Number(v) || 0))),
                }));
              }}
            />
          ))}
        </Box>
        <Button size="small" onClick={() => setMinimumLocks({})}>
          Clear minimum locks
        </Button>
      </Box>
      {canUndoOptimization && !(ar || spell) && (
        <Box>
          <Button onClick={onUndoOptimization}>Undo</Button>
        </Box>
      )}
      {ar || spell ? (
        <OptimizerJob
          key={"optimizer:" + jobKey}
          request={request}
          onApply={onApplyOptimized}
          onUndo={onUndoOptimization}
          canUndo={canUndoOptimization}
          recommendations={recommendations}
        />
      ) : (
        <Alert severity="info">This weapon has neither AR nor casting scaling to optimize.</Alert>
      )}
      {(ar || spell) && (
        <StartingClassComparison key={"class-comparison:" + jobKey} request={request} />
      )}
      <Typography variant="caption" color="text.secondary">
        Exact within the calculator model, not actual combat DPS. Additive scaling uses dynamic
        programming; nonlinear influence scaling checks all legal allocations. Changes to the
        scenario or locks invalidate results. Undo restores the last applied allocation in this
        session, until manual stat edits, reset, or investment settings changes. The table&apos;s
        colour guidance stays a separate fast, bounded search.
      </Typography>
    </Box>
  );
}
