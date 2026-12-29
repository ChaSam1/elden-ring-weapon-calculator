import { useHelpTitle } from "../controlHelp.ts";
import { measureWork } from "../performanceMetrics.ts";
import { useMemo, useState } from "react";
import { Box, Typography, TextField, MenuItem } from "@mui/material";
import { minimumAttributes, type Attribute } from "../../calculator/attributes.ts";
import { allDamageTypes, type AttackPowerType } from "../../calculator/calculator.ts";
import { damageTypeLabels } from "../uiUtils.ts";
import type { WeaponTableRowData } from "./tableTypes.ts";
import {
  baseAR,
  totalAR,
  insightAttributes,
  getARProfile,
  insightMetric,
  metricDefinitions,
} from "./weaponInsights.ts";
import { fmt } from "./insightFormatting.ts";

function Graph({
  points,
  current,
  label,
  markers = [],
}: {
  points: { level: number; ar: number; base: number }[];
  current: number;
  label: string;
  markers?: { level: number; color: string; label: string }[];
}) {
  if (!points.length) return <Typography>No data available.</Typography>;
  const first = points[0].level,
    last = points[points.length - 1].level;
  const low = Math.min(...points.flatMap((p) => [p.ar, p.base])),
    high = Math.max(...points.flatMap((p) => [p.ar, p.base]));
  const x = (n: number) => 55 + ((n - first) / Math.max(1, last - first)) * 605;
  const y = (n: number) => 238 - ((n - low) / Math.max(1, high - low)) * 205;
  const currentPoint = points.find((p) => p.level === current);
  return (
    <Box sx={{ width: "100%", overflow: "auto" }}>
      <svg
        viewBox="0 0 690 280"
        role="img"
        aria-label={label}
        style={{ width: "100%", minWidth: 300 }}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((v) => {
          const n = low + (high - low) * v;
          return (
            <g key={v}>
              <line x1="55" x2="660" y1={y(n)} y2={y(n)} stroke="currentColor" opacity=".15" />
              <text x="48" y={y(n) + 4} textAnchor="end" fill="currentColor" fontSize="11">
                {n.toFixed(1)}
              </text>
            </g>
          );
        })}
        {markers
          .filter((m) => m.level >= first && m.level <= last)
          .map((m) => (
            <g key={m.label + m.level}>
              <line
                x1={x(m.level)}
                x2={x(m.level)}
                y1="28"
                y2="238"
                stroke={m.color}
                strokeDasharray="4 3"
              />
              <title>
                {m.label}: {m.level}
              </title>
            </g>
          ))}
        <polyline
          points={points.map((p) => `${x(p.level)},${y(p.base)}`).join(" ")}
          fill="none"
          stroke="#999"
          strokeDasharray="5 4"
        />
        <polyline
          points={points.map((p) => `${x(p.level)},${y(p.ar)}`).join(" ")}
          fill="none"
          stroke="#dda34c"
          strokeWidth="2.5"
        />
        {currentPoint && (
          <circle
            cx={x(current)}
            cy={y(currentPoint.ar)}
            r="5"
            fill="#dda34c"
            stroke="currentColor"
          >
            <title>
              {current}: {fmt(currentPoint.ar)}
            </title>
          </circle>
        )}
        {[
          ...new Set([
            first,
            Math.round(first + (last - first) / 4),
            Math.round((first + last) / 2),
            Math.round(first + (last - first) * 0.75),
            last,
          ]),
        ].map((v) => (
          <text key={v} x={x(v)} y="255" textAnchor="middle" fill="currentColor" fontSize="11">
            {v}
          </text>
        ))}
        <text x="355" y="274" textAnchor="middle" fill="currentColor" fontSize="12">
          {label}
        </text>
      </svg>
    </Box>
  );
}
export function WeaponAnalysis({ row }: { row: WeaponTableRowData }) {
  const help = useHelpTitle();
  const [w, r] = row;
  const [attribute, setAttribute] = useState<Attribute>("str");
  const [mode, setMode] = useState("ar");
  const [damageType, setDamageType] = useState("total");
  const min = minimumAttributes[attribute];
  const isUpgrade = mode === "upgrade";
  const profile = useMemo(
    () =>
      measureWork("analysis graph", () =>
        isUpgrade
          ? w.attack.map((_, level) => {
              const sample = r.evaluateWeaponScenario?.({}, level);
              return { level, ar: sample ? totalAR(sample) : 0, base: sample ? baseAR(sample) : 0 };
            })
          : getARProfile(r, attribute, min),
      ),
    [w, r, attribute, min, isUpgrade],
  );
  const points =
    mode === "marginal"
      ? profile
          .slice(0, -1)
          .map((p, i) => ({ level: p.level, ar: profile[i + 1].ar - p.ar, base: 0 }))
      : profile;
  const level =
    mode === "upgrade" ? r.upgradeLevel : r.getNextPointARGain?.(attribute)?.level ?? min;
  const caps = mode === "upgrade" ? undefined : r.getScalingEfficiency?.(undefined, attribute);
  const markers = (caps?.title ?? "").split("\n").flatMap((line) => {
    const match = line.match(
      /^(Estimated soft caps|Severe diminishing returns|Practical hard cap|Mathematical hard cap):\s*([\d, ]+)/,
    );
    if (!match) return [];
    return match[2].split(",").map((n) => ({
      level: Number(n.trim()),
      color: match[1].startsWith("Estimated")
        ? "#cda322"
        : match[1].startsWith("Severe")
        ? "#ef8e3c"
        : "#999",
      label: match[1],
    }));
  });
  const traced = useMemo(() => r.evaluateWeaponScenario?.({}, r.upgradeLevel, true), [r]);
  const types = damageType === "total" ? allDamageTypes : [Number(damageType) as AttackPowerType];
  const contribution = insightAttributes.map((a) =>
    types.reduce<number>((sum, t) => sum + (traced?.attributeARContributions?.[t]?.[a] ?? 0), 0),
  );
  const scaling = types.reduce<number>(
    (sum, t) => sum + (r.attackPower[t] ?? 0) - (r.baseAttackPower[t] ?? 0),
    0,
  );
  const residual = scaling - contribution.reduce<number>((a, b) => a + b, 0);
  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Typography variant="h6">
        {w.name} +{r.upgradeLevel}
      </Typography>
      {r.remainingAttributePoints !== undefined && (
        <Typography variant="caption" color="text.secondary">
          Budget: {r.remainingAttributePoints} points left. Graphs and all-stats-99 metrics are
          unrestricted theoretical references; joint budget and transfer guidance is shown in
          scaling tooltips.
        </Typography>
      )}
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        <TextField
          select
          size="small"
          label="Graph"
          title={help("Choose total AR, marginal next-point AR or upgrade progression.")}
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          sx={{ minWidth: 170 }}
        >
          {[
            ["ar", "Total AR"],
            ["marginal", "Next-point AR"],
            ["upgrade", "Upgrade progression"],
          ].map(([v, l]) => (
            <MenuItem key={v} value={v}>
              {l}
            </MenuItem>
          ))}
        </TextField>
        {mode !== "upgrade" && (
          <TextField
            select
            size="small"
            label="Attribute"
            title={help("Vary this attribute while keeping other attributes fixed.")}
            value={attribute}
            onChange={(e) => setAttribute(e.target.value as Attribute)}
          >
            {insightAttributes.map((a) => (
              <MenuItem key={a} value={a}>
                {a.toUpperCase()}
              </MenuItem>
            ))}
          </TextField>
        )}
      </Box>
      <Graph
        points={points}
        current={level}
        label={mode === "upgrade" ? "Weapon upgrade" : attribute.toUpperCase()}
        markers={markers}
      />
      <Typography variant="caption">
        Gold: {mode === "marginal" ? "unrounded AR from the next point" : "total unrounded AR"}.
        Grey dashed: {mode === "marginal" ? "zero" : "base AR"}. Other attributes and hand setting
        are unchanged. Unmet requirements can produce jumps. Hover cap lines for labels.
      </Typography>
      {caps && (
        <Typography
          component="pre"
          variant="caption"
          sx={{ whiteSpace: "pre-wrap", fontFamily: "inherit", m: 0 }}
        >
          {caps.title}
        </Typography>
      )}
      <Box
        sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 1 }}
      >
        {[
          ["Current AR", totalAR(r)],
          ["AR at all stats 99", insightMetric(row, "maxWeaponAR")],
          ["AR remaining", insightMetric(row, "remainingWeaponAR")],
        ].map(([label, n]) => (
          <Box key={String(label)}>
            <Typography variant="caption">{label}</Typography>
            <Typography variant="h6">{fmt(Number(n))}</Typography>
          </Box>
        ))}
      </Box>
      <Typography variant="subtitle1">Attribute damage contributions</Typography>
      <TextField
        select
        size="small"
        label="Damage type"
        title={help("Choose which damage type to use in the attribute contribution breakdown.")}
        value={damageType}
        onChange={(e) => setDamageType(e.target.value)}
      >
        <MenuItem value="total">All damage types</MenuItem>
        {allDamageTypes.map((t) => (
          <MenuItem key={t} value={String(t)}>
            {damageTypeLabels.get(t) ?? String(t)}
          </MenuItem>
        ))}
      </TextField>
      {traced?.attributeARContributions ? (
        <Box sx={{ display: "grid", gap: 0.5 }}>
          {insightAttributes.map((a, i) => (
            <Box
              key={a}
              sx={{
                display: "grid",
                gridTemplateColumns: "45px 1fr 75px",
                gap: 1,
                alignItems: "center",
              }}
            >
              <Typography variant="body2">{a.toUpperCase()}</Typography>
              <Box sx={{ height: 7, bgcolor: "action.hover" }}>
                <Box
                  sx={{
                    height: 7,
                    width: `${
                      (100 * Math.abs(contribution[i])) / Math.max(1, ...contribution.map(Math.abs))
                    }%`,
                    bgcolor: contribution[i] < 0 ? "error.main" : "primary.main",
                  }}
                />
              </Box>
              <Typography variant="body2" align="right">
                {fmt(contribution[i])}
              </Typography>
            </Box>
          ))}
          <Typography variant="body2">
            Requirement penalty / other scaling adjustment: {fmt(residual)}
          </Typography>
          <Typography variant="body2">Total scaling AR: {fmt(scaling)}</Typography>
        </Box>
      ) : (
        <Typography>Breakdown unavailable.</Typography>
      )}
      <Typography variant="subtitle1">Efficiency metrics</Typography>
      {metricDefinitions.map(([key, , label]) => (
        <Box key={key} sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
          <Typography variant="body2">{label}</Typography>
          <Typography variant="body2">{fmt(insightMetric(row, key))}</Typography>
        </Box>
      ))}
    </Box>
  );
}
