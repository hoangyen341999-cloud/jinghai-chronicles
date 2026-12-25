// Sculpt offsets live on the same closed latitude lattice as the animated face.
// Quantization is 10 μm in head space. Store spans of zeros between brush marks.
export const latitudes=100, longitude=124, pointCount=(latitudes+1)*longitude
export const mirrorIndex=i=>{
 const x=i%longitude
 return i-x+(x<=96?96-x:220-x)
}
const cap=.038,precision=100000,values=pointCount*3
const checked=new Set()
function validate(raw){
 return raw?.v===1&&Number.isFinite(raw.base)&&typeof raw.d==='string'&&raw.d.length<=160000&&raw.d.length%4===0&&/^[A-Za-z0-9+/]*={0,2}$/.test(raw.d)
}
export function decodeBrush(d){
 const out=new Float32Array(values)
 if(!d)return out
 if(typeof d!=='string'||d.length>160000)return null
 let data
 try{data=atob(d)}catch{return null}
 if(!data||data.length%4)return null
 let cursor=0,n=0
 function read(){return data.charCodeAt(cursor++)+(data.charCodeAt(cursor++)<<8)}
 while(cursor<data.length){
  n+=read()
  if(n>=pointCount)return null
  for(let j=0;j<3;j++){
   if(cursor+2>data.length)return null
   const value=(read()<<16)>>16
   if(Math.abs(value)>cap*precision)return null
   out[3*n+j]=value/precision
  }
  n++
 }
 return out
}
export function cleanClay(raw){
 if(!validate(raw))return null
 const base=Math.max(0,Math.min(100,Math.round(raw.base))),d=raw.d
 if(d&&!checked.has(d)){
  if(!decodeBrush(d))return null
  checked.add(d);if(checked.size>12)checked.delete(checked.values().next().value)
 }
 return base===100&&!d?null:{v:1,base,d}
}
export function encodeBrush(offset){
 const b=[],write=x=>b.push(x&255,(x>>8)&255)
 const sample=x=>Number.isFinite(x)?Math.round(Math.max(-cap,Math.min(cap,x))*precision):0
 let skip=0
 for(let i=0;i<values;i+=3){
  const x=sample(offset[i]),y=sample(offset[i+1]),z=sample(offset[i+2])
  if(!x&&!y&&!z){skip++;continue}
  write(skip);skip=0;write(x);write(y);write(z)
 }
 let binary=''
 for(let i=0;i<b.length;i+=8192)binary+=String.fromCharCode(...b.slice(i,i+8192))
 return btoa(binary)
}
const egg=new Float32Array(values)
for(let i=0;i<pointCount;i++){
 const u=i%longitude,angle=u<=96?Math.PI*(u/96-.5):Math.PI*(.5+(u-96)/(longitude-96))
 const lat=Math.PI*Math.floor(i/longitude)/latitudes,y=-Math.cos(lat),slice=Math.sin(lat)*(1+.158*y)
 egg[i*3]=.118*Math.sin(angle)*slice
 egg[i*3+1]=.037+y*.165
 egg[i*3+2]=.006+.009*y-.125*Math.cos(angle)*slice
}
// Bind to UV indices, not world coordinates. Head turns, new expressions and
// subsequent changes to the underlying nose or jaw preserve the brushwork.
export function mold(points,source,amount,offset){
 const k=amount*.01
 for(let i=0;i<values;i++)points[i]=egg[i]+(source[i]-egg[i])*k+(offset?.[i]||0)
}
// The head has a denser front grid than the back. Keep weights in object space.
const mirror=Uint16Array.from({length:pointCount},(_,i)=>mirrorIndex(i))
const max=(x,y)=>Math.max(x,y)
const bounded=x=>Math.max(-cap,Math.min(cap,x))
export function brush(stamp,off,pos,norm){
 const {tool,point,vector,rad,gain,paired}=stamp
 const r2=rad*rad,move=tool==='move'
 const x=point.x,y=point.y,z=point.z
 // Read smoothing from the intact layer, not partly smoothed neighbours.
 const before=tool==='smooth'?off.slice():off
 for(let j=0;j<pointCount;j++){
  const i=j*3
  const dx=pos[i]-x,dy=pos[i+1]-y,dz=pos[i+2]-z
  const l2=dx*dx+dy*dy+dz*dz
  if(l2>=r2)continue
  // When the two stamps overlap the central plane use just the larger weight.
  const other=mirror[j],m=other*3
  if(paired&&m!==i){
   const ex=pos[m]-x,ey=pos[m+1]-y,ez=pos[m+2]-z
   const check=ex*ex+ey*ey+ez*ez
   if(check<l2||check===l2&&other<j)continue
  }
  const f=1-l2/r2,weight=f*f*f*gain
  const col=j%longitude
  const prev=col===0?i+3*(longitude-1):i-3,next=col===longitude-1?i-3*(longitude-1):i+3
  const low=j<longitude?i:i-longitude*3,high=j>=pointCount-longitude?i:i+longitude*3
  for(let k=0;k<3;k++){
   let change
   if(tool==='smooth'){
    const smooth=(before[prev+k]+before[next+k]+before[low+k]+before[high+k])*.25
    change=(smooth-before[i+k]*1.1)*weight
   }else if(move)change=vector[k]*weight
   else change=norm[i+k]*weight*(tool==='carve'?-1:1)
   if(paired&&k===0){
    const across=Math.abs(pos[i]-pos[m])/max(.0001,.45*rad)
    change*=Math.min(1,across)
   }
   off[i+k]=bounded(off[i+k]+change)
   if(paired&&m!==i)off[m+k]=bounded(off[m+k]+(k===0?-change:change))
  }
 }
 // The collapsed rings at each pole need one shared translation.
 for(const start of [0,pointCount-longitude]){
  for(let k=0;k<3;k++){
   let total=0
   for(let j=start;j<start+longitude;j++)total+=off[j*3+k]/longitude
   for(let j=start;j<start+longitude;j++)off[j*3+k]=paired&&k===0?0:total
  }
 }
}
