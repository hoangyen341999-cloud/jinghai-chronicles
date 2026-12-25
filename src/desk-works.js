// A work keeps an immutable copy of the brush strokes. Coordinates are
// measured on the 1280 x 1280 writing surface. The draft stays readable
// by older releases. The shelf is bounded independently from the draft.
export const workLimit=24
export const shelfLimit=102400
export const pointLimit=15250
export const sheets=['素宣','米字格','四方格']
const colors=['松烟','朱砂','石绿','花青','赭石']
const validGlyph=s=>typeof s==='string'&&/^\p{Script=Han}$/u.test(s)?s:''
export const gridOf=s=>sheets[s]&&Number.isInteger(s)?s:0
export function titleFor(s,works){
 const glyph=validGlyph(s.copy)
 const ink=colors[s.strokes[0]?.[0]??0]||colors[0]
 const base=glyph?'临「'+glyph+'」':ink+'小景'
 const names=new Set(works.map(o=>o?.name))
 let name=base
 for(let i=2;names.has(name);i++)name=base+' · '+i
 return name
}
export function workName(v){
 return Array.from(String(v??'').replace(/[\0-\x1f\x7f]/g,' ').trim()).slice(0,18).join('')
}
export const fileName=v=>workName(v).replace(/[\\/:*?"|<>]/g,'·')
const pad=v=>String(v).padStart(2,'0')
export function localDay(d=new Date()){
 return d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate())
}

// Three bytes identify a stroke (pigment then point count), four
// bytes per x,y,radius sample. All values round-trip without smoothing.
export function pack(strokes){
 let bytes=''
 for(const [ink,p] of strokes){
  const count=p.length/3
  bytes+=String.fromCharCode(ink,count>>8,count&255)
  for(let i=0;i<p.length;i+=3){
   const v=(p[i]<<18)|(p[i+1]<<7)|p[i+2]
   bytes+=String.fromCharCode(v>>>24,(v>>>16)&255,(v>>>8)&255,v&255)
  }
 }
 return btoa(bytes)
}
export function picture(work){
 if(!work||typeof work.data!=='string'||work.data.length>106000)return null
 let raw
 try{raw=atob(work.data)}catch{return null}
 const strokes=[]
 const read=i=>raw.charCodeAt(i)
 for(let i=0;i<raw.length;){
  const ink=read(i++),count=read(i++)*256+read(i++)
  if(ink>=colors.length||!count||count>3801||i+4*count>raw.length||strokes.length>=350)return null
  const p=[]
  for(let j=0;j<count;j++){
   const v=(read(i++)<<24)|(read(i++)<<16)|(read(i++)<<8)|read(i++)
   const x=v>>>18,y=(v>>>7)&2047,r=v&127
   if(x>1280||y>1280||!r)return null
   p.push(x,y,r)
  }
  strokes.push([ink,p])
 }
 if(!strokes.length)return null
 return {strokes,grid:gridOf(work.grid),signed:!!work.signed,copy:validGlyph(work.copy)}
}
export const sameWork=(w,s,data)=>w?.data===data&&!!w.signed===!!s.signed
export function snapshot(s,title,day=localDay()){
 return {name:workName(title),day,grid:gridOf(s.grid),signed:!!s.signed,copy:validGlyph(s.copy),data:pack(s.strokes)}
}
export function shelfProblem(p,works){
 if(works.length>workLimit)return '墨册已满。可以先存图，再移出旧作。'
 if(JSON.stringify(works).length>shelfLimit||JSON.stringify({...p,works}).length>344000)return '这一册装不下更多笔迹了。请先存图，再移出旧作。'
 return ''
}
export function changeShelf(ctx,works){
 const p=ctx.progress
 const before=p.works
 const problem=shelfProblem(p,works)
 if(problem)return problem
 p.works=works
 if(ctx.save({inline:true})===false){
  if(before)p.works=before
  else delete p.works
  return '本机没能写入，原作还在。可先存图，离开前请导出行囊。'
 }
 return ''
}
export function capture(ctx,s,title){
 if(!s.strokes.length)return {error:'先在纸上留一笔吧。'}
 const works=Array.isArray(ctx.progress.works)?ctx.progress.works:[]
 const copy=snapshot(s,workName(title)||titleFor(s,works))
 const index=works.findIndex(w=>sameWork(w,s,copy.data))
 if(index>=0)return {index,existing:true}
 const error=changeShelf(ctx,[copy,...works])
 return error?{error}:{index:0,existing:false}
}
