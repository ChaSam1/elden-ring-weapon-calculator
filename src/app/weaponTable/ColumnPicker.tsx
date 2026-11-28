import { memo, type ReactNode, useState, useEffect, isValidElement } from "react";
import { Box, Typography, Button, Checkbox, FormControlLabel, Dialog, DialogTitle, DialogContent, DialogActions, Divider, TextField, MenuItem } from "@mui/material";
import type { SortBy } from "../../search/sortWeapons.ts";
import type { WeaponTableColumnDef, WeaponTableColumnGroupDef } from "./WeaponTable.tsx";
import { defaultLayout, normalizeLayout, readStored, saveStored, orderByIds, moveId, columnId as getColumnId, type LayoutPreferences, type SecondarySort } from "./tablePreferences.ts";
import { createShareURL } from "../shareSettings.ts";

function getColumnLabel(
  column: WeaponTableColumnDef
): ReactNode {
  if (isValidElement<{
    title?: string;
    alt?: string;
    children?: ReactNode;
  }>(column.header)) {
    return column.header.props.title
      ?? column.header.props.alt
      ?? column.header.props.children
      ?? column.key;
  }

  return column.header ?? column.key;
}

interface ColumnPickerProps {
  layout: LayoutPreferences;
  onLayout(value:LayoutPreferences):void;
  secondarySort?: SecondarySort;
  onSecondarySort(value:SecondarySort|undefined):void;
  onApplyHidden(value:string[]):void;
  groups: readonly WeaponTableColumnGroupDef[];
  hidden: ReadonlySet<string>;
  onChange(ids: string[], hide: boolean): void;
  onReset(): void;
}

export const ColumnPicker = memo(function ColumnPicker({
  groups,
  hidden,
  onChange,
  onReset,
  layout,onLayout,secondarySort,onSecondarySort,onApplyHidden,
}: ColumnPickerProps) {
  const [open, setOpen] = useState(false);
  const [query,setQuery]=useState("");
  const [presetName,setPresetName]=useState("");
  const [selectedPreset,setSelectedPreset]=useState("");
  const [presets,setPresets]=useState<Record<string,{hidden:string[];layout:LayoutPreferences}>>(()=>readStored("err-column-presets-v1",{}));
  const [shareLink,setShareLink]=useState("");
  useEffect(()=>saveStored("err-column-presets-v1",presets),[presets]);

  const optionalGroups = orderByIds(groups.filter(group=>group.key!=="name"),g=>g.key,layout.groupOrder).map(group=>({...group,columns:orderByIds(group.columns,c=>getColumnId(group,c),layout.order)}));
  const columnLabelText=(column:WeaponTableColumnDef)=>{const label=getColumnLabel(column);return typeof label==="string"||typeof label==="number"?String(label):column.key;};
  const needle=query.trim().toLowerCase();
  const displayedGroups=open ? optionalGroups.map(g=>({...g,columns:g.columns.filter(c=>!needle||[g.key,g.header,c.key,columnLabelText(c)].some(v=>String(v??"").toLowerCase().includes(needle)))})).filter(g=>g.columns.length) : [];
  const sortOptions=open ? [...new Map(groups.flatMap(g=>g.columns.flatMap(c=>c.sortBy?[[c.sortBy, (g.header?g.header+": ":"")+columnLabelText(c)] as const]:[]))).entries()] : [];

  const allIds = optionalGroups.flatMap(
    group => group.columns.map(
      column => getColumnId(group, column)
    )
  );

  const visibleCount = allIds.filter(
    id => !hidden.has(id)
  ).length;

  return (
    <>
      <Box
        display="flex"
        alignItems="center"
        flexWrap="wrap"
        gap={1}
      >
        <Button
          variant="outlined"
          size="small"
          onClick={() => setOpen(true)}
        >
          Customize Columns
        </Button>

        <Typography
          variant="caption"
          color="text.secondary"
        >
          {visibleCount} / {allIds.length} optional columns
        </Typography>
      </Box>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          Customize Weapon Columns
        </DialogTitle>

        {open && <DialogContent dividers>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mb: 2 }}
          >
            Choose which columns appear in the weapon table. Your preferences are saved automatically.
          </Typography>

          <Box
            display="flex"
            flexWrap="wrap"
            gap={1}
            sx={{ mb: 2 }}
          >
            <Button
              size="small"
              variant="outlined"
              onClick={() => onChange(allIds, false)}
            >
              Show All
            </Button>

            <Button
              size="small"
              variant="outlined"
              onClick={() => onChange(allIds, true)}
            >
              Hide All Optional
            </Button>

            <Button
              size="small"
              onClick={onReset}
            >
              Reset Defaults
            </Button>
          </Box>

          <Box sx={{display:"grid",gap:1,mb:2}}>
            <TextField size="small" label="Find a column" value={query} onChange={e=>setQuery(e.target.value)}/>
            <Typography variant="subtitle2">Layout & comparison options</Typography>
            <Box sx={{display:"grid",gridTemplateColumns:{xs:"1fr",sm:"1fr 1fr"}}}>
              {([["compact","Compact display"],["virtualRows","Virtualize large tables"],["stickyName","Freeze weapon name"],["stickyHeaders","Sticky table headers"],["hideEmpty","Hide empty damage columns"],["highlight","Highlight best affinity values"]] as const).map(([key,label])=><FormControlLabel key={key} label={label} control={<Checkbox size="small" checked={layout[key]} onChange={e=>onLayout({...layout,[key]:e.target.checked})}/>}/>)}
            </Box>
            {layout.virtualRows && <Typography variant="caption" color="text.secondary">Large tables use an internal scroll area and mount only nearby rows. Turn this off for full-page browser Find, printing, or complete keyboard traversal.</Typography>}
            <Box sx={{display:"flex",gap:1,flexWrap:"wrap"}}>
              <TextField select size="small" label="Secondary sort (tie-breaker)" value={secondarySort?.key??""} onChange={e=>onSecondarySort(e.target.value?{key:e.target.value as SortBy,reverse:secondarySort?.reverse??false}:undefined)} sx={{flex:1,minWidth:180}}><MenuItem value="">None</MenuItem>{sortOptions.map(([k,l])=><MenuItem key={k} value={k}>{l}</MenuItem>)}{secondarySort&&!sortOptions.some(([k])=>k===secondarySort.key)&&<MenuItem value={secondarySort.key}>{secondarySort.key} (not visible)</MenuItem>}</TextField>
              {secondarySort&&<FormControlLabel label="Reverse secondary" control={<Checkbox checked={secondarySort.reverse} onChange={e=>onSecondarySort({...secondarySort,reverse:e.target.checked})}/>}/>}
            </Box>
            <Typography variant="subtitle2">Saved column presets</Typography>
            <Box sx={{display:"flex",gap:1,flexWrap:"wrap"}}><TextField size="small" label="Preset name" value={presetName} onChange={e=>setPresetName(e.target.value)}/><Button size="small" onClick={()=>{const n=presetName.trim();if(n){setPresets(p=>({...p,[n]:{hidden:[...hidden],layout}}));setSelectedPreset(n);}}} disabled={!presetName.trim()}>Save current</Button></Box>
            <Box sx={{display:"flex",gap:1,flexWrap:"wrap"}}><TextField size="small" select label="Load preset" value={selectedPreset} onChange={e=>setSelectedPreset(e.target.value)} sx={{flex:1,minWidth:150}}><MenuItem value="">Select preset</MenuItem>{Object.keys(presets).map(n=><MenuItem key={n} value={n}>{n}</MenuItem>)}</TextField><Button size="small" disabled={!presets[selectedPreset]} onClick={()=>{const p=presets[selectedPreset];if(p){onApplyHidden(p.hidden);onLayout(normalizeLayout(p.layout));}}}>Load</Button><Button size="small" disabled={!presets[selectedPreset]} onClick={()=>{setPresets(p=>Object.fromEntries(Object.entries(p).filter(([n])=>n!==selectedPreset)));setSelectedPreset("");}}>Delete</Button></Box>
            <Box sx={{display:"flex",flexWrap:"wrap",gap:1}}>{[["Damage",["attack","scaling","requirements","nextPointAR"]],["Stagger",["misc","effectiveAttributes","insightMetrics"]],["Status",["statusEffects","scaling","requirements"]],["Defense",["guardCutRate","misc"]]].map(([label,groupKeys])=><Button size="small" variant="outlined" key={String(label)} onClick={()=>onApplyHidden(allIds.filter(id=>!(groupKeys as string[]).includes(id.split(":")[0])))}>{String(label)}</Button>)}</Box>
            <Box sx={{display:"flex",gap:1,flexWrap:"wrap"}}><Button size="small" onClick={()=>onLayout(defaultLayout)}>Reset layout</Button><Button size="small" onClick={()=>setShareLink(createShareURL())}>Share settings</Button></Box>
            {shareLink&&<Box sx={{display:"flex",gap:1}}><TextField size="small" fullWidth value={shareLink} label="Shareable URL" inputProps={{readOnly:true}} onFocus={e=>e.target.select()}/><Button size="small" onClick={()=>{void navigator.clipboard?.writeText(shareLink).catch((error)=>console.warn('Clipboard copy failed:', error));}}>Copy</Button></Box>}
            <Typography variant="caption">Move columns within a group or move whole groups with the arrows. Freeze selected columns to the left; the weapon name stays frozen while any other column is frozen.</Typography>
          </Box>
          {displayedGroups.map(group => {
            const ids = group.columns.map(
              column => getColumnId(group, column)
            );

            const allVisible = ids.every(
              id => !hidden.has(id)
            );

            const someVisible = ids.some(
              id => !hidden.has(id)
            );

            return (
              <Box key={group.key} sx={{ mb: 2 }}>
                <Divider sx={{ mb: 1 }} />
                <Box sx={{display:"flex",justifyContent:"flex-end"}}>{[-1,1].map(step=><Button key={step} size="small" title={step<0?"Move group left":"Move group right"} onClick={()=>onLayout({...layout,groupOrder:moveId(optionalGroups.map(g=>g.key),group.key,step)})}>{step<0?"←":"→"}</Button>)}</Box>
                <FormControlLabel
                  label={
                    <Typography fontWeight={600}>
                      {group.header ??
                        (group.key === "nameEnd"
                          ? "Trailing Weapon Name"
                          : group.key === "attack"
                            ? "Attack Power"
                            : group.key)}
                    </Typography>
                  }
                  control={
                    <Checkbox
                      checked={allVisible}
                      indeterminate={
                        someVisible && !allVisible
                      }
                      onChange={() =>
                        onChange(ids, allVisible)
                      }
                    />
                  }
                />

                <Box
                  display="grid"
                  sx={{
                    pl: 2,
                    gridTemplateColumns: {
                      xs: "1fr",
                      sm: "1fr 1fr",
                    },
                  }}
                >
                  {group.columns.map(column => {
                    const id = getColumnId(group, column);

                    return (
                      <Box key={id} sx={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:0.25}}>
                      <FormControlLabel
                        label={getColumnLabel(column)}
                        control={
                          <Checkbox
                            size="small"
                            checked={!hidden.has(id)}
                            onChange={event =>
                              onChange(
                                [id],
                                !event.target.checked
                              )
                            }
                          />
                        }
                      />
                      {[-1,1].map(step=><Button key={step} size="small" sx={{minWidth:24,p:0.25}} title={step<0?"Move column left":"Move column right"} onClick={()=>onLayout({...layout,order:optionalGroups.flatMap(g=>g.key===group.key?moveId(g.columns.map(c=>getColumnId(g,c)),id,step):g.columns.map(c=>getColumnId(g,c)))})}>{step<0?"←":"→"}</Button>)}
                      <Button size="small" sx={{minWidth:42,p:0.25}} onClick={()=>onLayout({...layout,frozen:layout.frozen.includes(id)?layout.frozen.filter(x=>x!==id):[...layout.frozen,id]})}>{layout.frozen.includes(id)?"Unfreeze":"Freeze"}</Button>
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            );
          })}
        </DialogContent>}

        <DialogActions>
          <Button onClick={() => setOpen(false)}>
            Done
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
});

