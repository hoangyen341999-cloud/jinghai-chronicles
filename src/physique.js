import {fitting} from './fitted-form.js'
// A body is independent of the chosen portrait, haircut and garment.
// Ratios are local to the skeleton, so sitting and riding remain foot/seat anchored.
export const framePresets=[
 ['清瘦',48,20,20,24,45],['修长',81,38,32,33,73],['匀称',50,50,50,50,50],['魁梧',78,92,95,68,54],['丰实',39,73,61,94,35]
]
export const bodyKeys=['height','shoulder','muscle','girth','leg']
export const names=['身高','肩宽','力量感','腰围','腿长比例']
export function cleanBody(q){
 if(!q||Array.isArray(q)||typeof q!=='object')return null
 const out={gender:[0,1,2].includes(q.gender)?q.gender:0}
 for(const key of bodyKeys)out[key]=Number.isFinite(q[key])?Math.min(100,Math.max(0,Math.round(q[key]))):50
 return out
}
export const defaultBody=()=>cleanBody({})
export function presetBody(i,gender){
 const row=framePresets[i]||framePresets[2]
 return cleanBody({gender,...Object.fromEntries(bodyKeys.map((k,j)=>[k,row[j+1]]))})
}
export function proportions(body){
 const q=cleanBody(body)||defaultBody(),f=q.gender===1?1:q.gender===2?.45:0
 const [h,w,m,b,l]=bodyKeys.map(k=>(q[k]-50)/50)
 const stature=1+h*.105
 const legs=stature*(1+l*.056)
 const trunk=stature*(1-l*.066)
 const breadth=1+w*.181+m*.096+b*.038-f*.106
 const width=1+.198*b+.087*m+.036*w-.074*f
 const depth=1+.168*m+.129*b+.024*w-.042*f
 const arm=1+.145*m+.052*b-.075*f,thigh=1+.098*m+.071*b+.021*f
 return {breadth,width,depth,arm,thigh,legs,trunk,stature,hip:1+b*.134+.087*m+.036*w+.057*f,waistZ:1+.214*b+.054*m-.052*f,headY:legs*.898+trunk*.628,sex:f}
}
export function figureIndex(body){
 const q=cleanBody(body)||defaultBody()
 return framePresets.findIndex(row=>bodyKeys.every((key,i)=>q[key]===row[i+1]))
}
export function humanForm(torso,hip,head,limbs){
 let body=proportions()
 const restScale=new WeakMap()
 function fitLeg(joint,girth,length){
  // Keep scale off the rotating links. Nonuniform scale on an ancestor
  // shears the boot when a knee bends and makes the planted sole slide.
  for(const m of joint.children){
   if(!m.isMesh)continue
   if(!restScale.has(m))restScale.set(m,m.scale.clone())
   const v=restScale.get(m)
   m.scale.set(v.x*girth,v.y*length,v.z*girth)
  }
 }
 const apply=(raw,id)=>{
  body={...proportions(raw),retouched:id>=16,headScale:fitting[id]?fitting[id].headScale+.56*(.852-fitting[id].headScale):id>=16?.902:1,tailored:!!fitting[id]}
  if(body.tailored)body.headY-=.013*body.trunk
 }
 function pose(astride,rest,asleep){
  const q=body
  const base=astride||asleep||rest?1:q.legs
  const trunk=asleep?1:q.trunk
  if(!astride&&!asleep&&!rest){torso.position.y*=base;hip.position.y*=base}
  torso.scale.set(q.breadth,trunk,q.depth)
  hip.scale.set(q.width,base,q.waistZ)
  // Prevent stretching the eyes, ornaments and crown as the shoulders widen.
  if(head.position)head.position.y=q.tailored?.615:.628
  head.scale.set(.739/q.breadth,.755/trunk,.74/q.depth).multiplyScalar(q.headScale||1)
  for(const {arm,thigh,knee,shoe,toe,heel,d} of limbs){
   const stand=!astride&&!rest&&!asleep
   arm.scale.set(q.arm/q.breadth,astride?1/trunk:1,q.arm/q.depth)
   thigh.scale.setScalar(1)
   knee.position.y=-.392*base
   shoe.position.set(0,-.396*base,stand?0:.009)
   toe.position.set(0,-.09*base,-.167*q.thigh)
   heel.position.set(0,-.09*base,.056*q.thigh)
   fitLeg(thigh,q.thigh,base);fitLeg(knee,q.thigh,base);fitLeg(shoe,q.thigh,base)
   if(stand){thigh.position.y*=base;thigh.position.x=.096*d*q.hip}
  }
  return q
 }
 return {apply,pose,get values(){return body}}
}
