import {paper} from './chart.js'
import {btn,icon} from './mark.js'
import {available,dye,mastery} from './memory.js'
import {cleanCape,marks,hems,cuts,drawInk,maxDots,maxLines} from './brocade.js'
import {dressForm,thumbnails} from './brocade-preview.js'

const tabs={base:'染色',mark:'徽记',hem:'花边',cut:'剪裁'}
const silks={鎏金:'#ffda82',霜银:'#f6f8ff',碧水:'#73fada',晴蓝:'#87c8ff',藤紫:'#d0abed',桃花:'#ffacc7',朱缨:'#ff7953',墨玉:'#13293e'}
function threadRack(tab){
 return `<div class="bro-note"><b>常用绣线</b><small>${tab==='mark'?'选图样，或手绘徽记。':'选纹样，或手绘连续花边。'}</small></div>
 <div class="bro-silks">${Object.entries(silks).map(([title,color])=>`<button data-silk="${color}"><i style="--tone:${color}"></i>${title}</button>`).join('')}</div>`
}
const titles={base:'披风底色',mark:'徽记绣线',hem:'花边绣线'}
const palettes=[
 ['烟波','#226c73','#ffefa6','#8dece4'],['落霞','#b13e50','#f6dd87','#ffc8c2'],
 ['霜林','#d9e4e7','#24528c','#4e8399'],['星夜','#342756','#a3eeee','#f5c37c']
]
const limit=n=>Math.max(0,Math.min(1,n))
function hsv(code){
 const [r,g,b]=[1,3,5].map(i=>parseInt(code.slice(i,i+2),16)/255)
 const v=Math.max(r,g,b),delta=v-Math.min(r,g,b)
 const h=!delta?0:((v===r?(g-b)/delta:(v===g?2+(b-r)/delta:4+(r-g)/delta))+6)%6
 return [h/6,v?delta/v:0,v]
}
function hex([h,s,v]){
 const channel=n=>{
  const k=(n+6*h)%6
  return Math.round(255*v*(1-s*limit(Math.min(k,4-k)))).toString(16).padStart(2,'0')
 }
 return '#'+channel(5)+channel(3)+channel(1)
}
// Pointer capture keeps a drag on its original tool, including at the edge.
function drag(node,start,move,end=()=>{}){
 let active
 const sample=e=>{
  const r=node.getBoundingClientRect()
  return [limit((e.clientX-r.left)/r.width),limit((e.clientY-r.top)/r.height)]
 }
 node.onpointerdown=e=>{
  if(active!==undefined||e.button!==0||start(...sample(e))===false)return
  active=e.pointerId;node.setPointerCapture(active);move(...sample(e))
 }
 node.onpointermove=e=>{if(e.pointerId===active)move(...sample(e))}
 node.onlostpointercapture=node.onpointerup=node.onpointercancel=e=>{
  if(e.pointerId!==active)return
  if(e.type==='pointerup')move(...sample(e))
  active=undefined;end()
 }
}
function palette(tab){
 return `<div class="bro-hue">
 <label><b>${titles[tab]}</b><span><input type="color" aria-label="自由调色"><output></output></span></label>
 <div class="bro-spectrum" aria-hidden="true"><i></i></div>
 <label>明度<input class="bro-value" type="range" min="0" max="100" aria-label="明度"><output></output></label>
 </div>`
}
function selectColor(root,initial,set){
 const field=root.querySelector('.bro-spectrum'),level=root.querySelector('.bro-value'),pick=root.querySelector('input[type=color]')
 let values=hsv(initial)
 function sync(color){
  const [h,s,v]=values
  pick.value=color;pick.nextElementSibling.textContent=color.toUpperCase()
  level.value=Math.round(v*100);level.nextElementSibling.textContent=level.value+'%'
  level.style.setProperty('--tone',hex([h,s,1]))
  field.style.setProperty('--dim',1-v)
  field.firstElementChild.style.cssText=`left:${h*100}%;top:${s*100}%;background:${color}`
 }
 function changed(color){sync(color);set(color)}
 pick.oninput=()=>{values=hsv(pick.value);changed(pick.value)}
 level.oninput=()=>{values[2]=level.value/100;changed(hex(values))}
 drag(field,()=>{if(values[2]<.04)values[2]=.88},(h,s)=>{values[0]=h;values[1]=s;changed(hex(values))})
 sync(initial)
 return color=>{values=hsv(color);sync(color)}
}
function drawing(tab,brush){
 const title=tab==='mark'?'手绘徽记':'手绘花边'
 return `<div class="bro-draw"><canvas width="512" height="512" aria-label="${title}"></canvas>
 <div><b>${title}</b><small>${tab==='mark'?'在方格上画出你的印记':'画一格，沿衣摆连缀八次'}</small>
 <label>笔宽<input type="range" min="2" max="32" value="${brush}" aria-label="笔宽" class="bro-size"></label>
 <div><button data-ink="undo">撤销</button><button data-ink="redo">重做</button><button data-ink="clear">清空</button></div>
 <small class="bro-hint" role="status"></small></div></div>`
}
function pad(root,lines,redo,colors,preview,brush){
 const canvas=root.querySelector('.bro-draw canvas'),c=canvas.getContext('2d')
 const size=root.querySelector('.bro-size'),hint=root.querySelector('.bro-hint')
 c.scale(2,2)
 let stroke,remaining
 size.oninput=()=>brush(+size.value)
 function update(){
  remaining=maxDots-lines.reduce((n,line)=>n+line.xy.length/2,0)
  root.querySelector('[data-ink=undo]').disabled=!lines.length
  root.querySelector('[data-ink=clear]').disabled=!lines.length
  root.querySelector('[data-ink=redo]').disabled=!redo.length
  hint.textContent=!remaining||lines.length===maxLines?'绣面已满，可撤销后续画':''
 }
 function repaint(){
  const [base,ink]=colors()
  c.fillStyle=base;c.fillRect(0,0,256,256)
  c.strokeStyle='#899b9d80';c.lineWidth=1.2
  c.beginPath()
  for(let i=1;i<4;i++){c.moveTo(0,i*64);c.lineTo(256,i*64);c.moveTo(i*64,0);c.lineTo(i*64,256)}
  c.stroke();drawInk(c,lines,ink)
 }
 function changed(){repaint();preview()}
 drag(canvas,()=>{
  if(!remaining||lines.length>=maxLines)return false
  redo.length=0
  stroke={size:+size.value,xy:[]};lines.push(stroke)
 },(u,v)=>{
  if(remaining<=0)return
  const x=Math.round(u*256),y=Math.round(v*256),{xy}=stroke,n=xy.length
  if(n&&Math.hypot(x-xy[n-2],y-xy[n-1])<2)return
  xy.push(x,y);remaining--;changed()
 },()=>{stroke=null;update()})
 root.querySelector('.bro-draw').onclick=e=>{
  const op=e.target.closest('button')?.dataset.ink
  if(!op||stroke)return
  if(op==='clear')redo.push(...lines.splice(0).reverse())
  if(op==='undo'&&lines.length)redo.push(lines.pop())
  if(op==='redo'&&redo.length)lines.push(redo.pop())
  update();changed()
 }
 update();repaint()
 return repaint
}
function tailor(root,d,preview){
 const plot=root.querySelector('.bro-tailor')
 const pins=[...plot.querySelectorAll('button')],shape=plot.querySelector('path')
 const pos=i=>(d.lengths[i]-54)/58
 const assign=(i,v)=>{
  d.lengths[i]=Math.round(54+58*limit(v))
  pins[i].style.top=pos(i)*100+'%'
  pins[i].setAttribute('aria-valuenow',d.lengths[i])
  shape.setAttribute('d','M0 -10 H800 '+pins.map((_,j)=>`L${800-100*j} ${100*pos(8-j)}`).join(' ')+'Z')
 }
 pins.forEach((el,i)=>{
  el.style.left=i*12.5+'%'
  assign(i,pos(i))
  el.onkeydown=e=>{
   if(!['ArrowDown','ArrowUp'].includes(e.key))return
   e.preventDefault();e.stopPropagation()
   assign(i,pos(i)+(e.key==='ArrowUp'?-1:1)*.05);preview()
  }
 })
 let pin
 drag(plot,x=>{pin=Math.round(8*x)},(x,y)=>{assign(pin,y);preview()})
}
function presets(type,d){
 const list=type==='mark'?marks:type==='hem'?hems:cuts
 return `<div class="bro-options ${type}" style="--opt:${Object.keys(list).length}">${Object.entries(list).map(([k,name])=>
  `<button data-option="${k}" aria-pressed="${d[type]===k}">${k==='free'?icon(type==='cut'?'move':'pen'):k==='none'?icon('minus'):'<canvas width="128" height="128"></canvas>'}${name}</button>`
 ).join('')}</div>`
}
function cutting(d){
 return `<div class="bro-cut">${presets('cut',d)}${d.cut==='free'?
 `<div class="bro-anchors"><small>上下拖动九颗金珠，为披风裁出独有的轮廓。</small>
 <div class="bro-tailor"><svg viewBox="0 0 800 100" preserveAspectRatio="none" aria-hidden="true"><path/></svg>
 ${d.lengths.map((_,i)=>`<button role="slider" aria-label="衣摆第 ${i+1} 点" aria-valuemin="54" aria-valuemax="112" aria-orientation="vertical"></button>`).join('')}</div></div>`:
 `<div class="bro-poem"><b>${cuts[d.cut]}</b><small>${({split:'双尾凌风，掠过浮云。',round:'取一弯海上的圆月，收进衣摆。',short:'轻装短打，跃马穿林。',fang:'一线垂锋，如剑出鞘。',cloud:'把云朵的弧度，系在肩上。'})[d.cut]}</small><button data-option="free">${icon('move')}亲手裁剪</button></div>`}</div>`
}
export function coloring(sheet,s,apply){
 const all=available(s),wide=mastery(s).rank>=8
 let a=all.at(-1),b=all[0],f=.4,mixed=false,base=s.color,d=cleanCape(s.cape)
 let tab='base',brush=10,redo={mark:[],hem:[]}
 function shade(key){
  return `<div class="bro-paints"><span>${key==='a'?'底色':'叠色'}</span><div>${all.map((p,i)=>`<button class="dab" data-${key}="${i}" style="--ink:${p.color}" title="${p.name}" aria-label="${key==='a'?'底色':'叠色'} ${p.name}"></button>`).join('')}</div></div>`
 }
 function mixing(){
  return `<div class="bro-mix"><div><b>山海取色</b><small>草木、离岛与守将　${all.length-3} / 15</small></div>
  ${shade('a')}${shade('b')}
  <label>叠色比例<input id="proportion" type="range" min="0" max="100" value="${Math.round(f*100)}" aria-label="叠色比例"><output></output></label></div>
  ${wide?`<div class="bro-sets">${palettes.map(([title,...colors],i)=>`<button data-set="${i}">${colors.map(h=>`<i style="background:${h}"></i>`).join('')}${title}</button>`).join('')}</div>`:''}`
 }
 sheet.innerHTML=paper('dye',`<div class="tintBox bro-studio">
 <div class="bro-stage">
  <div class="bro-ornament" aria-hidden="true"></div>
  <canvas width="800" height="924" role="img" aria-label="披风试穿预览"></canvas>
  <strong></strong><small></small>
 </div>
 <div class="bro-right">
  <div class="bro-tabs">${Object.entries(tabs).map(([id,title])=>`<button data-tab="${id}">${title}<i></i></button>`).join('')}</div>
  <div class="bro-tools"></div>
  <div class="dock bro-foot">
   <button data-reset>还原</button>
   ${btn('showcase','去灯会','spark')}${btn('apply','染上披风','bloom','solid')}
  </div>
 </div>
 </div>`,'千色坞')
 const root=sheet.querySelector('.tintBox'),panel=root.querySelector('.bro-tools')
 const render=dressForm(root.querySelector('.bro-stage canvas'))
 let pending=false
 function preview(){
  if(pending)return
  pending=true
  requestAnimationFrame(()=>{
   pending=false
   if(!root.isConnected)return
   render(base,d)
   root.querySelector('.bro-stage strong').textContent=`${cuts[d.cut]} · ${marks[d.mark]}${d.mark==='free'?'徽记':''}`
   root.querySelector('.bro-stage small').textContent=mixed?`${a.name} × ${b.name}　${base.toUpperCase()}`:'底色与灯会花火同色'
   for(const [key,ink] of Object.entries({base,mark:d.thread,hem:d.trim})){
    root.querySelector(`[data-tab=${key}] i`).style.background=ink
   }
  })
 }
 function setup(focus){
  const key=tab==='mark'?'thread':'trim'
  const free=tab!=='cut'&&d[tab]==='free'
  root.querySelectorAll('[data-tab]').forEach(el=>el.setAttribute('aria-pressed',String(tab===el.dataset.tab)))
  panel.innerHTML=tab==='cut'?cutting(d):palette(tab)+(tab==='base'?mixing():presets(tab,d)+(free?drawing(tab,brush):threadRack(tab)))
  if(tab!=='base')thumbnails(panel,tab,d)
  panel.scrollTop=0
  if(focus)panel.querySelector('[data-option][aria-pressed=true]')?.focus({preventScroll:true})
  if(tab==='cut'){
   if(d.cut==='free')tailor(panel,d,preview)
  }else{
   const repaint=free?pad(panel,tab==='mark'?d.badge:d.edge,redo[tab],()=>[base,d[key]],preview,n=>{brush=n}):null
   const sync=selectColor(panel,tab==='base'?base:d[key],color=>{
    if(tab==='base'){mixed=false;base=color;swatches()}
    else{d[key]=color;repaint?.();lightSilk()}
    preview()
   })
   function lightSilk(){
    panel.querySelectorAll('[data-silk]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.silk===d[key])))
   }
   if(tab!=='base'&&!free){
    lightSilk()
    panel.querySelector('.bro-silks').onclick=e=>{
     const silk=e.target.closest('button')?.dataset.silk
     if(silk){d[key]=silk;sync(silk);lightSilk();preview()}
    }
   }
   function swatches(){
    panel.querySelectorAll('.dab').forEach(el=>{
     const active=mixed&&(el.dataset.a!==undefined?a===all[el.dataset.a]:b===all[el.dataset.b])
     el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active))
    })
    panel.querySelector('#proportion').nextElementSibling.textContent=Math.round(f*100)+'%'
   }
   if(tab==='base'){
    function mix(){
     mixed=true;base=dye(a.color,b.color,f)
     sync(base);swatches();preview()
    }
    panel.querySelector('.bro-mix').onclick=e=>{
     const q=e.target.closest('.dab')?.dataset
     if(!q)return
     if(q.a!==undefined)a=all[q.a];else b=all[q.b]
     mix()
    }
    panel.querySelector('#proportion').oninput=e=>{f=+e.target.value/100;mix()}
    swatches()
   }
  }
  preview()
 }
 root.onclick=e=>{
  const button=e.target.closest('button')
  if(!button)return
  const q=button.dataset
  if(q.a==='apply'||q.a==='showcase'){
   s.cape=cleanCape(d)
   apply(base,q.a==='showcase')
  }else if(q.tab){
   tab=q.tab;setup()
  }else if(q.option){
   d[tab]=q.option;setup(e.detail===0)
   if(q.option==='free'&&panel.scrollHeight>panel.clientHeight)panel.scrollTop=panel.scrollHeight-panel.clientHeight
  }else if(q.set!==undefined){
   const [,color,thread,trim]=palettes[q.set]
   mixed=false;base=color;d.thread=thread;d.trim=trim;setup()
  }else if(q.reset!==undefined){
   d=cleanCape(s.cape);base=s.color;mixed=false;redo={mark:[],hem:[]};a=all.at(-1);b=all[0];f=.4;setup()
  }
 }
 setup()
}
