import {poems,clamp,random,TAU} from './atlas.js'
// Original star paths. Coordinates are in tenths of the engraving's radius.
// Each point also has a depth, so under rotation unrelated stars cross one another.
const marks=[
 ['渡鱼',[
 '-9,0 -6,-2 -3,-3 0,-3 4,-1 7,2 9,3 8,0 9,-3 7,-2 4,1 1,3 -3,3 -7,2 -9,0',
 '-6,-2 -4,0 -6,2','-2,-3 2,-5 1,-3','-2,3 2,5 1,3','-7,0']],
 ['松鹤',[
 '-9,-1 -6,-2 -4,0 -2,1 2,1 6,0 8,1 4,2 1,3 -3,2 -6,-1 -9,-1',
 '-2,1 -5,-4 0,-2 3,1','0,1 3,-4 7,-7 6,-3 4,0','2,3 8,5','3,3 8,4']],
 ['长风',[
 '-1,-8 -8,-3 -5,3 2,6 7,0 7,-6 -1,-8 -2,-3 -5,3 -1,1 2,6 3,1 7,0',
 '-8,-3 -2,-3 7,-6','-1,-8 3,1','-5,3 -8,5 -6,7 -8,9','2,6 1,9']],
 ['弦月',[
 '3,-8 0,-5 -1,-2 0,1 3,3 6,3 9,1 7,5 3,7 -2,7 -6,4 -7,0 -6,-4 -3,-7 0,-8 3,-8',
 '5,-6 5.6,-4 7.6,-3.5 5.6,-3 5,-1 4.4,-3 2.4,-3.5 4.4,-4 5,-6']],
 ['林鹿',[
 '-9,-1 -7,-3 -5,-3 -4,0 3,0 6,1 8,0 7,2 5,2 4,4 6,7 5,7 2,4 2,3 -2,3 -4,7 -5,7 -4,3 -6,1 -6,-1 -8,0 -9,-1',
 '-6,-3 -8,-5 -8,-7','-7,-4 -6,-7','-5,-3 -3,-4 -1,-7','-3,-4 -4,-7','-5,-3 -2,-2 -4,-1','-7,-2']],
 ['重峦',[
 '-9,5 -7,2 -5,-1 -3,1 1,-6 3,-3 4,-1 6,-3 9,5 -9,5',
 '-6,5 -3,1 -1,3 2,1 4,-1 6,2 7,5','-1,-2 0,-1 1,-2 2,-1 3,-3',
 '-9,7 -3,7','-1,7 5,7','-7,-5 -6,-7 -4,-7 -3,-5 -4,-3 -6,-3 -7,-5']],
 ['鲸歌',[
 '-10,0 -9,-2 -7,-3 -3,-3 1,-2 4,0 6,0 7,-3 5,-6 8,-5 9,-3 11,-4 10,-1 8,0 7,2 4,3 0,4 -3,4 -6,3 -9,2 -10,0',
 '-10,0 -7,1 -3,1','-4,2 -2,5 1,6 0,4','-6,0','-5,-4 -6,-6 -8,-7','-5,-4 -4,-6 -2,-7']]
]
export const visions=marks.map(([name,paths],index)=>{
 const rnd=random(7489+index*6421),points=[],lookup=new Map()
 const layers=index<3?1:2
 const lines=paths.map((s,i)=>s.split(' ').map(token=>{
  const group=i?layers-1:0,key=group+'/'+token
  if(lookup.has(key))return lookup.get(key)
  const [x,y]=token.split(',').map(Number)
  const p={x:x*.087,y:y*.087,z:(rnd()*.89+.25)*(points.length%2?1:-1),group}
  points.push(p);lookup.set(key,p);return p
 }))
 return {name,layers,poem:poems[index],lines,points}
})
export function angleSet(i,rng=Math.random){
 const swing=()=>Math.round(6+rng()*(5+i))*(rng()>.5?1:-1)*.08
 return Array.from({length:visions[i].layers},()=>[swing(),i===0?0:swing()])
}
export const settled=([a,b])=>Math.hypot(a,b)<.075
export function transform(p,angles){
 const [a,b]=angles[p.group]
 const x=p.x*Math.cos(a)+p.z*Math.sin(a),z=p.z*Math.cos(a)-p.x*Math.sin(a)
 return [x,p.y*Math.cos(b)+z*Math.sin(b),z*Math.cos(b)-p.y*Math.sin(b)]
}
export function starKey(i){return 'stars/'+i}
export function starCount(s){return visions.filter((v,i)=>s.found[starKey(i)]).length}
export function astral(g,v,angles,r,t,layer,complete,world=false){
 const ink=world?'#ffeba2':'#ffe29c',other='#7ce7f4',u=clamp(r/195,.74,1.96)
 const project=p=>{let [x,y,z]=transform(p,angles);return [x*r,y*r,z]}
 g.save();g.lineCap=g.lineJoin='round'
 if(!complete){
  for(const p of v.points){
   if(p.group!==layer)continue
   let x=p.x*r,y=p.y*r
   g.beginPath();g.arc(x,y,3.85*u,0,TAU);g.strokeStyle='#fef6de9a';g.lineWidth=1.3*u;g.stroke()
  }
 }
 for(let pass=0;pass<2;pass++)for(const path of v.lines){
  const n=path[0].group
  g.beginPath()
  for(let p of path){let [x,y]=project(p);g.lineTo(x,y)}
  g.strokeStyle=n?other:ink;g.lineWidth=(pass?1.35:5.8)*u
  g.globalAlpha=(pass?1:.13)*(complete?.97:layer===n?.82:settled(angles[n])?.53:.16)
  g.stroke()
 }
 for(let [i,p] of v.points.entries()){
  let [x,y,z]=project(p)
  const active=complete||p.group===layer
  const d=(1.1+z*.29)*u,shimmer=.915+.085*Math.sin(t*2.3+i*1.26)
  const c=p.group?other:ink
  g.globalAlpha=shimmer*(active?1:settled(angles[p.group])?.7:.33)
  const gl=g.createRadialGradient(x,y,0,x,y,14*d)
  gl.addColorStop(0,c);gl.addColorStop(.24,c+'65');gl.addColorStop(1,c+'00')
  g.fillStyle=gl;g.fillRect(x-14*d,y-14*d,28*d,28*d)
  g.fillStyle='#fffdeb';g.beginPath();g.arc(x,y,2.15*d,0,TAU);g.fill()
  if(i%4===0){
   g.beginPath();g.moveTo(x-7*d,y);g.lineTo(x+7*d,y);g.moveTo(x,y-8*d);g.lineTo(x,y+8*d)
   g.strokeStyle=c;g.lineWidth=1.1*u;g.stroke()
  }
 }
 g.restore()
}
