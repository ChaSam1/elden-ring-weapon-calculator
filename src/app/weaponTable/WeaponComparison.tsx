import { useHelpTitle } from "../controlHelp.ts";
import { Box, Button, Typography } from "@mui/material";
import { allDamageTypes, allStatusTypes } from "../../calculator/calculator.ts";
import { damageTypeLabels } from "../uiUtils.ts";
import type { WeaponTableRowData } from "./tableTypes.ts";
import {
  totalAR,
  effectivePoise,
  effectiveCrit,
  effectiveStamina,
  insightMetric,
  weaponKey,
} from "./weaponInsights.ts";
import { fmt } from "./insightFormatting.ts";

const comparisonMetrics: {
  label: string;
  value: (r: WeaponTableRowData) => number | undefined;
  lower?: boolean;
}[] = [
  { label: "Total AR", value: (r) => totalAR(r[1]) },
  { label: "Weight", value: (r) => r[0].weight, lower: true },
  { label: "Effective poise", value: effectivePoise },
  { label: "Effective critical rating", value: effectiveCrit },
  { label: "Effective stamina cost %", value: (r) => effectiveStamina(r) * 100, lower: true },
  { label: "AR / weight", value: (r) => insightMetric(r, "arPerWeight") },
  ...allDamageTypes.map((t) => ({
    label: damageTypeLabels.get(t) ?? String(t),
    value: (r: WeaponTableRowData) => r[1].attackPower[t] ?? 0,
  })),
  ...allStatusTypes.map((t) => ({
    label: damageTypeLabels.get(t) ?? String(t),
    value: (r: WeaponTableRowData) => r[1].attackPower[t] ?? 0,
  })),
];
export function Compare({
  rows,
  onRemove,
}: {
  rows: readonly WeaponTableRowData[];
  onRemove: (id: string) => void;
}) {
  const help = useHelpTitle();
  if (!rows.length)
    return (
      <Typography variant="body2">
        Pin weapons using the selection below. Pinned weapons remain here even when filters change.
      </Typography>
    );
  return (
    <Box sx={{ overflowX: "auto" }}>
      <Box
        component="table"
        sx={{
          width: "100%",
          borderCollapse: "collapse",
          "& td, & th": { p: 1, borderBottom: 1, borderColor: "divider", textAlign: "right" },
          "& td:first-of-type, & th:first-of-type": { textAlign: "left" },
        }}
      >
        <thead>
          <tr>
            <th>Property</th>
            {rows.map(([w, r]) => (
              <th key={weaponKey(w)}>
                {w.name} +{r.upgradeLevel}
                <br />
                <Button
                  title={help("Remove this weapon from the pinned comparison and favourites.")}
                  size="small"
                  onClick={() => onRemove(weaponKey(w))}
                >
                  Unpin
                </Button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {comparisonMetrics.map((m) => {
            const values = rows.map(m.value);
            if (
              values.every((v) => !v) &&
              allStatusTypes.some((t) => damageTypeLabels.get(t) === m.label)
            )
              return null;
            const valid = values.filter((v): v is number => v !== undefined && Number.isFinite(v));
            const best = (m.lower ? Math.min : Math.max)(...valid);
            return (
              <tr key={m.label}>
                <td>{m.label}</td>
                {values.map((v, i) => (
                  <Box
                    component="td"
                    key={i}
                    sx={{
                      color:
                        valid.length > 1 && v === best && valid.some((n) => n !== best)
                          ? "success.main"
                          : undefined,
                    }}
                  >
                    {fmt(v)}
                  </Box>
                ))}
              </tr>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}
