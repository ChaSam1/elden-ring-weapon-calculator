import getWeaponAttack, { adjustAttributesForTwoHanding, type Weapon, type WeaponAttackResult } from "./calculator.ts";
import { allAttributes, type Attribute, type Attributes } from "./attributes.ts";
import { allDamageTypes, AttackPowerType } from "./attackPowerTypes.ts";
import { availablePriority, objectiveAvailability, type InvestmentPriority } from "./jointInvestment.ts";
import { investmentMinimums, validOptimizerAllocation, type AttributeInvestment } from "./attributeInvestment.ts";
import { attackOptions, type AttackScenario } from "./weaponBatch.ts";

export interface OptimizerContext {
  scenario: AttackScenario;
  investment: AttributeInvestment;
}
export interface OptimizerRequest extends OptimizerContext {
  weapon: Weapon;
  locked: Attribute[];
}
export interface OptimizerMetrics { ar: number; sorcery?: number; incantation?: number; }
export interface OptimizerResult {
  stats: Attributes;
  minimums: Attributes;
  current: OptimizerMetrics;
  optimal: OptimizerMetrics;
  priority: InvestmentPriority;
  useAR: boolean;
  useSpell: boolean;
  objectiveGain: number;
  efficiency?: number;
  paidPoints: number;
  budget: number;
  method: "dynamic programming" | "exhaustive search";
  checked: number;
}
export type OptimizerResponse = { kind: "progress"; checked: number } | { kind: "result"; result: OptimizerResult } | { kind: "error"; message: string };
const EPS = 1e-9;
const sum = (stats: Attributes) => allAttributes.reduce((n,a) => n+stats[a],0);
const distance = (a: Attributes,b: Attributes) => allAttributes.reduce((n,k) => n+Math.abs(a[k]-b[k]),0);
export function optimizerMetrics(weapon: Weapon, result: WeaponAttackResult): OptimizerMetrics {
  return { ar: allDamageTypes.reduce<number>((n,t)=>n+(result.attackPower[t]??0),0),
    ...(weapon.sorceryTool ? {sorcery:result.spellScaling[AttackPowerType.MAGIC]??0} : {}),
    ...(weapon.incantationTool ? {incantation:result.spellScaling[AttackPowerType.HOLY]??0} : {}) };
}
export const percentGain = (value: number, baseline: number) => 100*(value-baseline)/Math.max(1,Math.abs(baseline));
export function makeOptimizerObjective(weapon: Weapon, baseline: WeaponAttackResult, requested: InvestmentPriority) {
  const {ar,spell}=objectiveAvailability(weapon,baseline);
  const priority=availablePriority(requested,ar,spell);
  const useAR=ar && (priority!=="spell" || !spell), useSpell=spell && (priority!=="ar" || !ar);
  const current=optimizerMetrics(weapon,baseline);
  const castingKeys: ("sorcery"|"incantation")[]=[];
  if(weapon.sorceryTool) castingKeys.push("sorcery");
  if(weapon.incantationTool) castingKeys.push("incantation");
  if(!useAR&&!useSpell) throw Error("This weapon has no applicable AR or spell scaling objective.");
  // Use the same fixed current-scenario percentage baseline as joint colours.
  const score=(m: OptimizerMetrics) => ((useAR?percentGain(m.ar,current.ar):0)+(useSpell?castingKeys.reduce((n,k)=>n+percentGain(m[k]??0,current[k]??0),0)/castingKeys.length:0))/ (Number(useAR)+Number(useSpell));
  return {priority,useAR,useSpell,current,score};
}
export { validOptimizerAllocation } from "./attributeInvestment.ts";

// Exact for the calculator model: additive damage/casting channels are separable
// once requirements are satisfied; influence-clamped channels are not assumed additive.
export function optimizeAttributes(request: OptimizerRequest, progress: (checked:number)=>void=()=>undefined): OptimizerResult {
  const {weapon,scenario,investment,locked}=request;
  const currentStats=scenario.attributes;
  const budget=investment.budget;
  if(budget===null) throw Error("Enable the attribute point budget first.");
  if(!validOptimizerAllocation(currentStats,investment)) throw Error("Correct the current class/rune minimums or over-budget allocation first.");
  const options=attackOptions(weapon,scenario);
  const evaluate=(attributes:Attributes)=>getWeaponAttack({...options,attributes,investedAttributes:attributes,skipScalingEfficiency:true});
  const baseline=evaluate(currentStats);
  const objective=makeOptimizerObjective(weapon,baseline,investment.priority);
  const floors=investmentMinimums(investment), min={...floors};
  const upper:Attributes={str:99,dex:99,int:99,fai:99,arc:99};
  for(const a of allAttributes){
    if(locked.includes(a)) min[a]=upper[a]=currentStats[a];
    while(min[a]<=upper[a] && adjustAttributesForTwoHanding({weapon,attributes:min,twoHanding:options.twoHanding})[a]<(weapon.requirements[a]??0)) min[a]++;
    if(min[a]>upper[a]) throw Error(`Cannot meet ${a.toUpperCase()} requirements with the selected locks or attribute limit.`);
  }
  const extra=budget+sum(floors)-sum(min);
  if(extra<0) throw Error("Not enough paid points to meet this weapon's requirements and locks.");
  const floorResult=evaluate(min);
  if(floorResult.ineffectiveAttributes.length) throw Error("No legal requirement-satisfying minimum allocation.");
  const score=(r:WeaponAttackResult)=>{
    const value=objective.score(optimizerMetrics(weapon,r));
    if(!Number.isFinite(value)) throw Error("Invalid scaling data for this weapon.");
    return value;
  };
  const base=score(floorResult);
  const relevant=allDamageTypes.filter(t=>(objective.useAR&&(floorResult.baseAttackPower[t]??0)>0) || (objective.useSpell&&((t===AttackPowerType.MAGIC&&weapon.sorceryTool)||(t===AttackPowerType.HOLY&&weapon.incantationTool))));
  const additive=relevant.every(t=>!Object.keys(weapon.attackElementInfluence?.[t]??{}).length);
  type Candidate={stats:Attributes;score:number};
  let best:Candidate|undefined, checked=0;
  const better=(candidate:Candidate,old:Candidate|undefined)=>!old||candidate.score>old.score+EPS||Math.abs(candidate.score-old.score)<=EPS&&distance(candidate.stats,currentStats)<distance(old.stats,currentStats);
  const record=(candidate:Candidate)=>{if(better(candidate,best))best=candidate;};
  const tick=()=>{checked++;if(checked%32768===0)progress(checked);};
  // Current legal allocation is always a candidate, so we never recommend a worse score.
  if(!baseline.ineffectiveAttributes.length) record({stats:{...currentStats},score:0});
  if(additive){
    let dp=new Map<number,Candidate>([[0,{stats:{...min},score:base}]]);
    let predictedCurrent=base;
    for(const a of allAttributes){
      const gains=Array.from({length:Math.min(extra,upper[a]-min[a])+1},(_,k)=>score(evaluate({...min,[a]:min[a]+k}))-base);
      if(!baseline.ineffectiveAttributes.length)predictedCurrent+=gains[currentStats[a]-min[a]];
      const next=new Map<number,Candidate>();
      for(const [used,state] of dp)for(let k=0;k<gains.length&&used+k<=extra;k++){
        const candidate={stats:{...state.stats,[a]:min[a]+k},score:state.score+gains[k]};
        tick();if(better(candidate,next.get(used+k)))next.set(used+k,candidate);
      }
      dp=next;
    }
    if(!baseline.ineffectiveAttributes.length&&(!Number.isFinite(predictedCurrent)||Math.abs(predictedCurrent)>1e-7))throw Error("Additive model verification failed at the current allocation.");
    // At most the budget, not necessarily every point if extra points do not help.
    for(const c of dp.values())record(c);
  }else{
    // Exact engine evaluations for nonlinear influence clamps. Run only inside the
    // dedicated cancellable worker; avoid main-thread fallback for long searches.
    const stats={...min};
    // An attribute absent from all objective correction maps cannot affect the
    // score once requirements are met. Restore its current value as far as the
    // remaining budget permits, rather than enumerating equivalent allocations.
    const active=allAttributes.filter(a=>upper[a]>min[a]&&relevant.some(t=>!!weapon.attackElementCorrect[t]?.[a]));
    const inactive=allAttributes.filter(a=>!active.includes(a));
    const visit=(i:number,left:number)=>{
      if(i===active.length){
        for(const a of inactive){
          const k=Math.max(0,Math.min(left,upper[a]-min[a],currentStats[a]-min[a]));
          stats[a]=min[a]+k;left-=k;
        }
        const r=evaluate(stats);tick();
        const value=score(r);
        if(!r.ineffectiveAttributes.length&&better({stats,score:value},best))record({stats:{...stats},score:value});
        return;
      }
      const a=active[i];
      for(let k=0;k<=Math.min(left,upper[a]-min[a]);k++){
        stats[a]=min[a]+k;visit(i+1,left-k);
      }
    };
    visit(0,extra);
  }
  if(!best)throw Error("No legal allocation found.");
  const final=evaluate(best.stats), optimal=optimizerMetrics(weapon,final), gain=score(final);
  if(final.ineffectiveAttributes.length||!validOptimizerAllocation(best.stats,investment)||locked.some(a=>best?.stats[a]!==currentStats[a])||Math.abs(gain-best.score)>1e-7)throw Error("Optimizer verification failed; no allocation was applied.");
  if(!baseline.ineffectiveAttributes.length&&gain < -EPS)throw Error("Optimizer found a worse allocation.");
  // A normalized objective has current index 100, optimum index 100+gain.
  return {stats:best.stats,minimums:min,current:objective.current,optimal,priority:objective.priority,useAR:objective.useAR,useSpell:objective.useSpell,
    objectiveGain:gain,efficiency:baseline.ineffectiveAttributes.length?undefined:100/(1+Math.max(0,gain)/100),paidPoints:sum(best.stats)-sum(floors),budget,method:additive?"dynamic programming":"exhaustive search",checked};
}
