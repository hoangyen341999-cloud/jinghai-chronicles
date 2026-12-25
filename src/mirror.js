import {ownStudio} from './own-studio.js'
import {hasPlate} from './full-plates.js'
import {castById,newFace,castList,candidate} from './cast.js'
import {castThumb} from './cast-images.js'
import {portraitId,originalIds} from './portrait-atlas.js'
import {regionFaces,regionOf,wearPortrait} from './region-face.js'
import {bodyMenu} from './figure-menu.js'
import {defaultBody,presetBody,figureIndex} from './physique.js'
import {openClay,openTress} from './workbench.js'
import {icon,esc} from './mark.js'
import {faceGroups,facePresets} from './visage.js'
import {mirrorSheet,faceFields,presetOf,caption,same} from './mirror-sheet.js'
import {atelier,lights} from './mirror-stage.js'

import {animalHeads} from './zodiac.js'
const packs=['江湖','旧影','生肖','灵兽','八方男','八方女','四侠','男侠','女侠','师友']
function gallery(f){
 if(f.animal)return f.animal<=12?2:3
 if(candidate(f.likeness))return 7+castById(f.likeness).gender
 if(hasPlate(f.likeness))return 9
 const region=regionOf(f)
 if(region)return 4+region.gender
 const id=presetOf(f)
 return id<0?4+Number(f.body?.gender===1):id<6?1:0
}
const book=faceGroups.length+1
const physique=book+1
const tabs=['初相',...faceGroups.map(g=>g.label),'画册']
const heads=['选一幅初相','雕琢轮廓','眉眼传神','侧看鼻形','勾勒唇形','胭脂花钿','梳妆簪发','我的画册']
const poses=['平静','浅笑','惊喜','闭目']
const button=(id,label,ic='',cls='',title='',attr='')=>`<button type="button" data-mr="${id}" class="${cls}" ${title?'aria-label="'+esc(title)+'" title="'+esc(title)+'"':''} ${attr}>${ic?icon(ic):''}${label}</button>`
const toggle=(id,labels)=>labels.map((v,i)=>button(id+'/'+i,v)).join('')
const steps=['一','二','三','四','五','六','七','八']
function shell(){
 return `<div class="mr-stage">
  <canvas aria-label="人物预览，拖动转身，滚轮或双指缩放"></canvas>
  <div class="mr-cap">${button('exit','','back','mr-orb','返回')}<h2>照影台</h2><i>入画</i></div>
  <div class="mr-view">${button('compare','按住对比','eye','','按住查看原貌')}${button('photo','','camera','mr-orb','拍照保存 PNG')}</div>
  <div class="mr-light" aria-label="预览光线">${lights.map(([name,hue],i)=>button('light/'+i,'<i style="--sw:'+hue+'"></i><span>'+name+'</span>','','','灯光 · '+name)).join('')}</div>
  <button type="button" class="mr-orbit" data-mr="orbit" aria-pressed="false" aria-label="自动环看 360 度"><svg width="30" height="24" viewBox="0 0 34 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M15 19C-3 19-3 6 17 6s20 13 4 13m-1-4-5 4 5 4"/><path d="M17 2v10"/></svg><span>环看</span></button>
  <div class="mr-nav">
   <small>拖动转身　·　滚轮或双指缩放</small>
   <div class="mr-angles">${toggle('angle',['正面','斜侧','侧面'])}</div>
   <div class="mr-lenses">${toggle('lens',['近看','半身','全身'])}</div>
   ${button('pose','平静','bloom','mr-pose','切换表情')}
  </div>
  <div class="rf inscription" hidden><span></span><b></b></div>
  <span class="mr-flag" hidden>原貌</span><div class="mr-toast" role="status" hidden></div>
 </div>
 <div class="mr-paper">
  <div class="lyStudios">
   ${button('own','本人入画','camera')+button('clay','泥塑捏脸','pen')}${button('tress','理发修剪','cut')}${button('figure','身材性别','user')}
  </div>
  <div class="mr-tabs" aria-label="捏脸步骤">${toggle('tab',tabs)}</div>
  <div class="mr-head"><h3></h3>
  ${button('random','灵感','spark','','随机变化')+button('undo','','undo','','撤销')+button('redo','','redo','','重做')}</div>
  <div class="mr-content"></div>
  <div class="mr-footer">${button('reset','复原','reset')+button('next','下一步','arrow')+button('save','保存形象','check')}</div>
 </div>
 <div class="mr-confirm" hidden role="dialog" aria-modal="true" aria-labelledby="mr-modal-title"></div>`
}
function chooser(field,face){
 const {key,label,type,options}=field,v=face[key]
 if(type==='range')return `<div class="mr-range">
  <label for="mr-${key}">${label}</label>
  ${button('minus/'+key,'','minus','',label+'减一')}
  <input type="range" id="mr-${key}" data-face="${key}" value="${v}" min="0" max="100" step="1" style="--v:${v}%">
  ${button('plus/'+key,'','plus','',label+'加一')}
  <input type="number" aria-label="${label}数值" data-num="${key}" value="${v}" inputmode="numeric" min="0" max="100" step="1">
 </div>`
 const color=type==='color'
 return `<div class="mr-field"><strong>${label}</strong>
 <div class="${color?'mr-palette':'mr-choices'}">${options.map((v,i)=>button('pick/'+key+'/'+i,color?`<i style="--sw:${v}"></i>`:v,'','',label+' · '+v,`aria-pressed="${face[key]===(color?v:i)}"`)).join('')}
 ${color?`<label title="自选${label}">${icon('pen')}<input type="color" data-face="${key}" aria-label="自选${label}" value="${v}"></label>`:''}</div></div>`
}
function album(cells){
 return `<p class="mr-intro">将小像收入画册，点「保存形象」后便可随时换回。</p>
  <div class="mr-grid mr-cells">${cells.map((q,i)=>q?`<div class="mr-stored">
   ${button('load/'+i,`<img alt=""><span>${esc(q.name)}</span>`,'','mr-thumb','试用 · '+q.name)}
   <div>${button('store/'+i,'替换','pen')+button('erase/'+i,'','trash','','删除 · '+q.name)}</div>
  </div>`:button('store/'+i,'入册 · '+steps[i],'plus','mr-new')).join('')}</div>`
}
export function mirror(root,s,api){
 const el=document.createElement('section')
 el.className='mr-work';el.tabIndex=-1;el.setAttribute('aria-label','照影台 · 捏脸')
 el.innerHTML=shell()
 root.append(el)
 const $=q=>el.querySelector(q),all=q=>[...el.querySelectorAll(q)]
 const at=k=>$('[data-mr="'+k+'"]')
 const stage=$('.mr-stage'),canvas=$('canvas'),paper=$('.mr-paper'),content=$('.mr-content')
 const dialog=$('.mr-confirm'),toast=$('.mr-toast'),sheet=mirrorSheet(s.modes.visage)
 if(candidate(api.tryId)||hasPlate(api.tryId))sheet.set(newFace(api.tryId))
 else if(originalIds.includes(api.tryId))sheet.set(wearPortrait(api.tryId,sheet.face))
 let preview
 try{preview=atelier(stage,s,sheet.face)}catch(e){el.remove();throw e}
 const events=new AbortController()
 const on=(target,k,fn,opts={})=>target.addEventListener(k,fn,{...opts,signal:events.signal})
 const say=(v)=>{clearTimeout(message);toast.hidden=false;toast.textContent=v;message=setTimeout(()=>toast.hidden=true,2500)}
 const sfx=(name='tap')=>api.sfx?.(name)
 let tab=0,lens=1,angle=0,light=0,pose=0,compare=false,closed=false,message,prior,modal=''
 let pack=originalIds.includes(portraitId(sheet.face))?6:gallery(sheet.face),workshop=null,retire=null,spinning=false
 const applyPortrait=(id,f)=>(candidate(id)||hasPlate(id))?newFace(id):wearPortrait(id,f)
 const options=()=>pack===9?castList.filter(p=>!candidate(p.id)&&hasPlate(p.id)):pack>=7?castList.filter(p=>candidate(p.id)&&p.gender===pack-7):pack===6?originalIds.map(id=>regionFaces[id]):regionFaces.filter(f=>f.gender===pack-4)
 function orbit(on=false){
  spinning=on;at('orbit').setAttribute('aria-pressed',String(on))
  at('orbit').querySelector('span').textContent=on?'暂停':'环看'
  at('orbit').setAttribute('aria-label',on?'暂停环看':'自动环看 360 度')
  if(on)select('angle',angle=-1)
 }
 function closeWorkshop(){
  if(!workshop)return
  retire?.();retire=null
  workshop.remove();workshop=null;el.hidden=false
  el.focus({preventScroll:true})
 }
 function studio(which){
  sheet.commit();hands.clear();hold(false)
  const entered={...sheet.face,animal:0}
  const tool=which==='own'?ownStudio:which==='clay'?openClay:openTress
  workshop=document.createElement('section')
  workshop.className='lyStudio';workshop.dataset.studio=which
  root.append(workshop);el.hidden=true
  try{
   retire=tool(workshop,entered,{
    cancel:closeWorkshop,sfx:api.sfx,
    apply(value){
     if(which==='own'){
      sheet.set(value);closeWorkshop();changeTab(0);setAngle(0);setLens(value.personal?0:2)
      say('本机试妆 · 确认后点保存形象');return
     }
     sheet.set(which==='clay'?{...entered,clay:value}:{...entered,...value,animal:0})
     closeWorkshop()
     changeTab(which==='clay'?1:6)
     say(which==='clay'?'已收下这副面容 · 可继续调五官':'已换新发式 · 保存形象后带入山海')
    }
   })
  }catch(err){closeWorkshop();console.error(err);say('暂时无法打开工坊，试试降低画质。')}
 }
 const group=()=>faceGroups[tab-1]
 const select=(k,i)=>all('[data-mr^="'+k+'/"]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.mr===k+'/'+i)))
 function refresh(){
  preview.collection(portraitId(sheet.face)!==-1)
  preview.show(compare?sheet.original:sheet.face)
  at('undo').disabled=!sheet.undo;at('redo').disabled=!sheet.redo
  const region=!tab&&pack>=4&&!sheet.face.animal?castById(sheet.face.likeness)||regionOf(sheet.face):null
  const label=$('.rf.inscription')
  label.hidden=!region
  if(region){
   label.firstElementChild.textContent=region.region+' · '+region.motif
   label.lastElementChild.textContent=sheet.face.personal?'本人入画':region.name
  }
  if(!tab){
   select('region',region?.id)
   const story=$('.rf-memo')
   if(story)story.textContent=region&&portraitId(sheet.face)!==-1&&s.costume&&s.costume!=='sail'?'此处试穿游侠装。到「同行」可换回这套。':pack>=7?(region&&options().includes(region)?region.name+' · '+region.job+'　'+region.place:'轻点画像试穿定妆造型。'):region&&(pack===6||region.gender===pack-4)?region.story:'任选一幅小像，试试八方风物里的侠客。'
   select('preset',presetOf(sheet.face))
   select('animal',sheet.face.animal)
   select('pack',pack)
   const label=$('.mr-unmask span')
   if(label)label.textContent=animalHeads[sheet.face.animal-1]+' · 灵相'
  }
  if(tab===physique){
   const body=sheet.face.body||defaultBody()
   select('gender',body.gender);select('build',figureIndex(body))
   at('reset').disabled=JSON.stringify(sheet.face.body)===JSON.stringify(sheet.original.body)
  }
  at('save').dataset.changed=sheet.dirty?'yes':'no'
  const f=group()?.fields||faceFields
  if(tab!==physique)at('reset').disabled=group()?(!!sheet.face.animal||f.every(({key})=>sheet.face[key]===sheet.original[key])):same(sheet.face,sheet.original)
  if(group()){
   for(const field of f){
    if(field.type==='range')continue
    const v=sheet.face[field.key]
    select('pick/'+field.key,field.type==='color'?field.options.indexOf(v):v)
   }
  }
 }
 function paint(reset=false){
  const y=content.scrollTop
  $('h3').textContent=tab===physique?'身量与体态':!tab&&pack>=7?(pack===9?'师友入画':pack===7?'男侠十相':'女侠十相'):!tab&&pack===6?'四侠入画':!tab&&pack>=4?'八方初相':heads[tab]
  at('figure').setAttribute('aria-pressed',tab===physique?'true':'false')
  preview.figure(tab===physique)
  select('tab',tab)
  paper.dataset.tab=tab
  at('random').hidden=tab===physique||tab===book||!!sheet.face.animal||(!tab&&(pack===2||pack===3))
  at('reset').lastChild.nodeValue=group()||tab===physique?'复原本项':'复原'
  at('next').lastChild.nodeValue=tab===physique?'入画册':sheet.face.animal&&tab<book?'入画册':tab===book?'回初相':tab===book-1?'入画册':'下一步'
  if(!tab){
   const portraits=pack>=4?options().map(f=>({...f,id:'region/'+f.id})):
    pack<2?facePresets.map(({name,face},i)=>({name,face,id:'preset/'+i})).filter((_,i)=>pack?i<6:i>=6):
    animalHeads.map((name,i)=>({name,id:'animal/'+(i+1),face:{...sheet.face,animal:i+1}})).filter((_,i)=>pack===2?i<12:i>=12)
   const restore=sheet.face.animal?'<div class="mr-unmask"><span aria-live="polite"></span>'+button('animal/0','还原人脸')+'</div>':''
   const shelf=[7,8,9,6,4,5,0,1,2,3].map(i=>button('pack/'+i,packs[i])).join('')
   content.innerHTML='<div class="mr-packs rf-tabs">'+shelf+'</div>'+restore+
    (pack>=4?'<p class="rf-memo" aria-live="polite"></p>':'')+
    '<div class="mr-grid mr-pack-'+pack+'">'+portraits.map(({name,id,region})=>button(id,'<img alt=""><span>'+(region?'<small>'+region+'</small>':'')+name+'</span>'+icon('check'),'','mr-thumb')).join('')+'</div>'
   all('.mr-grid img').forEach((e,i)=>{
    if(pack>=7)e.src=castThumb(portraits[i].face.likeness)
    else preview.thumbnail(e,portraits[i].face)
   })
  }else if(tab===physique){
   content.innerHTML=bodyMenu(sheet.face,button)
  }else if(tab===book){
   content.innerHTML=album(sheet.slots)
   sheet.slots.forEach((q,i)=>{if(q)preview.thumbnail(at('load/'+i).querySelector('img'),q.face)})
  }else if(sheet.face.animal){
   content.innerHTML='<p class="mr-intro">已保留你的五官。收起灵相后可以继续微调。</p>'+
    button('animal/0','<img alt=""><span>还原人脸</span>','','mr-thumb mr-human')
   preview.thumbnail(at('animal/0').querySelector('img'),{...sheet.face,animal:0})
  }else content.innerHTML=group().fields.map(q=>chooser(q,sheet.face)).join('')
  content.scrollTop=reset?0:y;refresh()
 }
 function setLens(n){select('lens',lens=n);preview.lens(n)}
 function setAngle(n){orbit();select('angle',angle=n);preview.angle(n)}
 function changeTab(n){
  sheet.commit()
  tab=n
  if(n===0)pack=gallery(sheet.face)
  if(n===physique){setLens(2);setAngle(0);setPose(0)}
  else if(n>0&&n<book&&!sheet.face.animal){setLens(n===6?1:0);setAngle(n===3?1:0);setPose(0)}
  else {setAngle(0);setLens(1)}
  paint(true)
 }
 function setPose(n){
  pose=n;preview.pose(n);at('pose').lastChild.nodeValue=poses[n]
 }
 function hold(show){
  if(show===compare)return
  compare=show;at('compare').setAttribute('aria-pressed',String(show))
  $('.mr-flag').hidden=!show;preview.show(show?sheet.original:sheet.face)
 }
 function ask(key,title,details,action,label,slot){
  prior=document.activeElement;modal=key;hold(false)
  stage.inert=paper.inert=true
  dialog.innerHTML=`<div><h3 id="mr-modal-title">${title}</h3><p>${details}</p>${key==='store'?`<input type="text" aria-label="小像名称" maxlength="10" placeholder="为小像题名" value="${esc(slot||'')}">`:''}
  <div>${button('cancel','取消')+button(action,label,'','mr-yes')}</div></div>`
  dialog.hidden=false
  ;(dialog.querySelector('input')||at('cancel')).focus({preventScroll:true})
 }
 function dismiss(){
  dialog.hidden=true;modal='';stage.inert=paper.inert=false
  dialog.innerHTML=''
  ;(prior?.isConnected?prior:el).focus({preventScroll:true})
 }
 function requestExit(){
  if(sheet.dirty)ask('exit','离开照影台？','此次更改及画册里的新内容都还没有保存。','leave','放弃更改')
  else api.exit()
 }
 function edit(key,v,preview=false){
  sheet.set({...sheet.face,[key]:v},preview)
  const control=$('[data-face="'+key+'"]')
  if(control){
   control.value=sheet.face[key]
   if(control.type==='range'){
    control.style.setProperty('--v',sheet.face[key]+'%')
    const num=$('[data-num="'+key+'"]')
    if(num!==document.activeElement)num.value=sheet.face[key]
   }
  }
  refresh()
 }
 function act(id){
  const [k,arg,index]=id.split('/'),n=Number(arg)
  if(k==='compare')return
  if(!['plus','minus','save'].includes(k))sfx()
  switch(k){
   case 'cancel':dismiss();return
   case 'leave':api.exit();return
   case 'exit':requestExit();return
   case 'tab':changeTab(n);return
   case 'clay':case 'tress':case 'own':studio(k);return
   case 'figure':changeTab(tab===physique?0:physique);return
   case 'build':case 'gender':{
    const body=sheet.face.body||defaultBody()
    sheet.set({...sheet.face,body:k==='gender'?{...body,gender:n}:presetBody(n,body.gender)})
    paint();return
   }
   case 'next':changeTab(tab===physique||sheet.face.animal&&tab<book?book:(tab+1)%tabs.length);return
   case 'pack':pack=n;paint(true);return
   case 'animal':{
    const prev=sheet.face.animal
    sheet.set({...sheet.face,animal:n})
    if(!n){
     pack=gallery(sheet.face)
     if(group()){changeTab(tab);return}
    }
    if(prev&&n)refresh()
    else paint()
    return
   }
   case 'region':{
    const mask=sheet.face.animal
    sheet.set(applyPortrait(n,sheet.face))
    if(mask)paint()
    else refresh()
    return
   }
   case 'preset':{
    const mask=sheet.face.animal
    sheet.set({...facePresets[n].face,likeness:n===6?0:undefined,body:sheet.face.body})
    if(mask)paint()
    else refresh()
    return
   }
   case 'pick':{
    const f=faceFields.find(q=>q.key===arg)
    edit(arg,f.type==='color'?f.options[+index]:+index)
    return
   }
   case 'minus':case 'plus':edit(arg,sheet.face[arg]+(k==='plus'?1:-1));return
   case 'random':{
    if(!tab&&pack>=4){
     const current=castById(sheet.face.likeness)||regionOf(sheet.face)
     const pool=options().filter(f=>f!==current)
     const selected=pool[Math.floor(Math.random()*pool.length)]
     sheet.set(applyPortrait(selected.id,sheet.face));refresh()
     at('region/'+selected.id)?.scrollIntoView({block:'nearest'})
     return
    }
    sheet.inspire(group());paint();say(group()?'灵感 · '+group().label+'已变化':'灵感 · 新的面貌');return
   }
   case 'reset':if(tab===physique)sheet.set({...sheet.face,body:sheet.original.body});else sheet.reset(group());pack=gallery(sheet.face);paint();return
   case 'undo':case 'redo':sheet.travel(k==='undo'?-1:1);pack=gallery(sheet.face);paint();return
   case 'light':select('light',light=n);preview.light(n);return
   case 'lens':setLens(n);return
   case 'angle':setAngle(n);return
   case 'orbit':orbit(!spinning);return
   case 'pose':setPose((pose+1)%poses.length);return
   case 'photo':preview.photo();say('已取景 · 照片不含操作界面');return
   case 'save':
    if(!sheet.save(s,api)){say('写入失败。更改仍在，稍后可重试。');return}
    sfx('good');api.exit();return
   case 'load':sheet.set(sheet.slots[n].face);say('试用 · '+sheet.slots[n].name);refresh();return
   case 'store':{
    const old=sheet.slots[n]
    ask('store','题名 · '+steps[n],old?'将用眼前的容貌替换「'+esc(old.name)+'」。':'给这幅小像起个名字，以后方便再找。','write/'+n,old?'替换':'入册',old?.name||animalHeads[sheet.face.animal-1]||regionOf(sheet.face)?.name||facePresets[presetOf(sheet.face)]?.name||'')
    break
   }
   case 'erase':ask('erase','移出画册？','将移除「'+esc(sheet.slots[n].name)+'」，当前容貌会保留。','delete/'+n,'移除');break
   case 'write':case 'delete':
    sheet.store(n,k==='write'?caption(dialog.querySelector('input').value):null)
    dismiss();paint();say((k==='write'?'已收入画册':'已移出画册')+'，保存形象后生效');break
  }
 }
 on(el,'click',e=>{
  const b=e.target.closest('[data-mr]')
  if(!b||b.disabled||modal&&!dialog.contains(b))return
  act(b.dataset.mr)
 })
 on(el,'input',e=>{
  const b=e.target
  if(b.dataset.form){
   const body={...(sheet.face.body||defaultBody()),[b.dataset.form]:Number(b.value)}
   b.nextElementSibling.textContent=b.value;b.style.setProperty('--fill',b.value+'%')
   sheet.set({...sheet.face,body},true);refresh()
  }
  if(b.dataset.face)edit(b.dataset.face,b.type==='color'?b.value:Number(b.value),true)
  if(b.dataset.num&&b.value!=='')edit(b.dataset.num,Number(b.value),true)
 })
 on(el,'change',e=>{
  const b=e.target
  if(b.dataset.num)b.value=sheet.face[b.dataset.num]
  if(b.dataset.form||b.dataset.face||b.dataset.num){sheet.commit();refresh()}
 })
 on(el,'focusin',e=>{if(e.target.dataset.num)e.target.select()})
 on(at('compare'),'pointerdown',e=>{
  if(e.button!==0)return
  e.preventDefault();at('compare').setPointerCapture(e.pointerId);hold(true)
 })
 for(const k of ['pointerup','pointercancel','lostpointercapture','blur'])on(at('compare'),k,()=>hold(false))
 const hands=new Map(),span=()=>{const [a,b]=[...hands.values()];return Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))}
 on(canvas,'pointerdown',e=>{
  if(e.button!==0||hands.size>1)return
  orbit()
  canvas.setPointerCapture(e.pointerId);hands.set(e.pointerId,{x:e.clientX,y:e.clientY})
 })
 on(canvas,'pointermove',e=>{
  const q=hands.get(e.pointerId)
  if(!q)return
  const d=hands.size>1?span():0,dx=e.clientX-q.x,dy=e.clientY-q.y
  q.x=e.clientX;q.y=e.clientY
  if(d){preview.wheel(d/span());if(lens>=0)select('lens',lens=-1)}
  else{preview.turn(dx,dy);if(angle>=0)select('angle',angle=-1)}
 })
 for(const k of ['pointerup','pointercancel','lostpointercapture'])on(canvas,k,e=>hands.delete(e.pointerId))
 on(canvas,'wheel',e=>{e.preventDefault();preview.wheel(Math.exp(e.deltaY*.001));if(lens>=0)select('lens',lens=-1)},{passive:false})
 on(window,'blur',()=>{hands.clear();hold(false)})
 on(window,'keyup',e=>{if(['Space','Enter'].includes(e.code))hold(false)})
 on(window,'keydown',e=>{
  if(workshop||e.isComposing)return
  const k=e.code
  if(k==='Escape'){e.preventDefault();if(!e.repeat)modal?dismiss():requestExit();return}
  if(modal){
   if(modal==='store'&&k==='Enter'&&e.target.matches('input')){e.preventDefault();$('.mr-yes').click()}
   if(k==='Tab'){
    const controls=all('.mr-confirm :is(button,input)'),i=controls.indexOf(document.activeElement)
    e.preventDefault();controls[(i+(e.shiftKey?-1:1)+controls.length)%controls.length].focus()
   }
   return
  }
  if(e.target.matches?.('input')){
   if(k==='Enter'&&e.target.type==='number')e.target.blur()
   return
  }
  if((e.ctrlKey||e.metaKey)&&['KeyZ','KeyY'].includes(k)){
   e.preventDefault();act(e.shiftKey||k==='KeyY'?'redo':'undo');return
  }
  if(e.metaKey||e.ctrlKey||e.altKey)return
  if((k==='Space'||k==='Enter')&&e.target===at('compare')){e.preventDefault();hold(true)}
  if(k==='KeyP'&&!e.repeat)act('photo')
  if(k==='ArrowLeft'||k==='ArrowRight'){e.preventDefault();orbit();preview.turn(k==='ArrowLeft'?-14:14,0);select('angle',angle=-1)}
 })
 select('light',light);setAngle(0);setLens(pack>=4?0:1);paint();el.focus({preventScroll:true})
 const tick=dt=>{
  if(closed||workshop)return
  if(spinning&&!modal)preview.spin(Math.min(dt,.12))
  preview.draw(Math.min(dt,.075))
 }
 tick.status=()=>({kind:'mirror',studio:workshop?.dataset.studio||'',tab,pack,lens,angle,light,pose,modal,face:{...sheet.face},compare,undo:sheet.undo,redo:sheet.redo,dirty:sheet.dirty,slots:sheet.slots.map(x=>x?.name),...preview.status()})
 tick.stop=()=>{
  if(closed)return
  closed=true;closeWorkshop();clearTimeout(message);events.abort();preview.stop();el.remove()
 }
 return tick
}
