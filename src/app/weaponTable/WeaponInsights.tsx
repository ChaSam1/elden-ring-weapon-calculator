import { memo, useMemo, useState } from "react";
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions, Typography, TextField, MenuItem } from "@mui/material";
import { allStatusTypes, type AttackPowerType } from "../../calculator/calculator.ts";
import { damageTypeLabels } from "../uiUtils.ts";
import type { WeaponTableRowData } from "./tableTypes.ts";
import { WeaponAnalysis } from "./WeaponAnalysis.tsx";
import { Compare } from "./WeaponComparison.tsx";
import { weaponKey, exportWeaponRows, type NumericFilters } from "./weaponInsights.ts";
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
