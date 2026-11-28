import { measureWork } from "../performanceMetrics.ts";
import { memo, useMemo, useState } from "react";
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions, Typography, TextField, MenuItem } from "@mui/material";
import { minimumAttributes, type Attribute } from "../../calculator/attributes.ts";
import { allDamageTypes, allStatusTypes, type AttackPowerType } from "../../calculator/calculator.ts";
import { damageTypeLabels } from "../uiUtils.ts";
import type { WeaponTableRowData } from "./WeaponTable.tsx";
import { baseAR, totalAR, effectivePoise, effectiveCrit, effectiveStamina, insightAttributes, getARProfile, insightMetric, metricDefinitions, weaponKey, exportWeaponRows, type NumericFilters } from "./weaponInsights.ts";
const fmt=(n:number|undefined)=>n===undefined||!Number.isFinite(n)?"—":n.toFixed(2);
function Graph({points, current, label, markers=[]}:{points:{level:number;ar:number;base:number}[];current:number;label:string;markers?:{level:number;color:string;label:string}[]}) {
  if(!points.length)return <Typography>No data available.</Typography>;
  const first=points[0].level,last=points[points.length-1].level;
  const low=Math.min(...points.flatMap(p=>[p.ar,p.base])), high=Math.max(...points.flatMap(p=>[p.ar,p.base]));
  const x=(n:number)=>55+(n-first)/Math.max(1,last-first)*605;
  const y=(n:number)=>238-(n-low)/Math.max(1,high-low)*205;
  const currentPoint=points.find(p=>p.level===current);
  return <Box sx={{width:"100%",overflow:"auto"}}><svg viewBox="0 0 690 280" role="img" aria-label={label} style={{width:"100%",minWidth:300}}>
    {[0,.25,.5,.75,1].map(v=>{const n=low+(high-low)*v;return <g key={v}><line x1="55" x2="660" y1={y(n)} y2={y(n)} stroke="currentColor" opacity=".15"/><text x="48" y={y(n)+4} textAnchor="end" fill="currentColor" fontSize="11">{n.toFixed(1)}</text></g>})}
    {markers.filter(m=>m.level>=first&&m.level<=last).map(m=><g key={m.label+ m.level}><line x1={x(m.level)} x2={x(m.level)} y1="28" y2="238" stroke={m.color} strokeDasharray="4 3"/><title>{m.label}: {m.level}</title></g>)}
    <polyline points={points.map(p=>`${x(p.level)},${y(p.base)}`).join(" ")} fill="none" stroke="#999" strokeDasharray="5 4"/>
    <polyline points={points.map(p=>`${x(p.level)},${y(p.ar)}`).join(" ")} fill="none" stroke="#dda34c" strokeWidth="2.5"/>
    {currentPoint&&<circle cx={x(current)} cy={y(currentPoint.ar)} r="5" fill="#dda34c" stroke="currentColor"><title>{current}: {fmt(currentPoint.ar)}</title></circle>}
    {[...new Set([first,Math.round(first+(last-first)/4),Math.round((first+last)/2),Math.round(first+(last-first)*.75),last])].map(v=><text key={v} x={x(v)} y="255" textAnchor="middle" fill="currentColor" fontSize="11">{v}</text>)}
    <text x="355" y="274" textAnchor="middle" fill="currentColor" fontSize="12">{label}</text>
  </svg></Box>;
}
function WeaponAnalysis({row}:{row:WeaponTableRowData}) {
  const [w,r]=row;
  const [attribute,setAttribute]=useState<Attribute>("str"); const [mode,setMode]=useState("ar"); const [damageType,setDamageType]=useState("total");
  const min=minimumAttributes[attribute];
  const isUpgrade = mode === "upgrade";
  const profile=useMemo(()=>measureWork("analysis graph", () => isUpgrade?w.attack.map((_,level)=>{const sample=r.evaluateWeaponScenario?.({},level);return {level,ar:sample?totalAR(sample):0,base:sample?baseAR(sample):0};}):getARProfile(r,attribute,min)),[w,r,attribute,min,isUpgrade]);
  const points=mode==="marginal"?profile.slice(0,-1).map((p,i)=>({level:p.level,ar:profile[i+1].ar-p.ar,base:0})):profile;
  const level=mode==="upgrade"?r.upgradeLevel:r.getNextPointARGain?.(attribute)?.level??min;
  const caps=mode==="upgrade"?undefined:r.getScalingEfficiency?.(undefined,attribute);
  const markers=(caps?.title??"").split("\n").flatMap(line=>{const match=line.match(/^(Estimated soft caps|Severe diminishing returns|Practical hard cap|Mathematical hard cap):\s*([\d, ]+)/);if(!match)return [];return match[2].split(",").map(n=>({level:Number(n.trim()),color:match[1].startsWith("Estimated")?"#cda322":match[1].startsWith("Severe")?"#ef8e3c":"#999",label:match[1]}));});
  const traced=useMemo(()=>r.evaluateWeaponScenario?.({},r.upgradeLevel,true),[r]);
  const types=damageType==="total"?allDamageTypes:[Number(damageType) as AttackPowerType];
  const contribution=insightAttributes.map(a=>types.reduce<number>((sum,t)=>sum+(traced?.attributeARContributions?.[t]?.[a]??0),0));
  const scaling=types.reduce<number>((sum,t)=>sum+(r.attackPower[t]??0)-(r.baseAttackPower[t]??0),0);
  const residual=scaling-contribution.reduce<number>((a,b)=>a+b,0);
  return <Box sx={{display:"grid",gap:2}}>
    <Typography variant="h6">{w.name} +{r.upgradeLevel}</Typography>
    <Box sx={{display:"flex",flexWrap:"wrap",gap:1}}>
      <TextField select size="small" label="Graph" value={mode} onChange={e=>setMode(e.target.value)} sx={{minWidth:170}}>{[["ar","Total AR"],["marginal","Next-point AR"],["upgrade","Upgrade progression"]].map(([v,l])=><MenuItem key={v} value={v}>{l}</MenuItem>)}</TextField>
      {mode!=="upgrade"&&<TextField select size="small" label="Attribute" value={attribute} onChange={e=>setAttribute(e.target.value as Attribute)}>{insightAttributes.map(a=><MenuItem key={a} value={a}>{a.toUpperCase()}</MenuItem>)}</TextField>}
    </Box>
    <Graph points={points} current={level} label={mode==="upgrade"?"Weapon upgrade":attribute.toUpperCase()} markers={markers}/>
    <Typography variant="caption">Gold: {mode==="marginal"?"unrounded AR from the next point":"total unrounded AR"}. Grey dashed: {mode==="marginal"?"zero":"base AR"}. Other attributes and hand setting are unchanged. Unmet requirements can produce jumps. Hover cap lines for labels.</Typography>
    {caps&&<Typography component="pre" variant="caption" sx={{whiteSpace:"pre-wrap",fontFamily:"inherit",m:0}}>{caps.title}</Typography>}
    <Box sx={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:1}}>{[["Current AR",totalAR(r)],["AR at all stats 99",insightMetric(row,"maxWeaponAR")],["AR remaining",insightMetric(row,"remainingWeaponAR")]].map(([label,n])=><Box key={String(label)}><Typography variant="caption">{label}</Typography><Typography variant="h6">{fmt(Number(n))}</Typography></Box>)}</Box>
    <Typography variant="subtitle1">Attribute damage contributions</Typography>
    <TextField select size="small" label="Damage type" value={damageType} onChange={e=>setDamageType(e.target.value)}><MenuItem value="total">All damage types</MenuItem>{allDamageTypes.map(t=><MenuItem key={t} value={String(t)}>{damageTypeLabels.get(t)??String(t)}</MenuItem>)}</TextField>
    {traced?.attributeARContributions?<Box sx={{display:"grid",gap:.5}}>{insightAttributes.map((a,i)=><Box key={a} sx={{display:"grid",gridTemplateColumns:"45px 1fr 75px",gap:1,alignItems:"center"}}><Typography variant="body2">{a.toUpperCase()}</Typography><Box sx={{height:7,bgcolor:"action.hover"}}><Box sx={{height:7,width:`${100*Math.abs(contribution[i])/Math.max(1,...contribution.map(Math.abs))}%`,bgcolor:contribution[i]<0?"error.main":"primary.main"}}/></Box><Typography variant="body2" align="right">{fmt(contribution[i])}</Typography></Box>)}<Typography variant="body2">Requirement penalty / other scaling adjustment: {fmt(residual)}</Typography><Typography variant="body2">Total scaling AR: {fmt(scaling)}</Typography></Box>:<Typography>Breakdown unavailable.</Typography>}
    <Typography variant="subtitle1">Efficiency metrics</Typography>
    {metricDefinitions.map(([key,,label])=><Box key={key} sx={{display:"flex",justifyContent:"space-between",gap:2}}><Typography variant="body2">{label}</Typography><Typography variant="body2">{fmt(insightMetric(row,key))}</Typography></Box>)}
  </Box>;
}
const comparisonMetrics: {label:string;value:(r:WeaponTableRowData)=>number|undefined;lower?:boolean}[]=[{label:"Total AR",value:r=>totalAR(r[1])},{label:"Weight",value:r=>r[0].weight,lower:true},{label:"Effective poise",value:effectivePoise},{label:"Effective critical rating",value:effectiveCrit},{label:"Effective stamina cost %",value:r=>effectiveStamina(r)*100,lower:true},{label:"AR / weight",value:r=>insightMetric(r,"arPerWeight")},...allDamageTypes.map(t=>({label:damageTypeLabels.get(t)??String(t),value:(r:WeaponTableRowData)=>r[1].attackPower[t]??0})),...allStatusTypes.map(t=>({label:damageTypeLabels.get(t)??String(t),value:(r:WeaponTableRowData)=>r[1].attackPower[t]??0}))];
function Compare({rows,onRemove}:{rows:readonly WeaponTableRowData[];onRemove:(id:string)=>void}) {
  if(!rows.length)return <Typography variant="body2">Pin weapons using the selection below. Pinned weapons remain here even when filters change.</Typography>;
  return <Box sx={{overflowX:"auto"}}><Box component="table" sx={{width:"100%",borderCollapse:"collapse","& td, & th":{p:1,borderBottom:1,borderColor:"divider",textAlign:"right"},"& td:first-of-type, & th:first-of-type":{textAlign:"left"}}}><thead><tr><th>Property</th>{rows.map(([w,r])=><th key={weaponKey(w)}>{w.name} +{r.upgradeLevel}<br/><Button size="small" onClick={()=>onRemove(weaponKey(w))}>Unpin</Button></th>)}</tr></thead><tbody>{comparisonMetrics.map(m=>{const values=rows.map(m.value);if(values.every(v=>!v)&&allStatusTypes.some(t=>damageTypeLabels.get(t)===m.label))return null;const valid=values.filter((v):v is number=>v!==undefined&&Number.isFinite(v));const best=(m.lower?Math.min:Math.max)(...valid);return <tr key={m.label}><td>{m.label}</td>{values.map((v,i)=><Box component="td" key={i} sx={{color:valid.length>1&&v===best&&valid.some(n=>n!==best)?"success.main":undefined}}>{fmt(v)}</Box>)}</tr>;})}</tbody></Box></Box>;
}
export interface InsightsToolsProps { rows:readonly WeaponTableRowData[]; allFilteredRows:readonly WeaponTableRowData[]; pinnedRows:readonly WeaponTableRowData[]; pinnedKeys:readonly string[]; onPin:(id:string)=>void; filters:NumericFilters; onFilters:(f:NumericFilters)=>void; }
export const InsightsDialog = memo(function InsightsDialog({rows,allFilteredRows,pinnedRows,pinnedKeys,onPin,filters,onFilters,open,onClose}:InsightsToolsProps & {open:boolean;onClose:()=>void}) {
  const [tab,setTab]=useState("analysis");const [selected,setSelected]=useState("");const [search,setSearch]=useState("");
  const choices=useMemo(()=>{
    if (!open || (tab !== "analysis" && tab !== "compare")) return [];
    const needle = search.toLowerCase();
    return rows.filter(([w])=>w.name.toLowerCase().includes(needle));
  },[open,tab,rows,search]);
  const row=open && (tab === "analysis" || tab === "compare") ? (rows.find(([w])=>weaponKey(w)===selected)??pinnedRows.find(([w])=>weaponKey(w)===selected)??choices[0]) : undefined;
  return <Dialog open={open} onClose={onClose} fullWidth maxWidth="md"><DialogTitle>Weapon Tools</DialogTitle>{open && <DialogContent dividers>
    <Box sx={{display:"flex",flexWrap:"wrap",gap:1,mb:2}}>{[["analysis","Analysis"],["compare","Compare / favourites"],["filters","Numeric filters"],["export","Export"]].map(([v,l])=><Button key={v} size="small" variant={tab===v?"contained":"outlined"} onClick={()=>setTab(v)}>{l}</Button>)}</Box>
    {(tab==="analysis"||tab==="compare")&&<Box sx={{display:"flex",gap:1,flexWrap:"wrap",mb:2}}><TextField size="small" label="Search displayed weapons" value={search} onChange={e=>setSearch(e.target.value)}/><TextField select size="small" label="Weapon" value={row?weaponKey(row[0]):""} onChange={e=>setSelected(e.target.value)} sx={{flex:1,minWidth:180}}>{[...new Map([...choices,...pinnedRows,...(row?[row]:[])].map(r=>[weaponKey(r[0]),r])).values()].map(([w,r])=><MenuItem key={weaponKey(w)} value={weaponKey(w)}>{w.name} +{r.upgradeLevel}</MenuItem>)}</TextField>{row&&<Button variant="outlined" size="small" onClick={()=>onPin(weaponKey(row[0]))}>{pinnedKeys.includes(weaponKey(row[0]))?"Unpin":"Pin"}</Button>}</Box>}
    {tab==="analysis"&&(row?<WeaponAnalysis row={row}/>:<Typography>No weapon available.</Typography>)}
    {tab==="compare"&&<Compare rows={pinnedRows} onRemove={onPin}/>}
    {tab==="filters"&&<Box sx={{display:"grid",gap:2}}><Typography variant="body2">Filters apply to all matching weapons before sorting and the display limit. Blank fields are disabled.</Typography>{([["minAR","Minimum AR"],["maxWeight","Maximum weight"],["minPoise","Minimum effective poise"],["minCrit","Minimum effective critical rating"],["maxStamina","Maximum effective stamina cost (%)"],["minStatus","Minimum status buildup"]] as const).map(([key,label])=><TextField key={key} size="small" type="number" label={label} value={filters[key]??""} onChange={e=>{const n=Number(e.target.value);onFilters({...filters,[key]:e.target.value===""||!Number.isFinite(n)?undefined:n});}}/>)}<TextField select size="small" label="Status type" value={filters.statusType===undefined?"any":String(filters.statusType)} onChange={e=>onFilters({...filters,statusType:e.target.value==="any"?undefined:Number(e.target.value) as AttackPowerType})}><MenuItem value="any">Any status</MenuItem>{allStatusTypes.map(t=><MenuItem key={t} value={String(t)}>{damageTypeLabels.get(t)??String(t)}</MenuItem>)}</TextField><Button onClick={()=>onFilters({})}>Clear filters</Button></Box>}
    {tab==="export"&&<Box sx={{display:"grid",gap:2}}><Typography>CSV export includes base and effective weapon statistics, damage types, statuses and next-point gains. Exports unrounded values.</Typography><Button variant="outlined" onClick={()=>exportWeaponRows(rows)} disabled={!rows.length}>Export displayed rows ({rows.length})</Button><Button variant="outlined" onClick={()=>exportWeaponRows(allFilteredRows)} disabled={!allFilteredRows.length}>Export all filtered rows ({allFilteredRows.length})</Button></Box>}
  </DialogContent>}<DialogActions><Button onClick={onClose}>Done</Button></DialogActions></Dialog>;
});
