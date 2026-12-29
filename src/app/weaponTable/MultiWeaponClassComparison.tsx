import { useEffect, useRef, useState } from "react";
import { Alert, Box, Button, LinearProgress, Typography } from "@mui/material";
import { allAttributes } from "../../calculator/attributes.ts";
import { priorityLabels } from "../../calculator/jointInvestment.ts";
import { statusMetricEntries } from "../../calculator/statusObjectives.ts";
import { isDedicatedCatalyst } from "./optimizerDisplay.ts";
import { validOptimizerAllocation } from "../../calculator/attributeInvestment.ts";
import type {
  BuildClassProgress,
  BuildClassResponse,
  BuildClassRow,
  MultiWeaponRequest,
} from "../../calculator/multiWeaponOptimizer.ts";
const signed = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(4)}%`;
export function MultiWeaponClassComparison({ request }: { request: MultiWeaponRequest }) {
  const worker = useRef<Worker>();
  const [running, setRunning] = useState(false),
    [progress, setProgress] = useState<BuildClassProgress>(),
    [rows, setRows] = useState<BuildClassRow[]>(),
    [error, setError] = useState("");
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
    setRows(undefined);
    setProgress(undefined);
    setError("");
    if (typeof Worker === "undefined") {
      setError("Background workers are unavailable in this browser.");
      return;
    }
    try {
      const w = new Worker(new URL("./multiWeaponClassComparison.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.current = w;
      setRunning(true);
      w.onmessage = ({ data }: MessageEvent<BuildClassResponse>) => {
        if (worker.current !== w) return;
        if (data.kind === "progress") {
          setProgress(data.progress);
          return;
        }
        cancel();
        if (data.kind === "result") setRows(data.rows);
        else setError(data.message);
      };
      w.onerror = (e) => {
        if (worker.current === w) {
          cancel();
          setError(e.message || "Shared class comparison failed.");
        }
      };
      w.onmessageerror = () => {
        if (worker.current === w) {
          cancel();
          setError("Could not decode class comparison response.");
        }
      };
      w.postMessage(request);
    } catch (e) {
      cancel();
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  const winners = rows?.filter((r) => r.best) ?? [];
  const best = winners[0]?.result;
  const castingOnlyIds = new Set(
    request.weapons.filter((w) => isDedicatedCatalyst(w.weapon)).map((w) => w.id),
  );
  const tiers = rows?.find((row) => row.result)?.result?.tiers ?? [];
  return (
    <Box sx={{ display: "grid", gap: 1.5, borderTop: 1, borderColor: "divider", pt: 2 }}>
      <Typography variant="h6">Best starting class for shared build</Typography>
      <Typography variant="body2">
        Compare all 16 classes with the same selected weapons, priority tiers, rune bonuses,
        requirements, locks and hand settings.{" "}
        {request.investment.levelBudget
          ? `Same RL ${request.investment.levelBudget.level} and minimum VIG/MND/END targets; each class receives its own offensive budget.`
          : "Same paid offensive-point budget, not necessarily the same final Rune Level."}
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        <Button
          variant="outlined"
          disabled={
            running ||
            (!request.investment.levelBudget &&
              !validOptimizerAllocation(request.scenario.attributes, request.investment))
          }
          onClick={run}
        >
          Compare starting classes
        </Button>
        {running && <Button onClick={cancel}>Cancel</Button>}
      </Box>
      {running && (
        <Box>
          <LinearProgress
            variant={progress ? "determinate" : "indeterminate"}
            value={progress ? (100 * progress.completed) / progress.total : 0}
          />
          <Typography variant="caption">
            {progress
              ? `${progress.completed}/${progress.total} classes complete · ${
                  progress.label
                } · ${progress.checked.toLocaleString()} transitions or allocations checked`
              : "Starting comparison…"}{" "}
            Balanced and nonlinear multi-weapon searches can take substantially longer.
          </Typography>
        </Box>
      )}
      {error && <Alert severity="error">{error}</Alert>}
      {rows && (
        <>
          <Alert severity={best ? "success" : "warning"}>
            {best
              ? `Best ${winners.length === 1 ? "class" : "classes"}: ${winners
                  .map((r) => r.label)
                  .join(", ")}. ${
                  winners.some((r) => r.id === request.investment.startingClass)
                    ? "Your selected class is already optimal."
                    : "Your current class has not been changed."
                }`
              : "No class can meet all requirements and locks within this budget."}
          </Alert>
          <Typography variant="caption">
            Every class uses the same fixed all-99 references and channel-group order. Higher weapon
            tiers come first; within a tier the requested channel group comes before the other
            group, or Equal balances both. Ranks weakest net return then mean; the columns show
            actual weapon performance. All tied classes are highlighted.
          </Typography>
          <Box sx={{ overflowX: "auto" }}>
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
                  <th>Class</th>
                  <th>Points</th>
                  <th>Unused</th>
                  {tiers.map((t) => (
                    <th key={`${t.tier}:${t.channel}`}>
                      Tier {t.tier} {priorityLabels[t.channel]} min / mean
                    </th>
                  ))}
                  <th>STR / DEX / INT / FAI / ARC</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <Box
                    component="tr"
                    key={row.id}
                    sx={{
                      color: row.best ? "success.main" : undefined,
                      fontWeight: row.best ? 700 : 400,
                    }}
                  >
                    <td>
                      {row.label}
                      {row.best ? " · Best" : ""}
                      {row.id === request.investment.startingClass ? " · Current" : ""}
                    </td>
                    {row.result ? (
                      <>
                        <td>
                          {row.result.paidPoints}/{row.result.budget}
                        </td>
                        <td>{row.result.budget - row.result.paidPoints}</td>
                        {row.result.tiers.map((t) => (
                          <td key={`${t.tier}:${t.channel}`}>
                            {t.score.toFixed(2)}% / {t.balance.toFixed(2)}%
                          </td>
                        ))}
                        <td>{allAttributes.map((a) => row.result!.stats[a]).join(" / ")}</td>
                      </>
                    ) : (
                      <td colSpan={3 + tiers.length}>{row.reason ?? "Infeasible"}</td>
                    )}
                  </Box>
                ))}
              </tbody>
            </Box>
          </Box>
          {best && (
            <>
              <Typography variant="subtitle2">
                Best class: individual weapon outcomes ({winners[0].label})
              </Typography>
              {best.weapons.map((w) => (
                <Typography key={w.id} variant="body2">
                  {w.name} +{w.upgrade} · T{w.tier}
                  {!castingOnlyIds.has(w.id) ? ` · AR ${w.optimal.ar.toFixed(2)}` : ""}
                  {w.optimal.sorcery !== undefined
                    ? ` · Sorcery ${w.optimal.sorcery.toFixed(2)}`
                    : ""}
                  {w.optimal.incantation !== undefined
                    ? ` · Incantation ${w.optimal.incantation.toFixed(2)}`
                    : ""}
                  {statusMetricEntries.map(([, key, label]) =>
                    w.optimal[key] === undefined
                      ? null
                      : ` · ${label} ${(w.nativeOptimal ?? w.optimal)[key]?.toFixed(2)}`,
                  )}{" "}
                  · Potential {w.performance.toFixed(2)}% · Change {signed(w.gain)}
                </Typography>
              ))}
            </>
          )}
          <Typography variant="caption">
            Recommendations only. Select a class manually in the main calculator, adjust any invalid
            current stats, and run the build again. No class or stats are changed automatically.
          </Typography>
        </>
      )}
    </Box>
  );
}
