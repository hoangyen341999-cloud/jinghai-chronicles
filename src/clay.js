import {icon} from './mark.js'
import {cleanClay,decodeBrush,encodeBrush} from './clay-data.js'
import {pottery} from './clay-stage.js'

const paths={
 turn:'M3 14c1 5 17 5 18 0M7 10c-5 1-5 4-1 6m12-6c4 1 4 3 2 5M9 14c-4-12 10-12 6 0m1 7 4-5-6-1',
 pan:'M12 2v20M9 5l3-3 3 3M9 19l3 3 3-3M2 12h20M5 9l-3 3 3 3M19 9l3 3-3 3',
 raise:'M2 19Q6 19 8 14C10 9 14 9 16 14Q18 19 22 19M12 8V2M9 5l3-3 3 3',
 carve:'M2 12q5 0 6 5c2 5 6 5 8 0q1-5 6-5M12 10V3M9 7l3 3 3-3',
 move:'M3 20c8 0 4-8 9-10C21 6 14 18 21 20M4 4h12M12 1l4 3-4 3',
 smooth:'M4 16l-2-5 5 1 3-6 4 3 5-4 2 1M4 18c5-8 9 1 15-8M6 21c5-6 10 1 16-7',
 mirror:'M12 2v3m0 3v3m0 3v3m0 3v2M9 5v14l-7-4V9zm6 0v14l7-4V9z',
 egg:'M12 2C7 2 4 11 4 14a8 8 0 0 0 16 0c0-3-3-12-8-12Z',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16'
}
const ico=id=>paths[id]?`<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`:icon(id)
const btn=(k,name,key='',desc='')=>`<button type="button" data-clay="${k}" title="${desc||name}" aria-label="${desc||name}">${key?ico(key):''}${name}</button>`
const ruler=(k,name,d=0)=>`<label class="cySlider"><b>${name}</b><input type="range" min="${d}" max="100" step="1" data-clay-range="${k}" aria-label="${name}"><output></output></label>`
const tools={
 raise:['堆泥','在面上轻点或拖动，让鼻尖和颧骨隆起。'],
 carve:['压凹','沿着眉骨下方轻扫，压出眼窝。'],
 move:['推拉','按住脸颊往外拉，或捏住下巴往下拖。'],
 smooth:['抚平','扫过笔迹，柔化起伏。按住 Shift 可临时抚平。'],
 turn:['转动','拖动雕像环视。使用其他工具时也可以拖背景转动。'],
 pan:['平移','放大后移动画面，细看眼角与唇峰。']
}
const glints=Array.from({length:96},(_,j)=>`<path transform="rotate(${j*3.75})" d="M0 208v${j%8?3:10}"/>`).join('')
const workbench=`<div class="cyWork" role="dialog" aria-modal="true" aria-label="手塑面容" tabindex="-1">
 <div class="cyStage">
  <svg class="cyMarks" viewBox="-230 -230 460 460" fill="none" stroke="currentColor" stroke-width=".68" aria-hidden="true">
   <circle r="199"/><circle r="203"/><circle r="226" stroke-dasharray="1 6"/>${glints}
   <path d="M0-225v37M0 225v-37M-225 0h37M225 0h-37"/>
  </svg>
  <div class="cyFoot"></div>
  <canvas class="cyCanvas" aria-label="拖动面部塑形，拖动空白转动，滚轮或双指缩放"></canvas>
  <div class="cyCursor" hidden></div><div class="cyTwin" hidden></div>
  <div class="cyCap">${btn('cancel','','back','返回照影台')}<b>塑颜斋</b><em>手塑</em></div>
  <div class="cyView">${btn('front','正面')}${btn('three','斜侧')}${btn('side','侧面')}</div>
  <div class="cyTones">${['陶土','月白','青瓷','上色'].map((name,k)=>btn('color'+k,'<i></i><span>'+name+'</span>','',name+'预览')).join('')}</div>
  <div class="cyBottom">
   <p><span>拖空白旋转　·　</span>滚轮或双指缩放</p>
   <div>${btn('minus','','minus','缩小')}${btn('zoom','100%','','恢复视角')}${btn('plus','','plus','放大')}</div>
  </div>
  <div class="cyAlert" role="status" hidden></div>
 </div>
 <div class="cyDesk">
  <div class="cyTitle"><h3>雕塑面容</h3><div>${btn('undo','','undo','撤销')}${btn('redo','','redo','重做')}${btn('reset','复原')}</div></div>
  <div class="cyScroll">
   <div class="cyBases">${btn('egg','从蛋坯开始','egg')}${btn('face','从现有脸开始','user')}</div>
   ${ruler('base','五官起伏')}
   <div class="cyHeading">塑形工具</div>
   <div class="cyTools">${Object.entries(tools).map(([id,[n,d]])=>btn(id,n,id,n+' · '+d)).join('')}</div>
   <p class="cyHelp" aria-live="polite"></p>
   ${ruler('size','笔刷大小',1)}${ruler('power','力度',1)}
   <div class="cyMirror">${btn('pair','左右对称','mirror')}<small class="cyCount"></small></div>
   <p class="cyDetail">陶土、月白和青瓷是工作台材质。选「上色」可预览人物肤色和五官。</p>
  </div>
  <div class="cyDone">${btn('preview','上色预览','eye')}${btn('apply','应用脸型','check')}</div>
 </div>
 <div class="cyShade" hidden><div><h3>离开塑颜斋？</h3><p>本次尚未应用的笔迹将不会保留。</p><div>${btn('stay','继续雕塑')}${btn('quit','放弃修改')}</div></div></div>
</div>`
export function openClay(host,face,api){
 host.innerHTML=workbench
 const q=s=>host.querySelector(s),work=q('.cyWork'),pick=k=>q('[data-clay="'+k+'"]')
 const original=cleanClay(face.clay),offset=decodeBrush(original?.d)
 const state={base:original?.base??100,color:0,paired:true,tool:'raise',size:49,power:44,zoom:1}
 const opts={...state,get rad(){return .009+.00065*this.size}}
 const abort=new AbortController(),{signal}=abort
 const bind=(el,k,fn,capture=false)=>el.addEventListener(k,fn,{signal,capture})
 const initial={base:state.base,d:original?.d||'',count:0}
 let history=[initial],at=0,count=0,noteTimer,previous=0
 const active=(k,flag)=>pick(k).setAttribute('aria-pressed',String(!!flag))
 const ruler=k=>{
  const el=q('[data-clay-range="'+k+'"]')
  const n=state[k]
  el.value=n
  el.style.setProperty('--cySize',n+'%');el.nextElementSibling.value=n+(k==='size'?'':'%')
 }
 function sync(){
  opts.size=state.size;opts.power=state.power*.01
  opts.paired=state.paired;opts.color=state.color;opts.base=state.base;opts.tool=state.tool
  for(let i=0;i<4;i++)active('color'+i,state.color===i)
  for(const k in tools)active(k,state.tool===k)
  for(const k of ['size','power','base'])ruler(k)
  active('egg',!state.base);active('face',state.base===100)
  active('pair',state.paired);active('preview',state.color===3)
  q('.cyHelp').textContent=tools[state.tool][1]
  pick('undo').disabled=!at;pick('redo').disabled=at>=history.length-1
  pick('zoom').textContent=Math.round(opts.zoom*100)+'%'
  q('.cyCount').textContent=count+' 笔'
 }
 function toast(t){
  const box=q('.cyAlert');box.textContent=t;box.hidden=false
  clearTimeout(noteTimer);noteTimer=setTimeout(()=>box.hidden=true,2100)
 }
 function record(){
  const d=encodeBrush(offset),base=state.base
  if(d!==history[at].d||base!==history[at].base){
   history.splice(at+1)
   history.push({d,base,count});at++
   if(history.length>50){history.shift();at--}
  }
  sync()
 }
 const preview=pottery(q('canvas'),face,offset,opts,k=>{
  if(k==='stroke'){count++;record()}
  else if(k==='zoom')pick('zoom').textContent=Math.round(opts.zoom*100)+'%'
 },signal)
 const back=()=>{
  if(!q('.cyShade').hidden){q('.cyShade').hidden=true;work.focus();return}
  if(history[at].d===initial.d&&history[at].base===initial.base)return api.cancel()
  q('.cyShade').hidden=false;pick('stay').focus()
 }
 function change(k){
  if(!q('.cyShade').hidden&&k!=='stay'&&k!=='quit'&&k!=='cancel')return
  preview.hide();q('.cyAlert').hidden=true
  if(k==='cancel')return back()
  if(k==='stay'){q('.cyShade').hidden=true;work.focus();return}
  if(k==='quit')return api.cancel()
  if(k==='apply'){
   const saved=cleanClay({v:1,base:state.base,d:encodeBrush(offset)})
   api.sfx?.('good');return api.apply(saved)
  }
  if(k==='pair')state.paired=!state.paired
  else if(k in tools)state.tool=k
  else if(k==='plus'||k==='minus')preview.zoom(k==='plus'?1.22:1/1.22)
  else if(k==='zoom'){preview.zoom(1/opts.zoom);preview.orient(0)}
  else if(k==='front'||k==='three'||k==='side')preview.orient(k==='front'?0:k==='three'?.71:Math.PI*.5)
  else if(k==='preview')state.color=state.color===3?previous:3
  else if(k.startsWith('color'))state.color=Number(k.at(-1))
  else if(k==='undo'||k==='redo'){
   at=Math.max(0,Math.min(history.length-1,at+(k==='undo'?-1:1)))
   const row=history[at];state.base=row.base;count=row.count
   preview.load(row)
  }else if(k==='egg'||k==='face'||k==='reset'){
   const source=k==='egg'?{base:0,d:'',count:0}:k==='face'?{base:100,d:'',count:0}:initial
   state.base=source.base;count=0
   preview.load(source)
   if(k==='egg'){state.color=0;toast('五官起伏推向右侧，眉骨与鼻梁会慢慢显现。')}
   record()
  }
  if(state.color!==3)previous=state.color
  sync();preview.draw();api.sfx?.('tap')
 }
 bind(host,'click',e=>{
  const hit=e.target.closest('button[data-clay]')
  if(hit&&!hit.disabled)change(hit.dataset.clay)
 })
 bind(q('canvas'),'pointerdown',()=>q('.cyAlert').hidden=true)
 bind(host,'input',e=>{
  const k=e.target.dataset.clayRange
  if(!k)return
  q('.cyAlert').hidden=true;state[k]=Number(e.target.value);sync()
  if(k==='base')preview.shape()
  if(k==='size')preview.resizePen()
 })
 bind(host,'change',e=>{if(e.target.dataset.clayRange==='base')record()})
 bind(window,'keydown',e=>{
  if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();back();return}
  if(e.ctrlKey||e.metaKey){
   if(e.code==='KeyZ'||e.code==='KeyY'){
    e.preventDefault();e.stopImmediatePropagation()
    change(e.code==='KeyY'||e.shiftKey?'redo':'undo')
   }
   return
  }
  if(e.code==='Tab'){
   const root=q('.cyShade').hidden?work:q('.cyShade')
   const list=[...root.querySelectorAll('button:enabled,input')].filter(el=>el.offsetWidth)
   const i=list.indexOf(document.activeElement)
   e.preventDefault()
   list[(i+(e.shiftKey?-1:1)+list.length)%list.length]?.focus()
  }
 },true)
 sync();work.focus({preventScroll:true})
 return ()=>{clearTimeout(noteTimer);abort.abort();preview.stop();host.replaceChildren()}
}
