import {facePrint,estimateFrame} from './own-fit.js'
import {fitFor} from './portrait-head.js'
import {hasPlate} from './full-plates.js'
import {newFace,castById} from './cast.js'
export function ownStudio(el,entered,api){
 const starter=hasPlate(entered.likeness)?entered:newFace(entered.body?.gender===1?39:16)
 let value={...starter,animal:0},subject=0,points=[],source=null,closed=false,job=0
 const terms=[['画面左侧瞳孔','画面右侧瞳孔','鼻尖','上下唇交界中心','下巴尖'],['头顶','画面左侧肩峰','画面右侧肩峰','两腿分界处','鞋底与地面交点']]
 el.classList.add('ownStudio')
 el.innerHTML=`<div class="ownField"><canvas aria-label="按提示在照片上依次点选五处"></canvas><div class="ownIntro">
 <svg viewBox="0 0 168 168" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M13 56V13H56M112 13h43v43M13 112v43h43m56 0h43v-43"/><ellipse cx="84" cy="84" rx="43" ry="58"/><path d="M21 86h126M84 19v131M73 117q11 6 22 0" stroke-dasharray="2 5"/><circle cx="65" cy="78" r="4"/><circle cx="103" cy="78" r="4"/><circle cx="84" cy="101" r="3"/><circle cx="84" cy="119" r="3"/><circle cx="84" cy="142" r="3"/></svg>
 <strong>一照入山海</strong><small>选择正面近照或站姿全身照</small></div>
 <b class="ownTip"></b></div>
 <section><header><button data-own="back">返回</button><h2>本人入画</h2><span>照影台</span></header>
 <p>沿用「${castById(starter.likeness).name}」的发冠与衣装。可单独校准脸或身材。</p>
 <div class="ownTabs"><button data-own="portrait">正面近照</button><button data-own="body">全身比例</button></div>
 <div class="ownCaption"></div>
 <input type="file" hidden accept="image/png,image/jpeg,image/webp">
 <div class="ownMarks"><button data-own="open">选择照片</button><button data-own="undo">撤回一点</button><button data-own="reset">清空标记</button></div>
 <label hidden>身高　<input type="number" inputmode="decimal" min="130" max="220" aria-label="身高厘米" placeholder="可不填"> 厘米</label>
 <div class="ownNote" aria-live="polite"></div>
 <footer><small>照片在此设备处理。保存形象后，裁出的脸部纹理会写入本机存档和导出的行囊。请妥善保管行囊。同游只分享角色编号。</small>
 <button data-own="remove">移除当前脸部照片</button>
 <button data-own="done">预览立体形象</button></footer></section>`
 const $=q=>el.querySelector(q),btn=k=>$('[data-own="'+k+'"]')
 const c=$('canvas'),ctx=c.getContext('2d'),file=$('[type=file]'),cm=$('[type=number]'),note=$('.ownNote')
 function update(){
  const ready=points.length===5
  btn('portrait').setAttribute('aria-pressed',subject===0)
  btn('body').setAttribute('aria-pressed',subject===1)
  $('.ownCaption').textContent=subject?'站直，双脚着地，选能看清肩、腿与鞋底的照片。身高可另填。':'尽量平视镜头，脸上光线均匀，双眼和下巴都清楚。'
  $('label').hidden=!subject
  $('.ownIntro').hidden=!!source;c.hidden=!source
  btn('undo').disabled=btn('reset').disabled=!points.length
  btn('remove').hidden=!value.personal
  btn('done').disabled=(!ready&&points.length>0)||(!value.personal&&value.body===starter.body&&!ready&&starter.personal===value.personal)
  btn('open').textContent=source?'换一张':'选择照片'
  const line=ready?'标记完成，预览后仍可捏脸调整':source?'第 '+(points.length+1)+' 点　'+terms[subject][points.length]:'点击「选择照片」开始'
  $('.ownTip').textContent=line
  note.textContent=source?terms[subject].join('　·　'):'支持 JPG、PNG、WebP。原始照片不会随存档保存。'
  if(!source)return
  ctx.drawImage(source,0,0,c.width,c.height)
  const r=Math.max(6,c.width*.012,c.height*.009)
  for(let i=0;i<points.length;i++){
   const [x,y]=points[i]
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.lineWidth=r*.22;ctx.strokeStyle='#042732';ctx.stroke()
   ctx.strokeStyle='#fff49d';ctx.lineWidth=r*.14;ctx.stroke()
   ctx.fillStyle='#ffefa1';ctx.beginPath();ctx.arc(x,y,r*.22,0,Math.PI*2);ctx.fill()
   const x0=x+r*1.6,y0=y-r*1.6
   ctx.font='bold '+(1.45*r)+'px sans-serif';ctx.lineWidth=r*.3;ctx.strokeStyle='#082e35';ctx.strokeText(i+1,x0,y0);ctx.fillText(i+1,x0,y0)
  }
 }
 function commit(){
  if(!points.length)return true
  if(points.length!==5){note.textContent='请完成五处标记，或点「清空标记」再切换。';return false}
  try{
   if(subject)value={...value,body:estimateFrame(points,value.body,cm.value)}
   else value={...value,...facePrint(cached(),points,fitFor(value.likeness))}
   return true
  }catch(e){note.textContent=e.message;return false}
 }
 function cached(){
  const clean=document.createElement('canvas');clean.width=c.width;clean.height=c.height
  clean.getContext('2d').drawImage(source,0,0,c.width,c.height)
  return clean
 }
 function choose(i){
  if(subject===i||!commit())return
  subject=i;source=null;points=[];job++;update()
  note.textContent='另一页的调整已暂存，点「预览立体形象」一起查看。'
 }
 file.onchange=async()=>{
  const f=file.files[0];file.value=''
  if(!f)return
  if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>24000000){note.textContent='请选择 24 MB 以内的 JPG、PNG 或 WebP 照片。';return}
  const n=++job,url=URL.createObjectURL(f)
  try{
   const img=new Image();img.src=url;await img.decode()
   if(closed||n!==job)return
   const k=Math.min(1,2160/Math.max(img.naturalWidth,img.naturalHeight))
   c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k)
   c.style.aspectRatio=c.width+'/'+c.height
   source=img;points=[];update()
  }catch{note.textContent='无法读取这张图，请换一张。'}finally{URL.revokeObjectURL(url)}
 }
 c.onclick=e=>{
  if(!source||points.length===5)return
  const box=c.getBoundingClientRect()
  points.push([(e.clientX-box.left)/box.width*c.width,(e.clientY-box.top)/box.height*c.height]);update()
 }
 el.onclick=e=>{
  switch(e.target.closest('[data-own]')?.dataset.own){
   case 'back':api.cancel();break
   case 'portrait':choose(0);break
   case 'body':choose(1);break
   case 'open':file.click();break
   case 'undo':points.pop();update();break
   case 'reset':points=[];update();break
   case 'remove':delete value.personal;points=[];source=null;job++;update();note.textContent='已清除当前照片，保存形象后生效。另存的画册需分别移除。';break
   case 'done':if(commit())api.apply(value);break
  }
 }
 const esc=e=>{if(e.key==='Escape'){e.preventDefault();api.cancel()}}
 window.addEventListener('keydown',esc);update();btn('open').focus()
 return ()=>{closed=true;source=null;file.onchange=c.onclick=el.onclick=null;window.removeEventListener('keydown',esc)}
}

