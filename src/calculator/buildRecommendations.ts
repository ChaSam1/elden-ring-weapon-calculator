import getWeaponAttack from "./calculator.ts";
import type { Weapon } from "./weapon.ts";
import { WeaponType } from "./weaponTypes.ts";
import { allDamageTypes, AttackPowerType } from "./attackPowerTypes.ts";
import { optimizerMetrics, makeOptimizerObjective, optimizeAttributes, type OptimizerContext, type OptimizerMetrics } from "./attributeOptimizer.ts";
import { attackOptions } from "./weaponBatch.ts";
import { validOptimizerAllocation } from "./attributeInvestment.ts";
import type { PhysicalAttackType } from "./physicalAttackTypes.ts";
import type { InvestmentPriority } from "./jointInvestment.ts";

export const recommendationGroups = ["melee", "weaponCatalyst", "staff", "seal", "dual"] as const;
export type RecommendationGroup = typeof recommendationGroups[number];
export const recommendationMeleeTypes: readonly WeaponType[] = [WeaponType.DAGGER,WeaponType.STRAIGHT_SWORD,WeaponType.GREATSWORD,WeaponType.COLOSSAL_SWORD,WeaponType.CURVED_SWORD,WeaponType.CURVED_GREATSWORD,WeaponType.KATANA,WeaponType.TWINBLADE,WeaponType.THRUSTING_SWORD,WeaponType.HEAVY_THRUSTING_SWORD,WeaponType.AXE,WeaponType.GREATAXE,WeaponType.HAMMER,WeaponType.GREAT_HAMMER,WeaponType.FLAIL,WeaponType.SPEAR,WeaponType.GREAT_SPEAR,WeaponType.HALBERD,WeaponType.REAPER,WeaponType.FIST,WeaponType.CLAW,WeaponType.WHIP,WeaponType.COLOSSAL_WEAPON,WeaponType.HAND_TO_HAND,WeaponType.PERFUME_BOTTLE,WeaponType.THROWING_BLADE,WeaponType.BACKHAND_BLADE,WeaponType.LIGHT_GREATSWORD,WeaponType.GREAT_KATANA,WeaponType.BEAST_CLAW,WeaponType.TORCH];
export function recommendationGroup(w: Pick<Weapon,"weaponType"|"sorceryTool"|"incantationTool">): RecommendationGroup | undefined {
  if(w.weaponType===WeaponType.DUAL_CATALYST)return "dual";
  if(w.weaponType===WeaponType.GLINTSTONE_STAFF)return "staff";
  if(w.weaponType===WeaponType.SACRED_SEAL)return "seal";
  if(!recommendationMeleeTypes.includes(w.weaponType))return undefined;
  return w.sorceryTool||w.incantationTool?"weaponCatalyst":"melee";
}
export interface RecommendationFilters { groups: RecommendationGroup[]; physical: PhysicalAttackType[]; categories: WeaponType[]; }
export function matchesRecommendationFilters(w: Weapon, filters: RecommendationFilters): boolean {
  const group=recommendationGroup(w);
  if(!group||!filters.groups.includes(group))return false;
  if(group!=="melee"&&group!=="weaponCatalyst")return true;
  return (!filters.categories.length||filters.categories.includes(w.weaponType)) && (!filters.physical.length||filters.physical.some(t=>w.physicalAttackTypes?.includes(t)));
}
export const recommendationKey=(w:Pick<Weapon,"weaponName"|"affinityId"|"variant">)=>JSON.stringify([w.weaponName,w.affinityId,w.variant??""]);
// Effective-only/DLC filters alone must not exclude the whole usable catalog.
// The caller supplies whether actual browsing filters are active, and the user
// may override that default without changing their main table.
export function recommendationExcludedIds(weapons: readonly Pick<Weapon,"weaponName"|"affinityId"|"variant">[], excludeCurrent: boolean): string[] {
  return excludeCurrent ? [...new Set(weapons.map(recommendationKey))].sort() : [];
}
export interface RecommendationRequest extends OptimizerContext { catalog: readonly Weapon[]; excludedIds: readonly string[]; selectedFamilies: readonly string[]; filters: RecommendationFilters; }
export interface Recommendation { id:string; name:string; family:string; type:WeaponType; group:RecommendationGroup; physical?:PhysicalAttackType[]; upgrade:number; metrics:OptimizerMetrics; utilization:number; efficiency?:number; score:number; }
export interface RecommendationResult { items:Recommendation[]; screened:number; compared:number; nonlinearSkipped:number; }
export type RecommendationResponse={kind:"progress";message:string}|{kind:"result";result:RecommendationResult}|{kind:"error";message:string};
const cap=(x:number)=>Math.max(0,Math.min(1,x));
const maxStats={str:99,dex:99,int:99,fai:99,arc:99};
const mean=(xs:number[])=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:0;
const EPS=1e-8;
type Candidate=Recommendation & { weapon:Weapon; priority:InvestmentPriority; channels:(keyof OptimizerMetrics)[]; performance:number; additive:boolean };
// First screen on scaling contribution utilization and output relative to peers
// of the same category. Then budget-optimize at most six unique families per group.
// Nonlinear candidates use the screening score, not an invented exact efficiency.
export function recommendBuild(request:RecommendationRequest,report:(message:string)=>void=()=>undefined):RecommendationResult {
  const {catalog,scenario,investment,filters}=request;
  if(!validOptimizerAllocation(scenario.attributes,investment))throw Error("The optimized attributes no longer satisfy the budget.");
  const excluded=new Set(request.excludedIds), families=new Set(request.selectedFamilies);
  const candidates:Candidate[]=[];
  let screened=0,compared=0,nonlinearSkipped=0;
  for(const w of catalog){
    if(excluded.has(recommendationKey(w))||families.has(w.weaponName)||!matchesRecommendationFilters(w,filters))continue;
    const group=recommendationGroup(w)!;
    const options=attackOptions(w,scenario);
    const evaluate=(attributes:typeof scenario.attributes)=>getWeaponAttack({...options,attributes,investedAttributes:attributes,skipScalingEfficiency:true});
    const current=evaluate(scenario.attributes);if(current.ineffectiveAttributes.length)continue;
    const maximum=evaluate(maxStats),m=optimizerMetrics(w,current),max=optimizerMetrics(w,maximum);
    const useAR=(group==="melee"||group==="weaponCatalyst")&&m.ar>0;
    const channels:(keyof OptimizerMetrics)[]=[...(useAR?["ar" as const]:[]),...(w.sorceryTool?["sorcery" as const]:[]),...(w.incantationTool?["incantation" as const]:[])];
    if(!channels.length)continue;
    const baseAR=allDamageTypes.reduce<number>((n,t)=>n+(current.baseAttackPower[t]??0),0);
    const scaling=channels.map(k=>({value:(m[k]??0)-(k==="ar"?baseAR:100),maximum:(max[k]??0)-(k==="ar"?baseAR:100)}));
    const usable=scaling.filter(s=>s.maximum>EPS);
    if(!usable.length)continue; // no scaling is not a synergy recommendation
    const utilization=100*mean(usable.map(s=>cap(s.value/s.maximum)));
    if(!Number.isFinite(utilization))continue;
    const priority:InvestmentPriority=group==="melee"?"ar":group==="weaponCatalyst"?"equal":"spell";
    const objective=makeOptimizerObjective(w,current,priority);
    const relevant=allDamageTypes.filter(t=>(objective.useAR&&(current.baseAttackPower[t]??0)>0)||(objective.useSpell&&((t===AttackPowerType.MAGIC&&w.sorceryTool)||(t===AttackPowerType.HOLY&&w.incantationTool))));
    const additive=relevant.every(t=>!Object.keys(w.attackElementInfluence?.[t]??{}).length);
    const visibleMetrics:OptimizerMetrics={ar:useAR?m.ar:0,...(m.sorcery!==undefined?{sorcery:m.sorcery}:{}),...(m.incantation!==undefined?{incantation:m.incantation}:{})};
    candidates.push({id:recommendationKey(w),name:w.name,family:w.weaponName,type:w.weaponType,group,physical:w.physicalAttackTypes,upgrade:options.upgradeLevel,metrics:visibleMetrics,utilization,score:0,performance:0,weapon:w,priority,channels,additive});
    screened++;if(screened%256===0)report(`Screened ${screened.toLocaleString()} compatible variants…`);
  }
  const peaks=new Map<string,number>();
  for(const c of candidates)for(const k of c.channels){const key=`${c.group}:${c.type}:${k}`;peaks.set(key,Math.max(peaks.get(key)??0,c.metrics[k]??0));}
  for(const c of candidates){c.performance=100*mean(c.channels.map(k=>cap((c.metrics[k]??0)/Math.max(1,peaks.get(`${c.group}:${c.type}:${k}`)??0))));c.score=.7*c.utilization+.3*c.performance;}
  const byScore=(a:Candidate,b:Candidate)=>b.score-a.score||b.performance-a.performance||a.name.localeCompare(b.name)||a.id.localeCompare(b.id);
  const items:Recommendation[]=[];
  for(const group of recommendationGroups){
    const ranked=candidates.filter(c=>c.group===group).sort(byScore), seen=new Set<string>(), short:Candidate[]=[];
    for(const c of ranked){if(seen.has(c.family))continue;seen.add(c.family);short.push(c);if(short.length===6)break;}
    for(const c of short){
      if(!c.additive){nonlinearSkipped++;continue;}
      report(`Checking budget efficiency: ${c.name}…`);
      const best=optimizeAttributes({weapon:c.weapon,scenario,investment:{...investment,priority:c.priority},locked:[]});
      c.efficiency=best.efficiency;
      if(c.efficiency!==undefined)c.score=.5*c.utilization+.3*c.performance+.2*c.efficiency;
      compared++;
    }
    // Approximate and exact values are explicitly distinguished in the UI.
    for(const c of short.sort(byScore).slice(0,2))items.push({id:c.id,name:c.name,family:c.family,type:c.type,group:c.group,physical:c.physical,upgrade:c.upgrade,metrics:c.metrics,utilization:c.utilization,efficiency:c.efficiency,score:c.score});
  }
  return {items,screened,compared,nonlinearSkipped};
}
