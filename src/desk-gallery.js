import {surface,drawInk,D} from './desk-paper.js'
import {capture,changeShelf,fileName,pack,picture,sameWork,sheets,shelfLimit,shelfProblem,titleFor,workLimit,workName} from './desk-works.js'
import {esc} from './mark.js'

const serif='"Kaiti SC","STKaiti","KaiTi","Songti SC","STSong",serif'
const canvas=(name='work')=>'<canvas data-art="'+name+'"></canvas>'
const code=(k,i)=>k+'-'+i
const workInfo=s=>s.strokes.length+' 笔 · '+new Set(s.strokes.map(([i])=>i)).size+' 色'
const model=s=>s.copy?'临「'+s.copy+'」':sheets[s.grid]||sheets[0]

function sheet(c,paper,art,x,y,edge,grid=false){
 c.save();c.translate(x,y);c.scale(edge/D,edge/D)
 c.drawImage(paper,0,0)
 drawInk(c,grid?{...art,copy:''}:art,grid)
 c.restore()
}
function page(c,paper,items,index,count,width){
 const height=width*1.375
 c.canvas.width=width;c.canvas.height=height
 c.save();c.scale(width/1024,width/1024)
 const shade=c.createLinearGradient(0,0,1024,1408)
 shade.addColorStop(0,'#103943');shade.addColorStop(.57,'#17484b');shade.addColorStop(1,'#0c313a')
 c.fillStyle=shade;c.fillRect(0,0,1024,1408)
 c.strokeStyle='#f4d5980e';c.lineWidth=1
 for(let i=-1400;i<=1024;i+=11){
  c.beginPath();c.moveTo(i,0);c.lineTo(i+1408,1408);c.stroke()
 }
 c.strokeStyle='#dbb175';c.lineWidth=2;c.strokeRect(25,25,974,1358)
 c.lineWidth=1;c.strokeRect(31,31,962,1346)
 c.fillStyle='#ebc887';c.font='bold 28px '+serif;c.textAlign='left';c.textBaseline='middle'
 c.fillText('沧 澜 书 院',68,83)
 c.textAlign='center';c.font='bold 52px '+serif;c.fillStyle='#ffefbf'
 c.fillText('墨  册',512,89)
 c.fillStyle='#b4432c';c.fillRect(916,54,45,62)
 c.strokeStyle='#ffe5b1';c.strokeRect(920,58,37,54)
 c.font='bold 25px '+serif;c.fillStyle='#ffebbe';c.fillText('归',939,73);c.fillText('字',939,98)
 c.beginPath();c.moveTo(64,137);c.lineTo(960,137);c.stroke()
 const pair=items.length===2
 const columns=items.length<=2?1:2,rows=Math.ceil(items.length/columns)
 const bw=900/columns,bh=1160/rows,d=Math.floor(Math.min(bw-30,bh-59))
 for(let [n,w] of items.entries()){
  const art=picture(w)
  if(!art)continue
  const lastSingle=items.length%2&&n===items.length-1
  const cx=pair?(n?670:354):lastSingle?512:62+bw*(.5+n%columns)
  const y=164+bh*(.5+Math.floor(n/columns))-.5*(d+(pair?0:48))
  sheet(c,paper,art,cx-d*.5,y,d)
  c.strokeStyle='#eac88f';c.strokeRect(cx-d*.5-5,y-5,d+10,d+10)
  const name=workName(w.name)
  if(pair){
   const u=n?230:794,v=y+d/2
   c.strokeStyle='#dfc38e';c.fillStyle='#925039';c.lineWidth=2
   c.beginPath();c.arc(u,v-124,27,0,Math.PI*2);c.fill();c.stroke()
   c.font='bold 32px '+serif;c.fillStyle='#f9deb1';c.fillText(n?'二':'一',u,v-122)
   const letters=Array.from(name),rows=letters.length<=8?[name]:[letters.slice(0,9).join(''),letters.slice(9).join('')]
   c.font='bold 39px '+serif
   for(const [i,label] of rows.entries())c.fillText(label,u,v-16+i*45-(rows.length-1)*22,288)
   c.beginPath();c.moveTo(u-62,v+49);c.lineTo(u+62,v+49);c.stroke()
   c.fillStyle='#d5e7d5';c.font='24px '+serif
   c.fillText(workInfo(art),u,v+102)
   c.font='23px Georgia,serif';c.fillText(String(w.day),u,v+142,255)
  }else{
   c.fillStyle='#f6dfb1';c.font='bold '+(items.length===1?39:24)+'px '+serif
   c.fillText(name,cx,y+d+(items.length===1?55:30),bw-30)
   if(items.length===1){
    c.fillStyle='#d5e7d5';c.font='25px '+serif
    c.fillText(String(w.day)+'   ·   '+workInfo(art),cx,y+d+109,850)
   }
  }
 }
 c.font='20px '+serif;c.fillStyle='#f2d499'
 c.fillText('第 '+(index+1)+' 卷   ·   共 '+count+' 卷',512,1344)
 c.restore()
}

export function studio(ctx,api){
 const {get,control,show,hide,sync,say,query}=api,p=ctx.progress
 const items=()=>Array.isArray(p.works)?p.works:[]
 let animation=0
 function cancel(){if(animation)cancelAnimationFrame(animation);animation=0}
 function fill(name,art,grid=false){
  const e=query('[data-art="'+name+'"]')
  e.width=e.height=name==='work'?1024:360
  if(art)sheet(e.getContext('2d'),get().paper,art,0,0,e.width,grid)
 }
 function feedback(message){
  const el=query('.d-work-response')
  if(el){el.textContent=message;el.scrollIntoView({block:'nearest'})}
  else say(message)
 }
 function travel(){
  const moved=get().strokes.some(([,p])=>{
   for(let i=3;i<p.length;i+=3)if(Math.hypot(p[i]-p[0],p[i+1]-p[1])>=18)return true
   return false
  })
  if(moved&&ctx.discover('shu-brush','纸上山河','你用自己的笔触为归字帖添了一页。')){
   ctx.save();return '新发现 · 纸上山河'
  }
  return ''
 }
 function download(c,name){
  const a=document.createElement('a')
  a.download='归字帖·'+name+'.png';a.href=c.canvas.toDataURL('image/png');a.click()
  ctx.sfx('good')
 }
 function exportOne(art,name,grid=false){
  if(!art?.strokes.length){feedback('先在纸上留一笔吧。');return}
  const c=surface(2048)
  sheet(c,get().paper,art,0,0,2048,grid)
  download(c,fileName(name)+(grid?'·带格':''))
  if(art===get()){
   const message=travel()
   if(message)say(message)
  }
 }
 function draftHint(){
  const list=items(),draft=get()
  if(!list.length)return ''
  if(!draft.strokes.length)return ctx.hangArt&&!draft.copy?'拖动写画。也可点「墨册」，选一幅旧作放纸鸢。':''
  const data=pack(draft.strokes),saved=list.find(w=>sameWork(w,draft,data))
  if(!saved)return ''
  if(!ctx.hangArt)return '这幅画已在「墨册」里，可以回看笔序或续画。'
  return saved.flying?'这幅画正在天上飞。点「墨册」可收起纸鸢。':'这幅画已收藏。点「墨册」，选中它就能放纸鸢。'
 }
 function shelf(message=''){
  const list=items(),draft=get()
  const live=draft.strokes.length,data=live?pack(draft.strokes):null
  const onFile=list.some(w=>sameWork(w,draft,data))
  const full=live&&!onFile?shelfProblem(ctx.progress,[{data},...list]):''
  const action=full?control('saveDraft','存草稿图','camera','d-gold'):control('keepInk',onFile?'已收 · 查看':'收藏这幅','book','d-gold')
  const current=live?`<div class="d-ink-mini">${canvas('draft')}<div>当前草稿 <small>${workInfo(draft)}</small></div>${action}</div>`:''
  const entries=list.map((w,i)=>
   `<button type="button" data-d="artwork-${i}" class="d-ink-item">${canvas('tile'+i)}<strong>${esc(workName(w?.name)||'旧作')}</strong><small>${esc(w?.day)}${w.flying?' · 纸鸢在飞':''}</small></button>`).join('')
  const count=list.length
  const used=count?Math.min(100,Math.ceil(JSON.stringify(list).length*100/shelfLimit)):0
  const bar=(count>1?control('compare','叠看','eye'):'')+(count?control('folio-0','合卷图','camera'):'')
  show('studio','我的墨册 · '+count+' / '+workLimit,`${current}<p class="d-work-response" role="status">${esc(message||full)}</p>
   <div class="d-options">${control('close','回到案前','back')}${bar}</div>
   ${count?'<p class="d-art-note">笔迹容量已用 '+used+'%。导出行囊会带上墨册。'+(ctx.hangArt?'点一幅画，可放纸鸢。':'')+'</p>':''}
   ${count?'<div class="d-ink-cabinet d-cabinet-'+count+'">'+entries+'</div>':'<p>在宣纸上写几个字，或用喜欢的墨色画一幅画。回到这里，给它取名，就能随时翻看和续画。</p>'}
   `)
  if(live)fill('draft',draft)
  list.forEach((work,i)=>fill('tile'+i,picture(work)))
 }
 function nameForm(index){
  const list=items(),w=list[index],art=get()
  if(!w&&!art.strokes.length)return shelf('先在纸上留一笔吧。')
  if(!w){
   const data=pack(art.strokes),exists=list.findIndex(t=>sameWork(t,art,data))
   if(exists>=0)return detail(exists,'这幅已在墨册里。')
  }
  const text=w?workName(w.name):titleFor(art,list)
  show('nameWork',w?'为作品改名':'收进墨册',`<div class="d-ink-mini">${canvas('title')}<label>作品名<input aria-label="作品名" maxlength="18" autocomplete="off" placeholder="${esc(text)}" value="${esc(text)}"></label></div>
   <p>收藏后仍可以在原稿上修改。底字与格线只供练笔。</p><p class="d-work-response" role="status"></p>
   <div class="d-options">${control(w?'artwork-'+index:'gallery','返回','back')}${w?'':control('saveDraft','存图','camera')}${control('saveInk-'+(w?index:'draft'),w?'保存名字':'收藏','check','d-gold')}</div>`)
  fill('title',w?picture(w):art)
  const field=query('.d-nameWork input')
  field.focus({preventScroll:true});field.select()
 }
 function save(index){
  const name=workName(query('.d-nameWork input').value),list=items().slice()
  if(index==='draft'){
   const saved=capture(ctx,get(),name)
   if(saved.error)return feedback(saved.error)
   ctx.sfx('good');return detail(saved.index,saved.existing?'这幅已收录。':travel()||'已收进墨册，原稿仍在案上。')
  }
  const w=list[+index]
  if(!w||!name)return feedback('给作品留一个名字吧。')
  list[+index]={...w,name}
  const problem=changeShelf(ctx,list)
  if(problem)return feedback(problem)
  detail(+index,'名字已更新。')
 }
 function detail(index,message=''){
  const w=items()[index],art=picture(w)
  if(!art)return show('invalidInk','未能打开作品',`<p>这幅作品的笔迹数据不完整。其余作品仍在墨册。</p><div class="d-options">${control('gallery','回墨册','back')}${control(code('forgetInk',index),'移出','trash')}</div>`)
  show('inkDetail','墨册 · 第 '+(index+1)+' 幅',`<div class="d-ink-view">${canvas()}<h4>${esc(workName(w.name))}</h4>
   <small>${esc(w.day)}　${model(art)} · ${workInfo(art)}</small>
   <p class="d-work-response" role="status">${esc(message)}</p>
   <div class="d-options">${control(code('retrace',index),'看笔序','play')}${control(code('continueInk',index),'续画','pen')}${control(code('fileInk',index),'存图','camera','d-gold')}${ctx.hangArt?control(code('kite',index),w.flying?'收纸鸢':'放纸鸢','','d-gold'):''}</div>
   <div class="d-options d-quiet">${control('gallery','回墨册','back')}${control(code('editInk',index),'改名')}${art.grid?control(code('gridInk',index),'带格图'):''}${control(code('forgetInk',index),'移出')}</div></div>`)
  fill('work',art)
 }
 function retrace(i){
  const art=picture(items()[i]),e=query('[data-art="work"]'),label=query('.d-work-response')
  if(!art||!e)return
  const strokes=art.strokes,c=e.getContext('2d')
  const control=query('[data-d="retrace-'+i+'"]')
  if(animation){cancel();fill('work',art);label.textContent='';control.lastChild.textContent='看笔序';return}
  const start=performance.now(),weights=strokes.map(([,p])=>Math.min(240,p.length/3)+14)
  const sum=weights.reduce((a,b)=>a+b,0),duration=Math.max(1900,Math.min(15000,strokes.length*630))
  control.lastChild.textContent='结束'
  let prev=0
  function tick(now){
   const elapsed=now-start
   if(elapsed>=duration){
    fill('work',art);animation=0
    label.textContent='共 '+strokes.length+' 笔。依照落笔次序重现。'
    control.lastChild.textContent='看笔序';return
   }
   animation=requestAnimationFrame(tick)
   if(now-prev<36)return
   prev=now
   let budget=sum*elapsed/duration,k=0
   while(k<weights.length-1&&budget>=weights[k])budget-=weights[k++]
   const drawn=strokes.slice(0,k),[col,pts]=strokes[k]
   const count=Math.max(1,Math.floor(pts.length/3*budget/Math.max(1,weights[k]-6)))
   drawn.push([col,pts.slice(0,count*3)])
   sheet(c,get().paper,{strokes:drawn,signed:false},0,0,e.width)
   label.textContent='第 '+(k+1)+' 笔 / 共 '+strokes.length+' 笔'
  }
  animation=requestAnimationFrame(tick)
 }
 function load(index,confirmed=false){
  const art=picture(items()[index]),draft=get()
  if(!art)return shelf()
  if(!confirmed&&draft.strokes.length){
   const data=pack(draft.strokes)
   if(!items().some(w=>sameWork(w,draft,data))){
    const full=shelfProblem(ctx.progress,[{data},...items()])
    const save=full?control('saveDraft','存草稿图','camera','d-gold'):control('keepInk','先收藏','book','d-gold')
    return show('keepDraft','换一张草稿？',`<p>续画会替换案上还没收藏的草稿。墨册里的原作会保留。</p>
     <div class="d-options">${control('close','取消')}${save}${control(code('restoreInk',index),'替换草稿')}</div>`)
   }
  }
  Object.assign(draft,art,{reversed:[],ink:art.strokes.at(-1)[0]})
  hide();sync();say('原作已保留。添几笔后，可以另存一幅。')
 }
 function remove(i,confirmed=false){
  const list=items().slice()
  if(!(i in list))return shelf()
  if(!confirmed)return show('forget','从墨册移出？',`<p>「${esc(workName(list[i]?.name)||'这幅旧作')}」将从墨册移除，案上的草稿不变。可以先存下图片。</p>
   <p class="d-work-response" role="status"></p><div class="d-options">${control(code('artwork',i),'取消')}${control(code('fileInk',i),'存图','camera')}${control(code('dropInk',i),'移出','trash')}</div>`)
  list.splice(i,1)
  const problem=changeShelf(ctx,list)
  if(problem)return feedback(problem)
  shelf('已移出墨册。')
 }
 function compare(){
  const list=items(),recent=list[0]
  if(list.length<2)return shelf()
  let older=list.findLastIndex?.(w=>w?.copy&&w.copy===recent?.copy)
  if(!older||older<0)older=list.length-1
  const select=(id,label,n)=>`<label>${label}<select aria-label="${label}" data-pair="${id}">${list.map((w,i)=>`<option value="${i}" ${i===n?'selected':''}>${i+1} · ${esc(workName(w?.name)||'旧作')}</option>`).join('')}</select></label>`
  show('compare','叠看两幅作品',`<div class="d-pair">${select(0,'朱色底稿',older)}${select(1,'青色覆稿',0)}</div>
   <div class="d-ink-view">${canvas()}<p>用朱、青两色叠看两次练笔。颜色深的地方是重合的笔迹。</p></div>
   <div class="d-options d-pair-tools">${control('gallery','回墨册','back')}${control('layer-0','只看朱')}${control('layer-2','叠看','','chosen')}${control('layer-1','只看青')}</div>`)
  const controls=[0,1].map(i=>query('[data-pair="'+i+'"]'))
  let prev=controls.map(e=>e.value)
  controls.forEach((select,k)=>select.addEventListener('change',()=>{
   const other=controls[1-k]
   if(select.value===other.value)other.value=prev[k]
   prev=controls.map(e=>e.value)
   layer(2)
  }))
  layer(2)
 }
 function layer(on){
  const out=query('[data-art="work"]')
  if(!out)return
  out.width=out.height=1024
  const c=out.getContext('2d'),list=items()
  c.scale(1024/D,1024/D);c.drawImage(get().paper,0,0)
  c.globalCompositeOperation='multiply';c.globalAlpha=.88
  const pair=[0,1].map(j=>query('[data-pair="'+j+'"]'))
  for(let j=0;j<2;j++){
   const art=picture(list[Number(pair[j].value)])
   if(art&&(on===j||on===2))drawInk(c,{...art,signed:false},false,j?'#187d9e':'#c54536')
  }
  for(let j=0;j<3;j++)query('[data-d="layer-'+j+'"]').classList.toggle('chosen',j===on)
 }
 function folio(index,save=false){
  const list=items(),count=Math.ceil(list.length/6)
  if(index<0||index>=count)return
  const batch=list.slice(index*6,index*6+6)
  if(save){
   const c=surface(1)
   page(c,get().paper,batch,index,count,2048)
   return download(c,'墨册·第'+(index+1)+'卷')
  }
  const nav=count>1?control('folio-'+(index-1),'','back','d-round','上一卷',index?'':'disabled')+control('folio-'+(index+1),'','arrow','d-round','下一卷',index<count-1?'':'disabled'):''
  show('artFolio','合卷图 · '+(index+1)+' / '+count,`<div class="d-ink-view">${canvas('folio')}<p>每卷最多 6 幅。存图会下载当前这一卷。</p></div><div class="d-options">${control('gallery','墨册','book')}${nav}${control(code('saveFolio',index),'存图','camera','d-gold')}</div>`)
  page(query('[data-art="folio"]').getContext('2d'),get().paper,batch,index,count,1024)
 }
 function action(k,v){
  const n=+v,w=items()[n]
  switch(k){
   case 'gallery':shelf();break
   case 'keepInk':nameForm(-1);break
   case 'editInk':nameForm(n);break
   case 'saveInk':save(v);break
   case 'artwork':detail(n);break
   case 'kite':{
    if(!ctx.hangArt||!picture(w))break
    const fly=!w.flying
    const list=items().map(({flying,...a},j)=>fly&&n===j?{...a,flying:true}:a)
    const problem=changeShelf(ctx,list)
    if(problem){detail(n,problem);break}
    if(fly){
     ctx.discover('kite','一纸长风','第一次将画作系成纸鸢，带它看山海。')
     ctx.sfx('good');ctx.exit()
     const low=matchMedia('(max-height:530px) and (orientation:landscape)').matches
     if(low)ctx.toast('纸鸢起飞',1800)
     else ctx.toast('《'+workName(w.name)+'》飞起来了。回墨册可以收起纸鸢。',4000)
    }else detail(n,'收好纸鸢了。想出门时，随时可以再放飞。')
    break
   }
   case 'retrace':retrace(n);break
   case 'continueInk':load(n);break
   case 'restoreInk':load(n,true);break
   case 'forgetInk':remove(n);break
   case 'dropInk':remove(n,true);break
   case 'fileInk':case 'gridInk':exportOne(picture(w),w?.name,k==='gridInk');break
   case 'compare':compare();break
   case 'layer':layer(n);break
   case 'folio':folio(n);break
   case 'saveFolio':folio(n,true);break
   case 'saveDraft':exportOne(get(),query('.d-nameWork input')?.value||titleFor(get(),items()));break
   case 'export':exportOne(get(),'沧澜书院');break
   default:return false
  }
  return true
 }
 return {action,cancel,draftHint}
}
