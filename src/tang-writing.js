import {tang,showStone,credit,tile} from './tang-models.js'
import {capture,pack,picture} from './desk-works.js'

const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
// Compare equal arc lengths. A fast finger may report only the corners.
// A reverse stroke, detour or shortcut across a bent stroke must still fail.
export function resample(path,size){
 const arc=[0]
 for(let i=1;i<path.length;i++)arc.push(arc.at(-1)+distance(path[i-1],path[i]))
 if(!arc.at(-1))return []
 let j=1
 return Array.from({length:size},(_,i)=>{
  const d=i*arc.at(-1)/(size-1)
  while(j+1<arc.length&&arc[j]<d)j++
  const t=(d-arc[j-1])/(arc[j]-arc[j-1]||1)
  return path[j-1].map((v,k)=>v+(path[j][k]-v)*t)
 })
}
export function checkLine(model,path){
 const drawn=resample(path,35),line=resample(model,35)
 if(drawn.length<2||distance(drawn[0],line[0])>=19)return '从朱点落笔，再向空圈拖动。'
 if(distance(drawn.at(-1),line.at(-1))>=19)return '笔还没停在空圈里，试试再走一点。'
 if(line.some((p,i)=>distance(p,drawn[i])>21))return '慢一点，跟着金线转弯，中途别抬手。'
 const vec=p=>[p.at(-1)[0]-p[0][0],p.at(-1)[1]-p[0][1]]
 const [x,y]=vec(line),[a,b]=vec(drawn)
 if(x*a+y*b<.2*(x*x+y*y))return '看准起笔和收笔的方向，再写一次。'
 return ''
}
const button=(key,text)=>`<button type="button" data-tang="${key}" class="disc thin"${['undo','practice'].includes(key)?' data-letter="'+key+'"':''}>${text}</button>`
const normal=points=>points.map(p=>p.map(v=>Math.round(Math.min(200,Math.max(0,v)))))
const toDesk=lines=>lines.map(line=>[0,line.flatMap(([x,y,w=8])=>[Math.round(106+x*5.34),Math.round(106+y*5.34),Math.round(w*5.34)])])
function savedLines(draft,model){
 const saved=picture(draft)
 if(!saved||saved.copy!==model.glyph||saved.strokes.length>model.lines.length)return []
 const lines=saved.strokes.map(([,points])=>Array.from({length:points.length/3},(_,i)=>[
  Math.round((points[i*3]-106)/5.34),Math.round((points[i*3+1]-106)/5.34),Math.round(points[i*3+2]/5.34)
 ]))
 return lines.every((line,i)=>line.length<58&&!checkLine(model.lines[i],line))?lines:[]
}

// Both the short academy lesson and the practice album use this same sheet.
// The practice album saves its own lines and never replaces the freehand draft.
export function tangWriting(root,{index=0,ctx=null,feedback,finish,help,change,sound}){
 const entry=tang[index],lines=entry.lines,album=!!ctx
 const records=album?(ctx.progress.rubbings??={}):{}
 let written=savedLines(records[index],entry),path=[],pointer=null,assisted=false,previous=0
 const group=()=>`<div class="tg-chooser">${button('prev','‹')}<select aria-label="更换碑字" data-tang-select>
 ${tang.map((m,i)=>`<option value="${i}" ${i===index?'selected':''}>${String(i+1).padStart(2,'0')}　${m.glyph}${m.glyph===m.modern?'':'（'+m.modern+'）'}${records[i]?.done?'　✓':''}</option>`).join('')}
 </select>${button('next','›')}</div>`
 root.innerHTML=`<div class="tg-write${album?' tg-album':''}">
  <aside class="tg-model"><figure>${tile(entry,entry.glyph+'字原拓局部')}<figcaption>原拓 · 第 ${entry.page} 幅</figcaption></figure>
   <div>${group()}<p class="tg-advice">${entry.hint}</p><small>碑文「${entry.phrase}」</small></div>
  </aside>
  <div class="tg-sheet"><canvas class="imitate" width="800" height="800" aria-label="沿欧阳询碑字临写${entry.glyph}"></canvas>
   <div class="tg-actions">${button('undo','重写')}${album?button('back','退一笔'):button('practice','跟写一笔')}<b></b></div>
  </div>
 </div>${album?'<div class="tg-finish"></div>':''}
 <small class="tg-credit">${credit}${entry.page} 幅。金线为教学笔路。</small>`
 const at=s=>root.querySelector(s)
 const sheet=at('.imitate'),c=sheet.getContext('2d'),model=at('.tg-stone')
 const mask=document.createElement('canvas');mask.width=mask.height=216
 const ink=mask.getContext('2d')
 c.scale(4,4);c.lineCap='round';c.lineJoin='round'
 function stroke(shape,color,w){
  c.beginPath()
  for(const [x,y] of shape)c.lineTo(x,y)
  c.strokeStyle=color;c.lineWidth=w;c.stroke()
 }
 function paintLine(points){
  for(let i=1;i<points.length;i++)stroke([points[i-1],points[i]],'#13333d',points[i][2]||8)
 }
 function render(){
  const line=lines[written.length]
  c.clearRect(0,0,200,200)
  if(line){
   c.drawImage(mask,0,0,200,200)
   stroke(line,'#f5b532',4.2)
  }
  for(const prior of written)paintLine(prior)
  if(line){
   for(const [point,color,r] of [[line.at(-1),'#fff9db',3.2],[line[0],'#bb3929',4.6]]){
    c.beginPath();c.arc(...point,r,0,Math.PI*2);c.fillStyle=color;c.fill()
    c.strokeStyle=color==='#bb3929'?'#fff4d4':'#853913';c.lineWidth=1.1;c.stroke()
   }
   paintLine(path)
  }
  at('.tg-actions b').textContent=line?(written.length+1)+' / '+lines.length+' 笔':'收笔'
  if(album){
   at('[data-tang="back"]').disabled=!written.length
   at('.tg-finish').innerHTML=line?'':button('keep','收进墨册')+button('next','临下一字 →')
  }
 }
 showStone(model,entry,()=>{
  ink.drawImage(model,0,0)
  const data=ink.getImageData(0,0,216,216)
  for(let i=0;i<data.data.length;i+=4){
   const a=Math.max(0,data.data[i]-65)
   data.data.set([83,59,42,Math.min(155,a*.89)],i)
  }
  ink.putImageData(data,0,0);render()
 })
 function save(){
  if(!album)return
  records[index]={copy:entry.glyph,data:pack(toDesk(written)),done:!!records[index]?.done||written.length===lines.length}
  ctx.save()
 }
 function accept(){
  const sub=path.length>56?resample(path,56):path
  written.push(normal(sub));path=[];save();render()
  if(written.length===lines.length){
   if(album){
    at('select').selectedOptions[0].textContent=at('select').selectedOptions[0].textContent.replace(/　✓$/,'')+'　✓'
    feedback('「'+entry.glyph+'」已临成。可收进墨册，或换一字。')
    sound('good')
   }else finish(assisted?null:written.map(line=>line.map(([x,y])=>[x,y])),entry)
  }else{
   sound('tap')
   feedback('第 '+(written.length+1)+' 笔，从朱点写到空圈。')
  }
 }
 function xy(e){
  const r=sheet.getBoundingClientRect()
  return [(e.clientX-r.left)/r.width*200,(e.clientY-r.top)/r.height*200]
 }
 sheet.onpointerdown=e=>{
  if(pointer!==null||written.length===lines.length||e.button!==0)return
  const p=xy(e)
  if(distance(p,lines[written.length][0])>=19){feedback('请从朱点起笔。');return}
  sheet.setPointerCapture(e.pointerId);pointer=e.pointerId;path=[[...p,7]];previous=e.timeStamp
 }
 sheet.onpointermove=e=>{
  if(pointer!==e.pointerId)return
  const p=xy(e),last=path.at(-1)
  if(distance(last,p)<.5||path.length>2048)return
  p[2]=Math.min(11,Math.max(4,11-distance(last,p)*6/Math.max(1,e.timeStamp-previous)))
  path.push(p);previous=e.timeStamp
  stroke([last,p],'#143240',p[2])
 }
 sheet.onlostpointercapture=sheet.onpointercancel=e=>{
  if(e.pointerId===pointer){pointer=null;path=[];render()}
 }
 sheet.onpointerup=e=>{
  if(pointer!==e.pointerId)return
  pointer=null
  path.push([...xy(e),5])
  const issue=checkLine(lines[written.length],path)
  if(issue){path=[];render();feedback(issue,true)}
  else accept()
 }
 at('select').onchange=e=>{if(pointer===null)change(+e.target.value);else e.target.value=index}
 root.onclick=e=>{
  const command=e.target.closest('[data-tang]')?.dataset.tang
  if(!command||pointer!==null)return
  if(command==='next'||command==='prev')return change((index+(command==='next'?1:-1)+tang.length)%tang.length)
  if(command==='undo'||command==='back'){
   if(command==='back')written.pop()
   else written=[]
   save();render();feedback('从朱点开始，顺着金线写。')
  }
  if(command==='practice'&&!album&&lines[written.length]){
   assisted=true;help();path=lines[written.length];accept()
  }
  if(command==='keep'&&album&&written.length===lines.length){
   const saved=capture(ctx,{strokes:toDesk(written),copy:entry.glyph,grid:1,signed:true},'欧楷 · '+entry.glyph)
   feedback(saved.error||(saved.existing?'墨册已有这张字。':'已收进墨册。打开「写画 → 墨册」可存图。'))
  }
 }
 render()
}
