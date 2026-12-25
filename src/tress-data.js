const n=(x,min,max,fallback)=>Number.isFinite(x)?Math.max(min,Math.min(max,Math.round(x))):fallback
export const zones=['左鬓','右鬓','左后','中后','右后']
export const slices=6
export const hairstyles=['流云披发','松风束尾','垂月双缕','惊鸿卷','落羽短发']
export function cleanTress(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null
 return {style:n(raw.style,0,hairstyles.length-1,0),length:n(raw.length,0,100,64),stiff:n(raw.stiff,0,100,33),density:n(raw.density,0,100,62),trim:Array.from({length:zones.length*slices},(_,i)=>n(raw.trim?.[i],0,100,100))}
}

export const pieces=zones.length*slices
export const count=q=>pieces+Math.round(q.density*.9)
export const cut=(q,ids,part)=>{
 const v=cleanTress(q)
 for(const id of ids)if(id>=0&&id<pieces&&Number.isInteger(id)){
  v.trim[id]=Math.min(v.trim[id],Math.max(0,Math.min(100,Math.floor(part*100))))
 }
 return v
}
export const sections=i=>Array.from({length:slices},(_,k)=>i*slices+k)
export const blendTrim=(q,zone)=>{
 const v=cleanTress(q)
 for(const id of sections(zone))v.trim[id]=Math.max(0,v.trim[id]-16)
 return v
}
export function reflection(id){
 const a=(id/slices)|0,b=id%slices
 return a<2?(1-a)*slices+b:(6-a)*slices+(slices-1-b)
}
export const defaults=raw=>cleanTress(raw||{})

