import {celebrate} from './reward.js'
import {btn,round} from './mark.js'
import {visions,starCount,starKey,settled,angleSet,astral} from './asterisms.js'
import {clamp,random,TAU} from './atlas.js'
import {found} from './memory.js'
export function stargaze(sheet,s,id,im,api){
 let i=Number(id)
 if(!Number.isInteger(i)||!s.found[visions[i]?.poem.id]){
  i=visions.findIndex((v,j)=>s.found[v.poem.id]&&!s.found[starKey(j)])
  if(i===-1)i=Math.max(0,visions.findIndex(v=>s.found[v.poem.id]))
 }
 const v=visions[i]
 if(!s.found[v.poem.id])return
 const small=matchMedia('(prefers-reduced-motion:reduce)').matches
 const key=starKey(i)
 let done=!!s.found[key],layer=0,drag,angles,setAt=-1,locked=false,showHint=false
 const nYet=visions.findIndex((v,j)=>j!==i&&s.found[v.poem.id]&&!s.found[starKey(j)])
 sheet.innerHTML=`<div role="dialog" aria-modal="true" aria-label="诗中星图" class="starRoom" style="background-image:linear-gradient(#02112485,#03163360 28%,#06163785 65%,#041b30f2),url('${im.moon.src}')">
 <header>${btn('notes','游记','book')}<div><small>星　　绘</small><h2>${v.poem.name}</h2></div>${round('back','close','合上')}</header>
 <div class="polar"><canvas tabindex="0" aria-label="转动立体星图，让亮星落入空环。方向键微调。"></canvas></div>
 <div class="starDeck"><p class="astralTip" role="status" aria-live="polite"></p><div class="starActs"></div></div>
 <div class="sheet-scroll" hidden></div></div>`
 const root=sheet.firstElementChild,cv=root.querySelector('canvas'),g=cv.getContext('2d')
 const text=root.querySelector('p'),acts=root.querySelector('.starActs'),headline=root.querySelector('h2')
 const rnd=random(352)
 let bg=Array.from({length:182},()=>[rnd(),rnd(),rnd()*1.13+.29,rnd()*TAU])
 function tip(){
  if(done){text.textContent=v.poem.info;return}
  if(locked){text.textContent='金星已合，再转动青星';return}
  const [a,b]=angles[layer]
  const heat=Math.round(clamp(1-Math.hypot(a,b)/2.2)*100)
  const prefix=(angles.length===2?(layer?'青星　':'金星　'):'')+'相合 '+heat+'%　'
  let hint='拖动星图，让亮星落入空环'
  if(!i)hint='左右拖动，让亮星落入空环'
  if(showHint){
   hint=(Math.abs(a)>.042?'往'+(a>0?'左':'右')+Math.round(Math.abs(a)/.08)+' 步　':'')+(Math.abs(b)>.042?'往'+(b>0?'上':'下')+Math.round(Math.abs(b)/.08)+' 步':'')
   hint+='　用方向键或点箭头微调'
  }
  text.textContent=prefix+hint
 }
 function controls(){
  headline.textContent=v.poem.name+(done?' · '+v.name:'')
  const arrow=(dir,mark,desc)=>btn('turn/'+dir,mark,'','pearl',desc)
  acts.innerHTML=done?
   btn('repeatStar','再转一次','compass')+btn('overhead/'+i,api.flat?'选作星图':'挂上夜空','spark','solid')+(nYet>=0?btn('stars/'+nYet,'下一幅','arrow'):''):
   arrow('Left','←','往左')+(i?arrow('Up','↑','往上')+arrow('Down','↓','往下'):'')+arrow('Right','→','往右')+btn('clue',showHint?'收起':'提示','eye')
  tip()
 }
 function begin(){
  layer=0;locked=false;drag=null;setAt=-1
  angles=angleSet(i)
  if(done)angles.forEach(a=>a.fill(0))
  controls()
 }
 begin()
 function turn(dx,dy){
  if(done||locked)return
  const a=angles[layer]
  a[0]=clamp(a[0]+dx,-1.47,1.47)
  a[1]=i?clamp(a[1]+dy,-1.47,1.47):0
  if(settled(a)){
   a.fill(0);drag=null;setAt=performance.now()
   if(layer<v.layers-1){
    api.sfx('good');layer++;locked=true
    setTimeout(()=>{if(root.isConnected){locked=false;tip()}},small?160:630)
   }else{
    done=true
    if(found(s,key,'诗中星图 · '+v.name,'从《'+v.poem.name+'》里认出了'+v.name+'，它会在听雨石上空等你。'))api.changed()
    s.constellation=i;api.save();api.sfx('win');controls()
    celebrate('star','诗中星图 · '+v.name,'《'+v.poem.name+'》　·　'+v.layers+' 层归位')
    acts.querySelector('[data-a^="overhead"]').focus({preventScroll:true})
   }
  }
  tip()
 }
 const step=k=>{
  let a=['Left','Right','Up','Down'].indexOf(k)
  if(a===-1)return
  turn([-.08,.08,0,0][a],[0,0,-.08,.08][a])
 }
 acts.onclick=e=>{
  let button=e.target.closest('button')
  if(!button)return
  const [key,dir]=button.dataset.a.split('/')
  if(key==='repeatStar'){done=false;begin();cv.focus()}
  if(key==='clue'){showHint=!showHint;button.lastChild.textContent=showHint?'收起':'提示';tip()}
  if(key==='turn')step(dir)
 }
 root.onkeydown=e=>{
  if(e.key.startsWith('Arrow')){step(e.key.slice(5));e.preventDefault()}
 }
 cv.onpointerdown=e=>{
  if(done||locked||drag)return
  drag=[e.pointerId,e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)
  cv.focus({preventScroll:true})
 }
 cv.onpointermove=e=>{
  if(!drag||drag[0]!==e.pointerId)return
  const dx=e.clientX-drag[1],dy=e.clientY-drag[2],factor=3/Math.min(cv.clientWidth,cv.clientHeight)
  drag[1]=e.clientX;drag[2]=e.clientY
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)*factor/.028))
  for(let j=0;j<n&&!done&&!locked;j++)turn(dx*factor/n,dy*factor/n)
 }
 cv.onlostpointercapture=cv.onpointercancel=cv.onpointerup=e=>{if(drag?.[0]===e.pointerId)drag=null}
 let last=0,cache=''
 function draw(stamp){
  if(!root.isConnected)return
  requestAnimationFrame(draw)
  const w=cv.clientWidth,h=cv.clientHeight
  if(!w||!h||stamp-last<30)return
  last=stamp
  const sig=[w,h,...angles.flat(),layer,done].join(',')
  if(small&&sig===cache)return
  cache=sig
  let dp=Math.min(2,window.devicePixelRatio||1),r=Math.min(w,h)*.377
  const t=small?0:stamp*.001
  if(cv.width!==Math.round(w*dp)||cv.height!==Math.round(h*dp)){
   cv.width=Math.round(w*dp);cv.height=Math.round(h*dp)
  }
  g.setTransform(dp,0,0,dp,0,0);g.clearRect(0,0,w,h)
  for(let [x,y,d,p] of bg){
   g.fillStyle='rgba(255,239,202,'+(.48+.3*Math.cos(t+p))+')'
   g.beginPath();g.arc(x*w,y*h,d,0,TAU);g.fill()
  }
  g.translate(w*.5,h*.5)
  g.save()
  let f=g.createRadialGradient(0,0,0,0,0,1.43*r)
  f.addColorStop(0,'#052444b8');f.addColorStop(.8,'#04162d74');f.addColorStop(1,'#031d3700')
  g.fillStyle=f;g.fillRect(-2*r,-2*r,4*r,4*r)
  for(const s of [1.204,1.268]){
   g.beginPath();g.arc(0,0,r*s,0,TAU);g.strokeStyle='#dfc58077';g.lineWidth=1;g.stroke()
  }
  g.rotate(t*.018)
  for(let j=0;j<120;j++){
   g.beginPath();g.moveTo(0,r*1.215);g.lineTo(0,r*(j%10===0?1.28:j%2===0?1.25:1.23))
   g.lineWidth=j%10===0?2:1;g.strokeStyle=j%10===0?'#ffd98c':'#fde5af68';g.stroke();g.rotate(TAU/120)
  }
  g.restore()
  if(!small&&setAt>0&&stamp-setAt<1600){
   let a=clamp((stamp-setAt)/1600)
   g.save();g.globalAlpha=1-a;g.strokeStyle='#ffda82'
   for(let j=0;j<104;j++){
    let d=(1-(1-a)**4)*(.6+(Math.sin(j*5.4)+1)*.33)
    g.beginPath();g.moveTo(0,d*r);g.lineTo(0,d*r+9*(1-a));g.stroke();g.rotate(TAU/104)
   }g.restore()
  }
  astral(g,v,angles,r,t,layer,done)
 }
 requestAnimationFrame(draw)
}
