// Walkable terraces are layered above the sea. Undefined altitude refers
// to the surface at sea level, so chart sampling never raises the water.
export const court={x:88,z:-126,y:69}
export const cloudGate={id:'cloud',name:'云上宫阙',x:88,y:69,z:-96,view:0,region:true}
export const starHall={id:'observatory',name:'观星阁',x:88,y:72,z:-128,view:0,region:true}
export const terraces=[
 // centre x, centre z, rise, half-width, half-depth, underside depth
 [0,29,0,7.3,6.3,2.5],[0,18,0,3.7,5.1,1.18],[0,11,0,13,2.7,2],
 [0,-4,3,13,9,4.75],[0,-18,3,3.2,5.03,1.14],[0,-30,3,8,7.1,3],
 ...[-1,1].flatMap(d=>[[d*19,0,3,6.1,2.38,1.1],[d*30,0,3,6.4,7.8,3.15],[d*20,13,0,5.1,5.6,2.5],[d*14,11,0,1.45,1.7,1.1]])
]
export const cloudsAt=(x,z,y)=>{
 if(!Number.isFinite(y)||y<62||Math.abs(x-court.x)>39||Math.abs(z-court.z)>39)return null
 const u=x-court.x,v=z-court.z
 if(v>=4.97&&v<=8.51&&Math.abs(u)<=5.55)return court.y+Math.min(3,Math.max(0,8.5-v)*3/3.5)+.086
 for(const [a,b,r,w,d] of terraces)if(Math.abs(u-a)<=w&&Math.abs(v-b)<=d&&y>=court.y+r-.82)return court.y+r+.065
 return null
}
export const unlocked=s=>!!s.found?.['achievement/dimension']
export const beyond=s=>unlocked(s)&&s.dimension===true
export function atCourt(p){
 return p.y>66&&p.on&&cloudsAt(p.x,p.z,p.y)!==null
}
export function atHall(p){
 return atCourt(p)&&Math.abs(p.x-starHall.x)<6.3&&Math.abs(p.z-starHall.z)<5.4
}
