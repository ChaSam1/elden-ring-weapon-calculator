import { useEffect, useRef, useState } from "react";
import { Alert, Box, Button, LinearProgress, Typography } from "@mui/material";
import { allAttributes } from "../../calculator/attributes.ts";
import { priorityLabels } from "../../calculator/jointInvestment.ts";
import { statusMetricEntries } from "../../calculator/statusObjectives.ts";
import { isDedicatedCatalyst } from "./optimizerDisplay.ts";
import { validOptimizerAllocation } from "../../calculator/attributeInvestment.ts";
import type {
  ClassComparisonProgress,
  ClassComparisonResponse,
  ClassComparisonRow,
  OptimizerRequest,
} from "../../calculator/attributeOptimizer.ts";

const signed = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(4)}%`;
export function StartingClassComparison({ request }: { request: OptimizerRequest }) {
  const worker = useRef<Worker>();
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<ClassComparisonProgress>();
  const [rows, setRows] = useState<ClassComparisonRow[]>();
  const [error, setError] = useState("");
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
      const w = new Worker(new URL("./classComparison.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.current = w;
      setRunning(true);
      w.onmessage = ({ data }: MessageEvent<ClassComparisonResponse>) => {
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
          setError(e.message || "Class comparison worker failed.");
        }
      };
      w.onmessageerror = () => {
        if (worker.current === w) {
          cancel();
          setError("Class comparison response could not be decoded.");
        }
      };
      w.postMessage(request);
    } catch (e) {
      cancel();
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  const winners = rows?.filter((r) => r.best) ?? [];
  const current = rows?.find((r) => r.id === request.investment.startingClass);
  const best = winners[0]?.result;
  const showAR = !isDedicatedCatalyst(request.weapon),
    showSorcery = !!request.weapon.sorceryTool,
    showIncantation = !!request.weapon.incantationTool;
  const buildupColumns = statusMetricEntries.filter(([, key]) =>
    rows?.some((row) => row.result?.optimal[key] !== undefined),
  );
  return (
    <Box sx={{ display: "grid", gap: 1.5, borderTop: 1, borderColor: "divider", pt: 2 }}>
      <Typography variant="h6">Best starting class</Typography>
      <Typography variant="body2">
        Compare all 16 starting classes for this weapon and affinity, using the same rune bonuses,
        weapon requirements, hand setting, locks and scaling priority.{" "}
        {request.investment.levelBudget
          ? `Same RL ${request.investment.levelBudget.level} and minimum VIG/MND/END targets before rune bonuses; each class receives its own offensive budget.`
          : "Same paid offensive-point budget, not fixed final Rune Level and VIG/MND/END targets."}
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
            Nonlinear weapons can take longer.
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
                  current?.best
                    ? "Your selected class is already optimal."
                    : "Your current class has not been changed."
                }`
              : "No class can satisfy the current budget and locks."}
          </Alert>
          <Typography variant="caption">
            {request.investment.strategy === "efficient"
              ? "Classes ranked by the selected objective: balanced scaling progress for Status, net numerical return otherwise. Displayed buildup excludes the Arcane bonus. "
              : best
              ? `Priority: ${
                  priorityLabels[best.priority]
                }. Objective changes use the same current-allocation percentage reference for every class. ${
                  current?.result
                    ? `Best versus selected class: ${(
                        best.objectiveGain - current.result.objectiveGain
                      ).toFixed(4)} percentage points.`
                    : ""
                }`
              : ""}{" "}
            All tied best classes are highlighted. Scores are compared before display rounding;
            exact locks may make some classes infeasible.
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
                  {showAR && <th>AR</th>}
                  {showSorcery && <th>Sorcery</th>}
                  {showIncantation && <th>Incantation</th>}
                  {buildupColumns.map(([, key, label]) => (
                    <th key={key}>{label}</th>
                  ))}
                  <th>{"Objective score"}</th>
                  <th>Optimal stats (STR / DEX / INT / FAI / ARC)</th>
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
                        {showAR && <td>{row.result.optimal.ar.toFixed(2)}</td>}
                        {showSorcery && <td>{row.result.optimal.sorcery?.toFixed(2) ?? "—"}</td>}
                        {showIncantation && (
                          <td>{row.result.optimal.incantation?.toFixed(2) ?? "—"}</td>
                        )}
                        {buildupColumns.map(([, key]) => (
                          <td key={key}>
                            {(row.result?.nativeOptimal ?? row.result?.optimal)?.[key]?.toFixed(
                              2,
                            ) ?? "—"}
                          </td>
                        ))}
                        <td>
                          {request.investment.strategy === "efficient"
                            ? row.result.rankingScore.toFixed(2)
                            : signed(row.result.objectiveGain)}
                        </td>
                        <td>{allAttributes.map((a) => row.result!.stats[a]).join(" / ")}</td>
                      </>
                    ) : (
                      <td
                        colSpan={
                          3 +
                          Number(showAR) +
                          Number(showSorcery) +
                          Number(showIncantation) +
                          buildupColumns.length
                        }
                      >
                        {row.reason ?? "Infeasible"}
                      </td>
                    )}
                  </Box>
                ))}
              </tbody>
            </Box>
          </Box>
          <Typography variant="caption">
            Recommendations only: no class, attributes or settings are changed. Select a class
            manually in the main calculator if you wish to explore it.
          </Typography>
        </>
      )}
    </Box>
  );
}
