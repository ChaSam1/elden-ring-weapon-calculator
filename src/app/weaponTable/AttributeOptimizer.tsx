import { useEffect, useRef, useState } from "react";
import { Alert, Box, Button, Checkbox, FormControlLabel, LinearProgress, MenuItem, TextField, Typography } from "@mui/material";
import { allAttributes, type Attribute, type Attributes } from "../../calculator/attributes.ts";
import { allDamageTypes } from "../../calculator/attackPowerTypes.ts";
import type { Weapon } from "../../calculator/weapon.ts";
import { availablePriority, type InvestmentPriority } from "../../calculator/jointInvestment.ts";
import { investmentMinimums, validOptimizerAllocation, type AttributeInvestment } from "../../calculator/attributeInvestment.ts";
import { attackOptions } from "../../calculator/weaponBatch.ts";
import { percentGain, type OptimizerContext, type OptimizerRequest, type OptimizerResponse, type OptimizerResult } from "../../calculator/attributeOptimizer.ts";
import { useHelpTitle } from "../controlHelp.ts";

export interface OptimizerToolsProps {
  optimizerContext: OptimizerContext;
  onApplyOptimized: (stats: Attributes) => void;
  onOptimizerInvestment: (investment: AttributeInvestment) => void;
}
const labels: Record<InvestmentPriority,string>={equal:"Equal priority",ar:"AR priority",spell:"Spell scaling priority"};
const signed=(n:number)=>`${n>=0?"+":""}${n.toFixed(2)}`;

function OptimizerJob({request,onApply}:{request:OptimizerRequest;onApply:(stats:Attributes)=>void}) {
  const help=useHelpTitle();
  const worker=useRef<Worker>();
  const [running,setRunning]=useState(false);
  const [checked,setChecked]=useState(0);
  const [error,setError]=useState("");
  const [result,setResult]=useState<OptimizerResult>();
  useEffect(()=>()=>{worker.current?.terminate();worker.current=undefined;},[]);
  const cancel=()=>{worker.current?.terminate();worker.current=undefined;setRunning(false);};
  const run=()=>{
    cancel();setError("");setChecked(0);setResult(undefined);
    if(typeof Worker==="undefined"){setError("Background workers are unavailable in this browser. No main-thread search was started.");return;}
    try{
      const w=new Worker(new URL("./attributeOptimizer.worker.ts",import.meta.url),{type:"module"});
      worker.current=w;setRunning(true);
      w.onmessage=({data}:MessageEvent<OptimizerResponse>)=>{
        if(worker.current!==w)return;
        if(data.kind==="progress"){setChecked(data.checked);return;}
        cancel();
        if(data.kind==="result"){setResult(data.result);setChecked(data.result.checked);}
        else setError(data.message);
      };
      w.onerror=e=>{if(worker.current===w){cancel();setError(e.message||"Optimizer worker failed.");}};
      w.onmessageerror=()=>{if(worker.current===w){cancel();setError("Optimizer response could not be decoded.");}};
      w.postMessage(request);
    }catch(e){cancel();setError(e instanceof Error?e.message:String(e));}
  };
  const legal=validOptimizerAllocation(request.scenario.attributes,request.investment);
  const floors=investmentMinimums(request.investment);
  return <Box sx={{display:"grid",gap:1.5}}>
    {!legal&&<Alert severity="warning">{request.investment.budget===null?"Enable the attribute point budget in the main calculator first.":"Correct the below-minimum or over-budget attribute values first."}</Alert>}
    <Box sx={{display:"flex",gap:1,flexWrap:"wrap"}}>
      <Button variant="contained" disabled={!legal||running} onClick={run} title={help("Search every legal allocation within the paid-point budget for this weapon and priority.")}>Optimize attribute distribution</Button>
      {running&&<Button variant="outlined" onClick={cancel}>Cancel</Button>}
    </Box>
    {running&&<Box><LinearProgress/><Typography variant="caption">Searching in a background worker · {checked.toLocaleString()} transitions or allocations checked. Nonlinear scaling may take longer; you can cancel.</Typography></Box>}
    {error&&<Alert severity="error">{error}</Alert>}
    {result&&<>
      <Alert severity="success">Best legal allocation found for {labels[result.priority]}. {result.method}; {result.checked.toLocaleString()} search transitions or allocations. {result.paidPoints} / {result.budget} paid points used.</Alert>
      <Box component="table" sx={{width:"100%",textAlign:"right",borderCollapse:"collapse","& td, & th":{p:.5,borderBottom:1,borderColor:"divider"},"& td:first-of-type, & th:first-of-type":{textAlign:"left"}}}>
        <thead><tr><th>Stat</th><th>Protected min.</th><th>Legal min.</th><th>Current</th><th>Optimal</th><th>Change</th></tr></thead>
        <tbody>{allAttributes.map(a=><tr key={a}><td>{a.toUpperCase()}{request.locked.includes(a)?" (locked)":""}</td><td>{floors[a]}</td><td>{result.minimums[a]}</td><td>{request.scenario.attributes[a]}</td><td>{result.stats[a]}</td><td>{result.stats[a]-request.scenario.attributes[a]>0?"+":""}{result.stats[a]-request.scenario.attributes[a]}</td></tr>)}</tbody>
      </Box>
      <Box component="table" sx={{width:"100%",textAlign:"right",borderCollapse:"collapse","& td, & th":{p:.5,borderBottom:1,borderColor:"divider"},"& td:first-of-type, & th:first-of-type":{textAlign:"left"}}}>
        <thead><tr><th>Metric</th><th>Current</th><th>Optimal</th><th>Change</th></tr></thead>
        <tbody>{([['ar','Total AR'],['sorcery','Sorcery scaling'],['incantation','Incantation scaling']] as const).filter(([k])=>k==='ar'?result.current.ar!==0||result.optimal.ar!==0:result.current[k]!==undefined).map(([k,label])=>{
          const current=result.current[k]??0,optimal=result.optimal[k]??0;
          return <tr key={k}><td>{label}</td><td>{current.toFixed(2)}</td><td>{optimal.toFixed(2)}</td><td>{signed(percentGain(optimal,current))}%</td></tr>;
        })}</tbody>
      </Box>
      <Typography>Objective improvement: {signed(result.objectiveGain)}% · Current budget efficiency: {result.efficiency===undefined?"not comparable (requirements unmet)":`${result.efficiency.toFixed(2)}%`}</Typography>
      <Typography variant="caption">Values calculated before in-game display rounding. Percentage changes use a fixed baseline (denominator at least 1, as in joint guidance). The selected objective uses the fixed current allocation as its reference; non-priority metrics can decrease. Efficiency is relative to the best legal result within this budget and locks, not the all-stats-99 maximum.</Typography>
      <Button variant="outlined" disabled={!legal} onClick={()=>onApply(result.stats)} title={help("Apply all five optimized attributes together. Your class, runes, budget and other settings are unchanged.")}>Apply optimized attributes</Button>
    </>}
  </Box>;
}

export function AttributeOptimizer({weapon,optimizerContext,onApplyOptimized,onOptimizerInvestment}:OptimizerToolsProps & {weapon:Weapon}) {
  const help=useHelpTitle();
  const [locked,setLocked]=useState<Attribute[]>([]);
  const {scenario,investment}=optimizerContext;
  const options=attackOptions(weapon,scenario);
  const ar=allDamageTypes.some(t=>(weapon.attack[options.upgradeLevel][t]??0)>0),spell=!!(weapon.sorceryTool||weapon.incantationTool);
  const priority=availablePriority(investment.priority,ar,spell);
  const request:OptimizerRequest={weapon,scenario,investment,locked};
  // Remount only the job when the live scenario or locks change. Old results are
  // immediately ineligible for applying; unmount terminates the obsolete worker.
  const jobKey=JSON.stringify({scenario,investment,locked});
  return <Box sx={{display:"grid",gap:2}}>
    <Typography variant="h6">{weapon.name} +{options.upgradeLevel}</Typography>
    <Typography variant="body2">Search the whole legal paid-point budget, respecting starting class, rune-protected minimums, requirements, hand setting and attribute locks. Entered totals already include rune bonuses.</Typography>
    <TextField select size="small" label="Scaling priority" value={priority} onChange={e=>onOptimizerInvestment({...investment,priority:e.target.value as InvestmentPriority})} title={help("Equal priority averages relative percentage improvements in AR and casting. AR and spell modes maximize only the chosen metric.")}>
      <MenuItem value="equal">Equal priority</MenuItem><MenuItem value="ar" disabled={!ar}>AR priority</MenuItem><MenuItem value="spell" disabled={!spell}>Spell scaling priority</MenuItem>
    </TextField>
    <Typography variant="caption">{!ar&&!spell?"No applicable objective.":!spell?"No casting channel on this weapon; equal uses AR only.":!ar?"No base AR on this weapon; equal uses spell scaling only.":"Equal weights AR % and spell scaling % 50/50; dual casting averages sorcery and incantation percentages."} Changing priority also updates the calculator&apos;s main priority.</Typography>
    <Box><Typography variant="subtitle2">Lock attributes at current values (optional)</Typography><Box sx={{display:"flex",flexWrap:"wrap"}}>{allAttributes.map(a=><FormControlLabel key={a} control={<Checkbox size="small" checked={locked.includes(a)} onChange={(_,checked)=>setLocked(old=>checked?[...old,a]:old.filter(k=>k!==a))}/>} label={`${a.toUpperCase()} ${scenario.attributes[a]}`}/>)}</Box></Box>
    {ar||spell?<OptimizerJob key={jobKey} request={request} onApply={onApplyOptimized}/>:<Alert severity="info">This weapon has neither AR nor casting scaling to optimize.</Alert>}
    <Typography variant="caption" color="text.secondary">Exact within the calculator model, not actual combat DPS. Additive scaling uses dynamic programming; nonlinear influence scaling checks all legal allocations. Changes to the scenario or locks invalidate results. The table&apos;s colour guidance stays a separate fast, bounded search.</Typography>
  </Box>;
}
