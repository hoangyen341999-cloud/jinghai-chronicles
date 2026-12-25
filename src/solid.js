import {crags,capRadius} from './skyTerrain.js'
import {region} from './regions.js'
const {min,max,abs,hypot,sin,cos}=Math
export function box(x,z,w,d,low,h,yaw=0){
 return {x,z,w,d,low,h,r:hypot(w,d),c:cos(yaw),s:sin(yaw)}
}
export function campusBounds(buildings,sites,bridgeHeight){
 const out=[]
 for(const b of buildings.schoolBlockers){
  const {id,x,z}=b,a=sites.find(s=>s.id===id),angle=id==='shu'?Math.atan2(a.x-x,a.z-z):Math.atan2(-a.x,-a.z)
  const tower=['ward','math','tower'].includes(id),w=id==='rest'?2.3:3.27,y=a.y
  const point=(u,v)=>[x+u*cos(angle)+v*sin(angle),z+v*cos(angle)-u*sin(angle)]
  if(tower){
   const r=id==='tower'?3.57:2.72
   out.push(box(x,z,r,r,y-1,y+(id==='tower'?18.8:10.5),angle))
  }else{
   for(const j of [-1,1]){
    for(const u of [-w,-.38*w,.38*w,w]){
     const [X,Z]=point(u,j*2.28)
     out.push({x:X,z:Z,r:.482,low:y-.66,h:y+3.74})
    }
    out.push(box(...point(w*j,0),.13,2.2,y-.25,y+1.22,angle))
   }
   out.push(box(...point(0,-2.28),w,.13,y-.22,y+1.22,angle))
   out.push({...b,low:y-.82,h:y+1.33,r:id==='rest'?1.23:1.63})
   out.push(box(x,z,w+.92,3.17,y+(id==='rest'?2.55:3.16),y+(['li','music'].includes(id)?7.96:5.1),angle))
  }
  for(const u of [-2.84,2.84]){
   const [X,Z]=point(u,3.42)
   out.push({x:X,z:Z,r:.43,low:y-.59,h:y+2.15})
  }
 }
 for(const [z,w] of [[5.75,2.6],[24.49,2.83]]){
  const y=bridgeHeight(z)
  for(const x of [-w,w,-w*1.82,w*1.82])out.push({x,z,r:.64,low:y-.96,h:y+5.72})
  out.push(box(0,z,w*1.88,1.38,y+4.12,y+6.94))
 }
 return out
}
export function inside(q,x,y,z,r=.26,height=1.68){
 if(y>=q.h||y+height<=q.low)return false
 const a=x-q.x,b=z-q.z
 if(q.w!=null)return abs(a*q.c-b*q.s)<q.w+r&&abs(a*q.s+b*q.c)<q.d+r
 return a*a+b*b<(q.r+max(0,r-.26))**2
}
// Movement is sampled in short increments even after a slow display frame.
// A wall cancels only its inward component, leaving tangent movement intact.
export function constrain(p,bounds,oldX,oldZ,oldY,r=.26,height=1.68){
 for(let pass=0;pass<3;pass++){
  let hit=false
  for(const q of bounds){
   if(abs(p.x-q.x)>q.r+r||abs(p.z-q.z)>q.r+r||!inside(q,p.x,p.y,p.z,r,height))continue
   if(oldY+height<=q.low+.001&&p.y>=oldY){
    p.y=q.low-height-.002;p.vy=min(0,p.vy);continue
   }
   if(oldY>=q.h-.001&&p.y<=oldY){
    p.y=q.h+.001;p.vy=max(0,p.vy);continue
   }
   const x=p.x-q.x,z=p.z-q.z
   let nx,nz,pen
   if(q.w!=null){
    const dx=x*q.c-z*q.s,dz=x*q.s+z*q.c
    const a=q.w+r-abs(dx),b=q.d+r-abs(dz)
    if(a<b){const sign=dx>=0?1:-1;nx=sign*q.c;nz=-sign*q.s;pen=a}
    else{const sign=dz>=0?1:-1;nx=sign*q.s;nz=sign*q.c;pen=b}
   }else{
    const d=hypot(x,z)
    const angle=d>.0001?Math.atan2(z,x):Math.atan2(oldZ-q.z,oldX-q.x)
    nx=cos(angle);nz=sin(angle);pen=q.r+max(0,r-.26)-d
   }
   p.x+=nx*(pen+.003);p.z+=nz*(pen+.003)
   const dot=p.vx*nx+p.vz*nz
   if(dot<0){p.vx-=dot*nx;p.vz-=dot*nz}
   hit=true
  }
  if(!hit)break
 }
}
const island=region('sword')
export function avoidRock(p,oldY){
 if(abs(p.x-island.x)>34||abs(p.z-island.z)>34)return
 for(let i=0;i<crags.length;i++){
  const [u,v,y,r,depth,k]=crags[i],top=y+island.y
  if(p.y>top-.32||p.y<top-depth-2)continue
  const ratio=Math.max(0,min(1,(top-p.y-.86)/depth))
  const dx=island.x+u+r*.38*sin(i*571)*ratio**2,dz=island.z+v+r*.39*cos(i*66)*ratio**2
  const x=p.x-dx,z=(p.z-dz)/k,t=Math.atan2(x,z)
  if(abs(x)>r*1.36+.3||abs(z)>r*1.36+.3)continue
  const radius=capRadius(i,t)*(1.055-.47*ratio-.52*ratio**16)+.29
  if(hypot(x,z)>radius)continue
  if(oldY+1.8<=top-depth){p.y=top-depth-1.81;p.vy=min(p.vy,0);continue}
  p.x=dx+radius*sin(t);p.z=dz+radius*cos(t)*k
 }
}
export function safeCamera(focus,eye,bounds){
 const dx=eye.x-focus.x,dz=eye.z-focus.z,dy=eye.y-focus.y,n=Math.ceil(hypot(dx,dy,dz)/.21)
 let f=1
 for(const q of bounds){
  if(abs(focus.x-q.x)>q.r+abs(dx)+.3||abs(focus.z-q.z)>q.r+abs(dz)+.3)continue
  if(inside(q,focus.x,focus.y,focus.z,.18,.13))continue
  for(let j=1;j<=n&&j/n<f;j++)if(inside(q,focus.x+dx*j/n,focus.y+dy*j/n,focus.z+dz*j/n,.19,.13)){
   f=max(0,(j-1)/n);break
  }
 }
 if(f<1)eye.set(focus.x+f*dx,focus.y+dy*f,focus.z+dz*f)
 return f
}
