import { availablePriority, normalizePriority } from "../calculator/jointInvestment.ts";
import { memo } from "react";
import { Box, Button, Checkbox, FormControlLabel, MenuItem, TextField, Typography } from "@mui/material";
import { getStartingClass, startingClasses } from "../calculator/startingClasses.ts";
import { allAttributes, type Attributes } from "../calculator/attributes.ts";
import { investmentMinimums, maxAttributeBudget, spentAttributePoints, type AttributeInvestment } from "../calculator/attributeInvestment.ts";
import NumberTextField from "./NumberTextField.tsx";
import { useHelpTitle } from "./controlHelp.ts";

interface Props {
  attributes: Attributes;
  investment: AttributeInvestment;
  objectives: { ar: boolean; spell: boolean };
  onChange(value: AttributeInvestment): void;
  onReset(): void;
}
export const AttributeInvestmentPanel = memo(function AttributeInvestmentPanel({ attributes, investment, objectives, onChange, onReset }: Props) {
  const help = useHelpTitle();
  const { budget, graftedRunesEnabled, graftedRunes } = investment;
  const selectedClass = getStartingClass(investment.startingClass);
  const spent = spentAttributePoints(attributes, investment);
  const floors = investmentMinimums(investment);
  const belowFloor = allAttributes.filter(a => attributes[a] < floors[a]);
  return <Box sx={{ gridColumn: "1 / -1", display: "grid", gap: 1, border: 1, borderColor: "divider", borderRadius: 1, p: 1.5 }}>
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
      <TextField select size="small" label="Starting class" sx={{ minWidth: 210 }} value={investment.startingClass}
        onChange={e => onChange({ ...investment, startingClass: e.target.value })}
        title={help("Choose your Reforged starting class to set minimum stats and paid-point accounting. Entered stats and budget stay unchanged; reset explicitly to use the new minimums.")}>
        <MenuItem value="unrestricted">Unrestricted (global minimums)</MenuItem>
        {startingClasses.map(c => <MenuItem key={c.id} value={c.id}>{c.label} (RL {c.level})</MenuItem>)}
      </TextField>
      <Button size="small" onClick={onReset} title={help("Reset the five entered stats to class minimums plus selected rune levels.")}>Reset stats to minimum</Button>
      {selectedClass && <Typography variant="caption" color="text.secondary">Starting RL {selectedClass.level} · VIG {selectedClass.vigor} · MND {selectedClass.mind} · END {selectedClass.endurance} (reference only)</Typography>}
    </Box>
    <Typography variant="caption" color="text.secondary">Protected minimums: {allAttributes.map(a => `${a.toUpperCase()} ${floors[a]}`).join(" · ")}. Includes selected rune levels. Entered stats are not automatically changed when you switch classes or runes.</Typography>
    {belowFloor.length > 0 && <Typography variant="caption" color="error.main">{belowFloor.map(a => `${a.toUpperCase()} must be at least ${floors[a]}`).join(" · ")}. Correct these entered totals or reset to enable joint guidance.</Typography>}
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 2 }}>
      <FormControlLabel title={help("Limit paid offensive attribute points above the selected starting class and rune-adjusted minimums. Colours compare combined allocations and point transfers.")}
        control={<Checkbox size="small" checked={budget !== null} onChange={e => onChange({ ...investment, budget: e.target.checked ? spent : null })}/>}
        label="Attribute point budget" />
      <FormControlLabel title={help("Mark up to four rune levels already included in each entered stat as non-transferable. Does not add levels or change displayed weapon values.")}
        control={<Checkbox size="small" checked={graftedRunesEnabled} onChange={e => onChange({ ...investment, graftedRunesEnabled: e.target.checked })}/>}
        label="Grafted Rune bonuses (prediction only)" />
    </Box>
    {budget !== null && <>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
        <TextField select size="small" label="Scaling priority" sx={{ minWidth: 205 }}
          value={availablePriority(investment.priority, objectives.ar, objectives.spell)}
          onChange={e => onChange({ ...investment, priority: normalizePriority(e.target.value) })}
          title={help("Rank combined attribute allocations by equal relative AR and spell scaling gains, AR alone, or spell scaling alone. Only applicable objectives are available for matching weapons.")}>
          <MenuItem value="equal">Equal priority</MenuItem>
          <MenuItem value="ar" disabled={!objectives.ar}>AR priority</MenuItem>
          <MenuItem value="spell" disabled={!objectives.spell}>Spell scaling priority</MenuItem>
        </TextField>
        <Typography variant="caption" color="text.secondary">{!objectives.ar && !objectives.spell ? "No matching weapons with AR or spell scaling." : !objectives.spell ? "No casting weapons in the current results." : !objectives.ar ? "No AR weapons in the current results." : "Equal priority balances relative gains in both; single-purpose weapons use their applicable objective."}</Typography>
      </Box>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, alignItems: "center" }}>
        <NumberTextField label="Offensive points" size="small" value={budget} min={0} max={maxAttributeBudget}
          onChange={v => onChange({ ...investment, budget: v })} sx={{ width: 140 }}
          title={help("Paid points above the five minimums, excluding selected rune bonuses. Not character level; reserve Vigor, Mind and Endurance separately.")}/>
        <Typography variant="body2" color={spent > budget ? "error.main" : "text.primary"}>
          {spent} / {budget} spent · {spent > budget ? `${spent - budget} over budget` : `${budget - spent} remaining`}
        </Typography>
      </Box>
      <Typography variant="caption" color={spent > budget ? "error.main" : "text.secondary"}>
        {spent > budget ? "Over budget: lower invested stats or raise the budget. Displayed AR is for the current allocation, not a legal budget result." : "Paid points above the class and rune-adjusted minimums. Colours compare joint plans (up to five added or transferred points), even when the budget is fully spent. Grey = no improving plan found, not necessarily a hard cap. Hover for recommended changes; this is a bounded search, not a global optimizer."}
      </Typography>
    </>}
    {graftedRunesEnabled && <>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {allAttributes.map(a => <TextField key={a} select size="small" sx={{ minWidth: 83 }} label={a.toUpperCase() + " rune"}
          title={help("Rune levels already included in the entered stat. These free levels are excluded from paid points and cannot be transferred.")}
          value={graftedRunes[a]} onChange={e => onChange({ ...investment, graftedRunes: { ...graftedRunes, [a]: Number(e.target.value) } })}>
          {[0,1,2,3,4].map(n => <MenuItem key={n} value={n}>+{n}</MenuItem>)}
        </TextField>)}
      </Box>
      <Typography variant="caption" color="text.secondary">Enter your in-game totals including runes. No bonus is added again; only paid points may be transferred.</Typography>
    </>}
  </Box>;
});
