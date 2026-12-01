import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Autocomplete, Box, Button, Checkbox, FormControlLabel, LinearProgress, TextField, Typography } from "@mui/material";
import type { Attributes } from "../../calculator/attributes.ts";
import type { WeaponTableRowData } from "./tableTypes.ts";
import type { Weapon } from "../../calculator/weapon.ts";
import type { OptimizerContext } from "../../calculator/attributeOptimizer.ts";
import { physicalAttackTypes, physicalAttackTypeLabel } from "../../calculator/physicalAttackTypes.ts";
import { recommendationGroups, recommendationMeleeTypes, recommendationExcludedIds, type RecommendationFilters, type RecommendationGroup, type RecommendationResponse, type RecommendationResult } from "../../calculator/buildRecommendations.ts";
import { weaponTypeLabels } from "../uiUtils.ts";
export interface RecommendationContext { catalog: readonly Weapon[]; filteredRows: readonly WeaponTableRowData[]; hasRecommendationFilters: boolean; pinnedKeys: readonly string[]; onPin:(id:string)=>void; }
const labels:Record<RecommendationGroup,string>={melee:"Melee weapons",weaponCatalyst:"Weapon catalysts",staff:"Glintstone staves",seal:"Sacred seals",dual:"Dual catalysts"};
const categoryOptions=[...recommendationMeleeTypes].sort((a,b)=>(weaponTypeLabels.get(a)??"").localeCompare(weaponTypeLabels.get(b)??""));
const initialFilters=():RecommendationFilters=>({groups:[...recommendationGroups],physical:[],categories:[]});
export function BuildRecommendations({context,optimizerContext,stats,selectedFamilies}:{context:RecommendationContext;optimizerContext:OptimizerContext;stats:Attributes;selectedFamilies:readonly string[]}){
  const [enabled,setEnabled]=useState(false),[filters,setFilters]=useState(initialFilters),[result,setResult]=useState<RecommendationResult>(),[progress,setProgress]=useState(""),[error,setError]=useState(""),[running,setRunning]=useState(false);
  const worker=useRef<Worker>();
  const stop=()=>{worker.current?.terminate();worker.current=undefined;setRunning(false);};
  const clear=()=>{stop();setResult(undefined);setError("");setProgress("");};
  const [excludeOverride,setExcludeOverride]=useState<boolean>();
  const excludeCurrent=excludeOverride??context.hasRecommendationFilters;
  const excludedIds=useMemo(()=>enabled&&excludeCurrent?recommendationExcludedIds(context.filteredRows.map(([w])=>w),true):[],[enabled,excludeCurrent,context.filteredRows]);
  const excludedKey=JSON.stringify(excludedIds);
  useEffect(()=>{worker.current?.terminate();worker.current=undefined;setResult(undefined);setRunning(false);setError("");setProgress("");return()=>{worker.current?.terminate();worker.current=undefined;};},[context.catalog,excludedKey]);
  const update=(next:RecommendationFilters)=>{clear();setFilters(next);};
  const hasPhysical=enabled&&context.catalog.some(w=>w.physicalAttackTypes!==undefined);
  const run=()=>{
    clear();
    if(typeof Worker==="undefined"){setError("Background workers are unavailable in this browser.");return;}
    try{
      const w=new Worker(new URL("./buildRecommendations.worker.ts",import.meta.url),{type:"module"});worker.current=w;setRunning(true);setProgress("Screening the weapon catalog…");
      w.onmessage=({data}:MessageEvent<RecommendationResponse>)=>{if(worker.current!==w)return;if(data.kind==="progress"){setProgress(data.message);return;}stop();if(data.kind==="result")setResult(data.result);else setError(data.message);};
      w.onerror=e=>{if(worker.current===w){stop();setError(e.message||"Recommendation worker failed.");}};
      w.onmessageerror=()=>{if(worker.current===w){stop();setError("Could not decode recommendations.");}};
      w.postMessage({catalog:context.catalog,excludedIds,selectedFamilies,filters:{...filters,physical:hasPhysical?filters.physical:[]},scenario:{...optimizerContext.scenario,attributes:stats,investedAttributes:stats},investment:optimizerContext.investment});
    }catch(e){stop();setError(e instanceof Error?e.message:String(e));}
  };
  return <Box sx={{display:"grid",gap:1.5,borderTop:1,borderColor:"divider",pt:1.5}}>
    <FormControlLabel control={<Checkbox checked={enabled} onChange={(_,v)=>{clear();setEnabled(v);}}/>} label="Show Build Synergy Recommendations"/>
    {enabled&&<>
      <Typography variant="body2">Find up to two compatible items per equipment group using the recommended attributes. Selected weapon families are always excluded. Search the whole catalog by default when no weapon, affinity, category or numeric browsing filter is active. Nothing is applied automatically.</Typography>
      <FormControlLabel control={<Checkbox size="small" checked={excludeCurrent} onChange={(_,v)=>{clear();setExcludeOverride(v);}}/>} label="Exclude weapons already in main table results"/>
      <Typography variant="caption">Automatically enabled for explicit browsing filters, not Effective only or DLC alone. Turn it off to search all compatible equipment, including off-page table results.</Typography>
      <Box><Typography variant="subtitle2">Equipment groups</Typography><Box sx={{display:"flex",flexWrap:"wrap"}}>{recommendationGroups.map(g=><FormControlLabel key={g} control={<Checkbox size="small" checked={filters.groups.includes(g)} onChange={(_,v)=>update({...filters,groups:v?[...filters.groups,g]:filters.groups.filter(x=>x!==g)})}/>} label={labels[g]}/>)}</Box></Box>
      {(filters.groups.includes("melee")||filters.groups.includes("weaponCatalyst"))&&<>
        <Box><Typography variant="subtitle2">Physical attack types (any selected)</Typography><Box sx={{display:"flex",flexWrap:"wrap"}}>{physicalAttackTypes.map(t=><FormControlLabel key={t} control={<Checkbox size="small" disabled={!hasPhysical} checked={hasPhysical&&filters.physical.includes(t)} onChange={(_,v)=>update({...filters,physical:v?[...filters.physical,t]:filters.physical.filter(x=>x!==t)})}/>} label={physicalAttackTypeLabel(t)}/>)}</Box></Box>
        {!hasPhysical&&<Alert severity="info">Physical attack-type metadata is not in the loaded database. Regenerate the Reforged data to enable this filter; unknown types are never guessed.</Alert>}
        <Autocomplete multiple size="small" options={categoryOptions} value={filters.categories} getOptionLabel={t=>weaponTypeLabels.get(t)??String(t)} onChange={(_,categories)=>update({...filters,categories})} renderInput={params=><TextField {...params} label="Focus weapon categories" placeholder="All categories"/>}/>
        <Typography variant="caption">These filters only affect melee weapons and weapon catalysts. Match any selected attack type and any selected category. Attack types follow the equipment menu, not every animation. True is Reforged’s repurposed Standard slot; critical attacks are not inferred from these tags. Dedicated casting tools are unaffected.</Typography>
      </>}
      <Box sx={{display:"flex",flexWrap:"wrap",gap:1}}><Button variant="outlined" disabled={!filters.groups.length||running} onClick={run}>Find recommendations</Button><Button onClick={()=>{setExcludeOverride(undefined);update(initialFilters());}}>Clear recommendation filters</Button>{running&&<Button onClick={stop}>Cancel</Button>}</Box>
      {running&&<Box><LinearProgress/><Typography variant="caption">{progress}</Typography></Box>}
      {error&&<Alert severity="error">{error}</Alert>}
      {result&&<>
        {!result.items.length&&<Alert severity="info">{excludeCurrent?"No compatible equipment outside your current table results. Turn off the exclusion above to search the full catalog, or broaden the recommendation filters.":"No compatible scaling equipment matched the selected recommendation filters and optimized attributes. Try more equipment groups or broader category/attack-type filters."}</Alert>}
        {recommendationGroups.map(g=>{const items=result.items.filter(x=>x.group===g);return items.length>0&&<Box key={g} sx={{display:"grid",gap:1}}><Typography variant="subtitle2">{labels[g]}</Typography>{items.map(w=><Box key={w.id} sx={{border:1,borderColor:"divider",borderRadius:1,p:1,display:"grid",gap:.5}}><Typography>{w.name} +{w.upgrade}</Typography><Typography variant="caption">{weaponTypeLabels.get(w.type)}{w.physical?.length?` · ${w.physical.map(physicalAttackTypeLabel).join(" / ")}`:""}</Typography><Typography variant="body2">{[...((g==="melee"||g==="weaponCatalyst")?[`AR ${w.metrics.ar.toFixed(2)}`]:[]),...(w.metrics.sorcery!==undefined?[`Sorcery ${w.metrics.sorcery.toFixed(2)}`]:[]),...(w.metrics.incantation!==undefined?[`Incantation ${w.metrics.incantation.toFixed(2)}`]:[])].join(" · ")}</Typography><Typography variant="caption">Scaling utilization {w.utilization.toFixed(1)}%{w.efficiency!==undefined?` · Budget efficiency ${w.efficiency.toFixed(1)}%`:" · Screening estimate only"}</Typography><Box><Button size="small" onClick={()=>context.onPin(w.id)}>{context.pinnedKeys.includes(w.id)?"Unpin":"Pin for comparison"}</Button></Box></Box>)}</Box>;})}
        <Typography variant="caption">Heuristic recommendations: {result.screened.toLocaleString()} compatible scaling variants screened, {result.compared} shortlisted variants budget-optimized. {result.nonlinearSkipped>0?`${result.nonlinearSkipped} nonlinear shortlisted variants use a screening estimate only. `:""}Budget efficiency compares against a separate optimum under the same full offensive budget, without locks; scaling utilization compares scaling contribution against all attributes at 99. Output is normalized within weapon category. Not a DPS ranking or an exhaustive global recommendation.</Typography>
      </>}
    </>}
  </Box>;
}
