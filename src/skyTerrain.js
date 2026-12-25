// All coordinates are relative to the centre of the sword court. Separate
// volumes let a boat pass beneath the rocks and a glider land on the ledges.
const {sin,cos,hypot,min,max,atan2,abs}=Math
export const crags=[
 // x, z, top, radius, depth below top, minor axis
 [0,0,0,10.07,19,1],
 [0,-13,0,6.28,22,.88],
 [-15,-15,8,4.52,28,1],
 [16,-4,1,5.6,23,1.04],
 [1,17.3,-3,4.67,20,1.13],
 [-17,3,5.1,3.35,24,1.19],[-21,1,2,2.09,19,.95],[-16,7,2.9,1.95,19,1],
 [-19,14,-.3,2.86,22,.85],[-24,10,4.8,2.28,20,1.25],
 [-23,-7,11,3.3,30,1.18],[-20,-9,7.2,2.52,26,.8],
 [-7,-22,10.7,3.64,30,1],[-4,-24,6.7,2.17,21,1.12],
 [8,-22,16,3.88,38,1.23],[12.5,-20,13.4,2.38,32,.89],[6,-18,9.3,2.21,27,1],
 [18,-15,9.3,3.7,25,.85],[22,-14,7.1,2,18,1],
 [25,-3,12.8,3.8,34,1.11],[24,2,6.3,2.15,26,.76],
 [19,10,2.17,4.1,24,1.02],[22,14,-1,2,19,1.13],
 [12,18,5.8,2.7,26,1.2],[9,20,2.3,1.65,23,1.12],
 [-9,19,-6.6,2.72,16,1.05],[-12,21,-9,1.36,10,1],
 [-12,-4,-3.9,1.83,17,1.08],[9,10,-5.6,1.9,11,1.1]
]
export function capRadius(i,t){
 const r=crags[i][3]
 return r*(1+.052*sin(t*5+i)+.033*cos(t*9-i)+.025*cos(t*15+2*i))
}
// A gentle landing at either end of each ramp keeps movement reversible.
// Endpoints are on the cap. Radius includes the rope handrail.
export const spans=[
 [-6.72,-5.71,-12.96,-12.37,8,1.33],
 [8.81,-2.2,12.21,-3.05,1,1.24],
 [.53,8.72,.89,13.83,-3,1.28]
].map(([x,z,a,b,h,w])=>{
 const l=hypot(a-x,b-z)
 return {x,z,dx:(a-x)/l,dz:(b-z)/l,h,w,l}
})
export const spanHeight=(s,t)=>{
 // The upper landing clears the highest point of the irregular rock rim.
 if(s.h<0)return s.h*max(0,(t-.39)/.61)
 return s.h*min(1,t/(s.h>1?.889:.45))
}
export function bridgeAt(x,z){
 for(const s of spans){
  const u=x-s.x,v=z-s.z,d=u*s.dx+v*s.dz
  if(d<0||d>s.l||abs(u*s.dz-v*s.dx)>s.w)continue
  return spanHeight(s,d/s.l)
 }
 return null
}
export function shelfAt(x,z,alt=Infinity){
 let h=-37
 const bridge=bridgeAt(x,z)
 if(bridge!==null&&alt>=bridge-2)h=bridge
 for(let i=0;i<crags.length;i++){
  const [u,v,y,r,depth,k]=crags[i]
  if(y<=h||alt<y-depth*.71)continue
  const dx=x-u,dz=(z-v)/k
  if(abs(dx)>r*1.12||abs(dz)>r*1.12)continue
  const d=hypot(dx,dz)
  if(d<=capRadius(i,atan2(dx,dz)))h=y
 }
 // A skylight in the grotto roof is also an aerial entrance.
 if(alt>5.8&&x>11&&x<21&&z>-9&&z<1){
  const t=atan2(x-16,z+4),r=hypot(x-16,z+4)
  if(r>1.83+.19*cos(5*t)&&r<4.58+.13*sin(5*t))h=max(h,7.68)
 }
 return h
}
