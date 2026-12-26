// Cruise, climb and the time constant of steering are independent. Travel
// keeps its assisted approach controller for the palace and moving deck.
export const wingTypes=[
 {id:'angel',name:'天使翅膀',title:'月白',speed:11.5,lift:9.8,control:9,beat:1.16,main:'#fff4de',trim:'#d6a353',pattern:1,tip:'宽翼舒展，长途滑翔时减慢振翅。'},
 {id:'elf',name:'精灵翅膀',title:'花信',speed:10.6,lift:11.2,control:12.4,beat:2.18,main:'#74ede0',trim:'#fc96de',pattern:2,tip:'前后翼交错拍动，轻巧穿行林间。'},
 {id:'demon',name:'恶魔翅膀',title:'赤魇',speed:14.6,lift:8.9,control:7.6,beat:.97,main:'#662250',trim:'#ff7956',pattern:3,tip:'骨爪撑开翼膜，俯冲时提速。'},
 {id:'dragonfly',name:'蜻蜓翅膀',title:'点水',speed:12.3,lift:8.6,control:16,beat:3.56,main:'#86d2fe',trim:'#76ffcd',pattern:4,tip:'四翼分拍，适合急转与定点悬停。'},
 {id:'bamboo',name:'竹蜻蜓',title:'青篁',speed:9.3,lift:13.8,control:11.2,beat:2.25,main:'#4cbc8b',trim:'#ffda70',pattern:1,tip:'双桨反转，能从窄处垂直攀升。'},
 {id:'rocket',name:'火箭背包',title:'流火',speed:16.3,lift:12.6,control:6.4,beat:1,main:'#bc402a',trim:'#76efff',pattern:3,tip:'双喷口推力强，转弯要提前减速。'}
]
export const motifs=['素面','流云','星芒','烈焰','翎眼']
export const wingTones=[['月华','#e4f0ff','#f4b456'],['流萤','#136c79','#acfbe8'],['胭脂','#b33753','#ffcb96'],['初荷','#ffaacc','#fff5d2'],['暮雪','#5366ae','#82f8ff'],['紫霄','#602479','#fbabd6']]
const choose=id=>wingTypes.find(a=>a.id===id)||wingTypes[0]
const tone=(v,f)=>typeof v==='string'&&/^#[a-f\d]{6}$/i.test(v)?v.toLowerCase():f
const limit=(n,a,b,f)=>Number.isFinite(n)?Math.max(a,Math.min(b,Math.round(n))):f
// Degrees in the player's frame. Positive bank lowers the right wing.
export const flightPoses=[
 {pose:'spread',name:'舒展',lean:22},
 {pose:'reach',name:'引路',lean:48},
 {pose:'dive',name:'俯冲',lean:69},
 {pose:'hover',name:'悬停',lean:6}
]
export function wingPosture(raw){
 const def=flightPoses.find(q=>q.pose===raw?.pose)||flightPoses[0]
 return {pose:def.pose,lean:limit(raw?.lean,0,78,def.lean),bank:limit(raw?.bank,-36,36,0)}
}
export function cleanWings(raw){
 const {id,main,trim,pattern}=choose(raw?.id)
 const design={id,main:tone(raw?.main,main),trim:tone(raw?.trim,trim),pattern:limit(raw?.pattern,0,motifs.length-1,pattern),
  span:limit(raw?.span,80,120,100),sweep:limit(raw?.sweep,-20,30,0),trail:raw?.trail!==false}
 // Preserve the original shape of an unedited wing in older travel books.
 if(flightPoses.some(q=>q.pose===raw?.pose)||Number.isFinite(raw?.lean)||Number.isFinite(raw?.bank))
  Object.assign(design,wingPosture(raw))
 return design
}
export function wingProfile(raw){
 const a=choose(raw?.id)
 const span=(limit(raw?.span,80,120,100)-100)/20,sweep=limit(raw?.sweep,-20,30,0)/30
 const tenth=n=>Math.round(10*n)/10
 return {...a,speed:tenth(a.speed*(1-.055*span+.047*sweep)),
  lift:tenth(a.lift*(1+.087*span-.043*sweep)),control:tenth(a.control*(1-.081*span-.057*sweep))}
}
// Store a separate cut per wing, without carrying arbitrary untrusted
// properties out of an imported travel book.
export function wingRack(raw){
 const rack={}
 for(const a of wingTypes){
  const q=raw?.[a.id]
  if(q?.id===a.id)rack[a.id]=cleanWings(q)
 }
 return rack
}

// Follow the actual transitions, including a second jump from the whale.
// Motion is visual only. Ground contacts remain owned by the travel solver.
export function flightMotion(){
 let flying=false,elapsed=1,attitude=0,landing=0,lastSink=0
 return (p,trek,dt,reduced)=>{
  const active=trek.mode==='wing',delta=Math.max(0,Math.min(dt,.12))
  if(active&&!flying){elapsed=0;landing=0}
  if(!active&&flying&&p.on)landing=.42
  flying=active
  if(!p.on||trek.pose||reduced)landing=0
  const target=active?Math.max(-1,Math.min(1,p.vy/trek.wing.lift)):0
  attitude+=(target-attitude)*(1-Math.exp(-delta*9.8))
  const launch=active&&elapsed<.63&&!reduced
  const action=launch?'takeoff':active?'glide':landing>0?'land':''
  const phase=launch?elapsed/.63:landing>0?1-landing/.42:.5
  const weight=action==='land'?Math.min(1,.48+lastSink*.06):1
  if(active)lastSink=Math.max(0,-p.vy)
  landing=Math.max(0,landing-delta);elapsed+=delta
  return {action,phase,weight,bank:trek.turn*(reduced?.36:1),pitch:attitude,
   grounded:p.on,verticalSpeed:p.vy,gazeX:active?trek.turn*.88:0,gazeY:-attitude*.68}
 }
}
