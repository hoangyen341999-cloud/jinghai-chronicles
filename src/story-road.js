// Only an active invasion is exposed to terrain, travel and NPC checks.
// Preserve the original objects across a same-page switch: the live battle,
// spirit camera and island simulations all hold references to them.
export function chooseRoad(s,road){
 const m=s.modes
 if(road==='siege'){
  if(!m.siege&&m.invasion){
   m.siege=m.invasion.siege
   m.fronts=m.invasion.fronts
  }
  delete m.invasion
  s.road='siege'
 }else{
  if(m.siege)m.invasion={siege:m.siege,fronts:m.fronts}
  delete m.siege
  delete m.fronts
  s.road='peace'
 }
}
