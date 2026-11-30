export function cityBuildingParts(plan){
 return (plan.buildings||[]).map(({ring,center})=>({center,ring:ring.map(plan.frame.toLocal)}));
}
