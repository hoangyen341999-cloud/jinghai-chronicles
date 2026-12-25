import {smooth,random,TAU} from './atlas.js'
import {current} from './identity.js'
import {finalPortrait} from './starlight-figure.js'
import {firmament} from './starlight-sky.js'

export const endTiming={ground:5.12,feet:5.3,waist:7.44,hands:7.68,head:10.38,flight:12.16,arrival:15.22,ready:16}

export function ashCurtain(canvas,state){
 const g=canvas.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches
 const rng=random(85261)
 const motes=Array.from({length:570},()=>[rng(),rng(),rng(),rng(),rng()])
 let dark=null,portrait=null,sky=null,seconds=0,last=-1,ready=false
 const clear=()=>{
  if(!canvas.hidden){canvas.width=1;canvas.height=1;canvas.hidden=true}
  if(dark){
   portrait?.dispose()
   dark.classList.remove('stEnding','stArrived')
   for(const el of dark.querySelectorAll('[data-star-layer]'))el.remove()
   for(const el of dark.querySelectorAll('[data-watch=restart],[data-watch=echo]'))el.disabled=false
   dark.style.removeProperty('--st-alpha');dark.style.removeProperty('--st-entry')
   dark=portrait=sky=null
  }
 }
 // The depth erosion in siege-world is still live here. Wisps around the
 // periphery leave the centre clear to fight until the very last instant.
 function draw(pic,k){
  if(k<=0||!pic)return clear()
  canvas.hidden=false
  const scale=Math.min(devicePixelRatio||1,1750/innerWidth,1200/innerHeight)
  const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  g.clearRect(0,0,w,h)
  const shade=g.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,Math.hypot(w,h)*.55)
  shade.addColorStop(0,'#04051d00');shade.addColorStop(.47,'#17092c26');shade.addColorStop(1,'#05071eff')
  g.globalCompositeOperation='source-over';g.globalAlpha=k
  g.fillStyle=shade;g.fillRect(0,0,w,h)
  if(still)return
  g.globalCompositeOperation='lighter'
  for(const [u,v,a,b,start] of motes){
   const age=(start+k*(1.9+a*1.15))%1
   const d=(.94-.76*k+.36*age)*.52,x=w*(.5+d*Math.cos(u*TAU)),y=h*(.5+d*Math.sin(u*TAU)-b*age*.29)
   const r=(.68+1.9*a)*scale
   g.fillStyle=v>.76?'#98e7ff':'#ffc773'
   g.globalAlpha=Math.sin(age*Math.PI)*k
   g.beginPath();g.arc(x,y,r*.62,0,TAU);g.fill()
   if(a>.63){g.globalAlpha*=.18;g.beginPath();g.arc(x,y,r*1.8,0,TAU);g.fill()}
  }
 }

 function end(container){
  clear()
  dark=container;seconds=0;last=-1;ready=false
  dark.classList.add('stEnding')
  const layer=(tag,cls)=>{
   const el=document.createElement(tag)
   el.dataset.starLayer='';el.className=cls;dark.appendChild(el)
   return el
  }
  for(const el of dark.querySelectorAll('[data-watch=restart],[data-watch=echo]'))el.disabled=true
  const bg=layer('canvas','stSky'),hero=layer('canvas','stHero'),lights=layer('canvas','stLights')
  const note=layer('div','stVerse')
  note.setAttribute('role','status')
  const watcher=current().name
  note.innerHTML='<div></div><h2>一点清明</h2><p>山海睡去的地方，多了一颗星。</p>'
  note.firstChild.textContent=(watcher?watcher+'　·　':'')+'第 '+(state.modes?.siege?.cycle||1)+' 日'
  sky=firmament(bg,lights,still)
  // If the browser has no spare GL context, the sky, spark and controls
  // still complete. The scene can always be restarted from a restored save.
  try{portrait=finalPortrait(hero,state,still)}catch(e){console.warn('终幕图形资源不足',e)}
 }
 function finish(container,dt){
  if(!dark||container!==dark||container.hidden)return
  seconds+=Number.isFinite(dt)?Math.max(0,dt):0
  if(ready&&seconds-last<1/24)return
  last=seconds
  const scale=Math.min(devicePixelRatio||1,2,Math.sqrt((state.quality==='lite'?1300000:2400000)/(innerWidth*innerHeight)))
  const w=Math.max(1,Math.round(innerWidth*scale)),h=Math.max(1,Math.round(innerHeight*scale))
  const pin=portrait?.draw(seconds,w,h)
  if(portrait&&seconds>=14.1){
   portrait.dispose();portrait=null
   dark.querySelector('.stHero')?.remove()
  }
  sky.draw(seconds,w,h,pin)
  if(!ready){
   if(seconds<.6||!dark.style.getPropertyValue('--st-entry')||dark.style.getPropertyValue('--st-entry')!=='1')
    dark.style.setProperty('--st-entry',String(still?1:.2+.8*smooth(seconds/.58)))
   dark.style.setProperty('--st-alpha',String(smooth((seconds-15.28)/.72)))
   if(seconds>=endTiming.ready){
    ready=true;dark.classList.add('stArrived')
    for(const el of dark.querySelectorAll('[data-watch=restart],[data-watch=echo]'))el.disabled=false
   }
  }
 }
 return {draw,clear,end,finish}
}
