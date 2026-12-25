import * as T from 'three'
import {icon} from './mark.js'
import {disposeTree} from './craft.js'
import {createHero} from './traveler.js'
import {clamp} from './atlas.js'
import {defaults,zones,hairstyles,pieces,count,cut,blendTrim,reflection,sections} from './tress-data.js'
const {sin,cos,PI,max,min,exp}=Math
const colours=['#1a1724','#382431','#774338','#963a2d','#c68b55','#28545d','#788aa2','#b9bcda','#e6ddc8']
const clip=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.65"><circle cx="5.8" cy="6.4" r="3.7"/><circle cx="5.8" cy="17.6" r="3.7"/><path d="m9 8 12 12m-12-4 12-12"/></svg>`
const button=(key,text,cls='',attr='')=>`<button type="button" class="${cls}" data-tr="${key}" ${attr}>${text}</button>`
const slider=(key,label,l,r)=>`<label class="tr-range"><b>${label}</b><span>${l}</span><input type="range" aria-label="${label}" data-range="${key}" min="0" max="100"><span>${r}</span><output></output></label>`
const traces=[
 'M25 7C15 2 8 9 7 22Q6 34 4 39L10 36L11 42L17 32L25 44Q40 35 37 20Q38 4 25 7',
 'M24 12C29 2 23 0 17 3Q12 5 16 11C-2 13 15 29 8 43Q26 39 21 17Q43 28 34 16Q30 12 24 12',
 'M23 6Q11 1 9 10Q4 14 9 18C-1 28 14 35 5 41Q22 38 17 26L30 26Q22 42 42 42C31 36 47 26 36 18Q45 3 23 6',
 'M24 6C10 0 5 10 10 19C-2 27 17 35 6 40Q11 43 14 35Q20 46 26 39Q35 43 42 36C29 32 49 24 36 17Q37 2 24 6',
 'M22 7Q10 2 7 14L4 26L11 22L8 30Q15 25 16 34L24 27L33 34L34 24L42 28L38 13Q35 2 22 7'
]
function crest(i){
 return `<svg viewBox="0 0 46 48" width="42" height="42" aria-hidden="true"><path d="${traces[i]}" fill="currentColor"/><path fill="var(--pearl)" d="M15 19q4-1 8-7q5 6 8 7l-.6 6q-.5 6-7.4 9q-6-2-7.6-9Z"/><path d="M15 12Q18 8 25 9M12 17Q13 15 14 15M29 11L33 15" fill="none" stroke="var(--line)" stroke-width="1.5" stroke-linecap="round"/></svg>`
}
function layout(){
 return `<section class="tr-room" tabindex="-1" aria-label="梳云阁 · 发式与修剪">
 <div class="tr-sky">
  <div class="tr-halo"></div>
  <canvas aria-label="拖动转身，滚轮缩放。选用剪刀后，在松散的发束上点按或划动。"></canvas>
  <div class="tr-cap">${button('close',icon('back'),'tr-icon','aria-label="取消并返回"')}<h2>梳云阁</h2><i>理发</i></div>
  <div class="tr-top">${button('wind',icon('wind')+'试风')+button('zoom',icon('eye')+'近看')}</div>
  <div class="tr-pointer" hidden>${clip}</div><div class="tr-notice" role="status" hidden></div>
  <div class="tr-bottom">
   <div class="tr-tip"></div>
   <div class="tr-tools"><div>${['正面','侧面','背面'].map((v,i)=>button('angle/'+i,v)).join('')}</div>
   <div>${button('turn','转动')+button('cut',clip+'剪刀')}</div></div>
  </div>
 </div>
 <div class="tr-paper">
  <header><h3>云鬓入镜</h3>
   <div>${button('undo',icon('undo'),'tr-icon','aria-label="撤销"')+button('redo',icon('redo'),'tr-icon','aria-label="重做"')+button('restore','恢复原发')}</div></header>
  <div class="tr-scroll">
   <h4>发式 <small>发髻与额发可回照影台搭配</small></h4>
   <div class="tr-styles">${hairstyles.map((s,i)=>button('style/'+i,crest(i)+s)).join('')}</div>
   <div class="tr-lengths">
    ${slider('length','长度','短','长')+slider('stiff','硬度','柔','硬')+slider('density','发量','疏','密')}
   </div>
   <div class="tr-hues"><b>发色</b>${colours.map((sw,i)=>button('dye/'+i,'','','aria-label="选择发色 '+(i+1)+'" style="--tr:'+sw+'"')).join('')}<label>＋<input type="color" aria-label="自定发色" data-range="dye"></label></div>
   <h4>分区修剪 <small class="tr-done"></small></h4>
   <div class="tr-zones">${zones.map((s,i)=>button('zone/'+i,s)).join('')}</div>
   <div class="tr-acts">${button('snip',clip+'剪短一截')+button('repair','复原此区')+button('sym','左右对称')}</div>
   <p>用剪刀在发束上划过，留到落剪处。轻点「转动」可转身。冠饰不受剪刀影响，兽首会藏起人发。</p>
   ${button('classic','卸下自订发束，沿用原发饰','tr-classic')}
  </div>
  <footer>${button('closeBottom','取消')+button('apply',icon('check')+'收下新发式','tr-primary')}</footer>
 </div></section>`
}

export function openTress(host,face,api){
 host.innerHTML=layout()
 const root=host.querySelector('.tr-room'),$=key=>root.querySelector('.tr-'+key)
 const btn=id=>root.querySelector('[data-tr="'+id+'"]')
 const canvas=root.querySelector('canvas'),stage=$('sky')
 const gl=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.03,14)
 const subject=createHero('#a43330',{bareCape:true,costume:'han',modes:{visage:{face}}})
 const sky=new T.HemisphereLight(0xfff4df,0xeecab8,1.55)
 const key=new T.DirectionalLight(0xffedcf,2),fill=new T.DirectionalLight(0xaae1ff,.7),rim=new T.DirectionalLight(0xffdd9f,2.37)
 key.position.set(-3,2.4,-4);fill.position.set(3,.4,-2);rim.position.set(2.8,1.8,3)
 scene.add(subject.group,sky,key,fill,rim)
 let stopped=false,frame=0,last=0,t=0,w=0,h=0,rotation=.55,target=.55,pitch=.032,goalPitch=.032,zoom=1,goalZoom=1,meshes
 let zone=0,wind=false,scissors=false,sym=false,drag=null,erase=0
 const pristine={...face,animal:0},original={...pristine,tress:defaults(face.tress)}
 const history=[original]
 let draft=original,index=0
 const abort=new AbortController()
 const on=(el,name,handler,more={})=>el.addEventListener(name,handler,{...more,signal:abort.signal})
 const ray=new T.Raycaster(),ndc=new T.Vector2(),center=new T.Vector3()
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches
 const chosen=(button,b)=>button.setAttribute('aria-pressed',String(!!b))
 const press=(key,i)=>root.querySelectorAll('[data-tr^="'+key+'/"]').forEach(b=>chosen(b,b.dataset.tr===key+'/'+i))
 const inputs=[...root.querySelectorAll('input[data-range]')]
 function label(text){
  clearTimeout(erase);$('notice').hidden=false;$('notice').textContent=text
  erase=setTimeout(()=>$('notice').hidden=true,1700)
 }
 function state(){
  const a=draft.tress
  press('style',a.style);press('zone',zone);press('dye',colours.indexOf(draft.dye))
  chosen(btn('sym'),sym);chosen(btn('wind'),wind)
  chosen(btn('turn'),!scissors);chosen(btn('cut'),scissors)
  chosen(btn('zoom'),goalZoom<1)
  for(const input of inputs){
   const k=input.dataset.range
   if(k==='dye'){
    input.value=draft.dye
    input.parentElement.style.setProperty('--tr',draft.dye)
   }else{
    input.value=a[k];input.style.setProperty('--n',a[k]+'%')
    input.closest('label').querySelector('output').textContent=k==='density'?count(a)+' 束':a[k]
   }
  }
  const num=a.trim.filter(x=>x<100).length
  $('done').textContent=num?'已修剪 '+num+' / '+pieces+' 缕':'选区后点剪短，或直接用剪刀'
  btn('undo').disabled=index<=0;btn('redo').disabled=index>=history.length-1
  btn('repair').disabled=!sections(zone).some(i=>a.trim[i]<100)
  btn('snip').disabled=sections(zone).every(i=>a.trim[i]===0)
  $('tip').textContent=scissors?'沿松散发束落剪　·　点「转动」转身':wind?'调整硬度，观察发梢的风摆':'拖动转身　·　滚轮或双指缩放'
  root.classList.toggle('tr-cutting',scissors)
  if(meshes){
   meshes.userData.uniforms.isolate.value=scissors?zone:-1
   if(!scissors)meshes.userData.uniforms.brush.value=-1
  }
  if(!scissors)$('pointer').hidden=true
 }
 function show(f){
  draft=f
  subject.setFace(f);meshes=subject.group.getObjectByName('云鬓 · 分缕')
  state()
 }
 function commit(){
  if(JSON.stringify(draft)===JSON.stringify(history[index]))return
  history.splice(index+1);history.push(draft)
  if(history.length>60)history.shift()
  index=history.length-1
  state()
 }
 function edit(tress,extra={},preview=false){
  show({...draft,...extra,tress})
  if(!preview)commit()
 }
 function travel(d){
  commit();index=clamp(index+d,0,history.length-1)
  show(history[index])
 }
 function angle(r){
  const tau=2*PI
  target=r+tau*Math.round((target-r)/tau)
  goalPitch=.032
 }
 function choose(i){
  zone=i;scissors=true;wind=false;goalZoom=1
  angle([.4,-.4,2.66,PI,-2.66][i])
  press('angle',-1)
 }
 function action(raw){
  const [a,j]=raw.split('/'),i=Number(j)
  const q=draft.tress
  switch(a){
   case 'close':case 'closeBottom':api.cancel();return
   case 'apply':commit();api.apply(draft);return
   case 'classic':api.apply({...draft,tress:null});return
   case 'undo':travel(-1);break
   case 'redo':travel(1);break
   case 'restore':show(original);commit();label('已恢复进入梳云阁时的发式');break
   case 'style':
    edit({...q,style:i});scissors=false;goalZoom=1;angle(2.54);press('angle',-1);break
   case 'zoom':goalZoom=goalZoom<1?1:.69;break
   case 'angle':angle([0,PI/2,PI][i]);press('angle',i);break
   case 'cut':scissors=true;wind=false;break
   case 'turn':scissors=false;break
   case 'wind':wind=!wind;scissors=false;break
   case 'zone':choose(i);break
   case 'sym':sym=!sym;break
   case 'snip':{
    let out=blendTrim(q,zone)
    const mate=Math.floor(reflection(zone*6)/6)
    if(sym&&mate!==zone)out=blendTrim(out,mate)
    edit(out);scissors=true;wind=false;label(zones[zone]+'　·　已剪短')
    break
   }
   case 'repair':{
    let out=defaults(q)
    for(const id of sections(zone)){
     out.trim[id]=100;if(sym)out.trim[reflection(id)]=100
    }
    edit(out);break
   }
   case 'dye':edit(q,{dye:colours[i]});break
  }
  api.sfx?.('tap');state()
 }
 on(root,'click',e=>{
  const el=e.target.closest('button[data-tr]')
  if(el&&!el.disabled)action(el.dataset.tr)
 })
 for(const el of inputs){
  on(el,'input',()=>{
   const k=el.dataset.range,q=draft.tress
   if(k==='dye')edit(q,{dye:el.value},true)
   else edit({...q,[k]:+el.value},{},true)
  })
  on(el,'change',commit)
  on(el,'blur',commit)
 }
 on(window,'keydown',e=>{
  if(stopped)return
  if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();api.cancel()}
  if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();travel(e.shiftKey?1:-1)}
  if(['ArrowLeft','ArrowRight'].includes(e.code)&&e.target.tagName!=='INPUT'){
   e.preventDefault();target+=e.code==='ArrowLeft'?-.14:.14;press('angle',-1)
  }
 },{capture:true})
 function trace(x,y){
  if(!meshes?.visible)return null
  const rect=canvas.getBoundingClientRect()
  ndc.set((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2)
  ray.setFromCamera(ndc,cam)
  const hit=ray.intersectObject(meshes,false)[0]
  if(!hit)return null
  const id=meshes.geometry.attributes.section.getX(hit.face.a)
  // Do not cut a rear lock through the face.
  const blocker=ray.intersectObjects(blockers,false).find(o=>o.distance<hit.distance-.002)
  if(blocker)return null
  const z=subject.head.worldToLocal(hit.point.clone()).z
  if((id<12&&z<0&&cos(rotation)<-.76)||(id>=12&&z>.03&&cos(rotation)>.76))return null
  return {id,f:clamp(hit.uv.y)}
 }
 const blockers=[]
 subject.head.traverse(m=>{
  if(m.isMesh&&m.name==='妆镜 · 面骨')blockers.push(m)
 })
 function snip(hit){
  if(!hit)return
  const {id,f}=hit
  const ids=sym?[id,reflection(id)]:[id]
  zone=Math.floor(id/6)
  const result=cut(draft.tress,ids,f)
  if(result.trim[id]<draft.tress.trim[id]){
   edit(result,{},true)
   if(!drag?.changed)api.sfx?.('tap')
   if(drag)drag.changed=true
  }
 }
 function pointer(e,hit){
  if(!scissors||e.pointerType==='touch'||!hit){$('pointer').hidden=true;return}
  const b=canvas.getBoundingClientRect()
  $('pointer').hidden=false;$('pointer').style.transform='translate('+(e.clientX-b.left)+'px,'+(e.clientY-b.top)+'px)'
 }
 const points=new Map()
 let pinch=null
 const separation=()=>{const [a,b]=[...points.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
 on(canvas,'pointerdown',e=>{
  if(e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  points.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(points.size>1){
   if(points.size===2)pinch={d:separation(),scale:goalZoom}
   if(drag?.changed)commit()
   drag=null;return
  }
  const hit=scissors?trace(e.clientX,e.clientY):null
  drag={x:e.clientX,y:e.clientY,cut:scissors,id:e.pointerId,hit}
  if(hit&&e.pointerType!=='touch')snip(hit)
 })
 on(canvas,'pointermove',e=>{
  if(points.has(e.pointerId))points.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(pinch&&points.size===2){
   goalZoom=clamp(pinch.scale*pinch.d/max(1,separation()),.5,1.4);return
  }
  if(drag?.id===e.pointerId&&!drag.cut){
   target-=(e.clientX-drag.x)/min(w,h)*5.8
   goalPitch=clamp(goalPitch+(e.clientY-drag.y)/min(w,h)*1.34,-.66,.72)
   drag.x=e.clientX;drag.y=e.clientY;press('angle',-1);return
  }
  if(!scissors)return
  const hit=trace(e.clientX,e.clientY)
  pointer(e,hit)
  if(meshes)meshes.userData.uniforms.brush.value=hit?.id??-1
  if(drag?.cut){
   if(!drag.changed&&e.pointerType==='touch')snip(drag.hit)
   snip(hit)
  }
 })
 function release(e){
  points.delete(e.pointerId)
  if(points.size<2)pinch=null
  if(drag?.id===e.pointerId){
   if(drag.cut&&!drag.changed&&e.pointerType==='touch'&&e.type==='pointerup')snip(drag.hit)
   if(drag.changed)commit()
   drag=null
  }
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])on(canvas,name,release)
 on(canvas,'pointerleave',()=>{
  $('pointer').hidden=true
  if(meshes)meshes.userData.uniforms.brush.value=-1
 })
 on(canvas,'wheel',e=>{
  e.preventDefault();goalZoom=clamp(goalZoom*exp(e.deltaY*.0015),.5,1.4)
  chosen(btn('zoom'),goalZoom<1)
 },{passive:false})
 function render(now){
  if(stopped)return
  frame=requestAnimationFrame(render)
  const dt=min(.1,(now-last)*.001);last=now
  if(document.hidden)return
  if(stage.clientWidth!==w||stage.clientHeight!==h){
   w=max(1,stage.clientWidth);h=max(1,stage.clientHeight)
   const scale=min(2,devicePixelRatio||1,sqrtLimit(w*h))
   gl.setSize(Math.round(w*scale),Math.round(h*scale),false)
   cam.aspect=w/h;cam.updateProjectionMatrix()
  }
  t+=dt
  const a=still?1:1-exp(-13*dt)
  rotation+=(target-rotation)*a;pitch+=(goalPitch-pitch)*a;zoom+=(goalZoom-zoom)*a
  subject.step(scissors||still?0:t,0,0,dt,0,false,{reduced:still||scissors,expression:'calm'})
  subject.head.rotation.y*=.17;subject.head.rotation.x*=.12;subject.head.rotation.z*=.18
  if(meshes){
   const u=meshes.userData.uniforms
   u.gust.value=wind&&!still?.83:0
   if(scissors||still)u.crestTime.value=0
  }
  subject.group.rotation.y=rotation
  subject.group.updateMatrixWorld()
  subject.head.getWorldPosition(center)
  const rear=(1-cos(rotation))*.5,long=(draft.tress.style===4?.32:draft.tress.length*.01)
  const extra=clamp((540-h)/340)
  const distance=(1.65+(.68*rear+.25)*long)*zoom*max(1,.69/cam.aspect)*(1+.27*extra)
  const y=center.y-.047-(.064+.143*rear)*long*min(zoom,1)-.033*extra,z=.067*rear
  cam.position.set(0,y+sin(pitch)*distance,z-cos(pitch)*distance);cam.lookAt(0,y,z)
  gl.render(scene,cam)
 }
 function sqrtLimit(area){return Math.sqrt(2100000/area)}
 root.focus({preventScroll:true})
 show(original);render(performance.now())
 function cleanup(){
  if(stopped)return
  stopped=true;cancelAnimationFrame(frame);clearTimeout(erase);abort.abort()
  disposeTree(scene);gl.dispose();gl.forceContextLoss();root.remove()
 }
 return cleanup
}
