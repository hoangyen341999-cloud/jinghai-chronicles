import {btn,icon} from './mark.js'
import {paper} from './chart.js'
import {art} from './images.js'
import {styles,inks,defaults,cleanSilk} from './silk-loom.js'
import {previewBlade} from './silk-preview.js'

const shapes=[
 'M3 16Q18 13 26 7T55 7M4 22Q18 17 29 11T55 7M3 11Q22 12 37 6',
 'M2 22C23 19 22 2 54 10M2 6C21 3 30 24 54 10M13 14h.1M40 5h.1M23 24h.1',
 'M2 15Q15 5 32 11T55 8M4 17Q17 9 29 14T55 8M10 18Q22 14 34 17T55 8',
 'M3 19Q24 8 55 7M5 8q8-5 9 0-7 4-9 0M23 19q5-7 9-3-3 5-9 3M40 13q7-3 8 2-5 3-8-2',
 'M2 23L20 10L17 17L36 6L34 12L55 5M28 13L33 20L45 16'
]
const options=styles.map(([name],i)=>`<button type="button" data-weave="${i}"><svg aria-hidden="true" viewBox="0 0 58 28" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${shapes[i]}"/></svg>${name}</button>`).join('')
const tones=inks.map(([name,color])=>`<button type="button" style="--tone:${color}" data-ink="${color}" title="${name}" aria-label="${name}"></button>`).join('')
const slider=(id,title,limits)=>`<label class="silkSlider"><span>${title}</span><input type="range" aria-label="${title}" data-silk="${id}" ${limits}><output></output></label>`
export function swordSilk(root,s,{save,sfx,canFly,air}){
 const gate=s.modes.sword,pass=gate?.qualified===true
 let now=cleanSilk(gate?.silk)
 const message=pass?'改动自动保存 · 加速时舒展至设定长度':'可自由试色，取得剑印后可保存并御剑。'
 const action=!pass?btn('direct/sword','去试剑台','blade','solid'):air||!canFly?btn('back',air?'继续御剑':'完成','check','solid'):btn('motion/sword','御剑试飞','blade','solid')
 root.innerHTML=paper('silk',`
 <div class="silkVista" style="background-image:linear-gradient(155deg,#01122ac7,#03162dc4 50%,#03293a86),url('${art.celestialridge}')">
  <canvas aria-label="御剑尾迹预览"></canvas>
  <div><b></b><span></span></div>
  <button type="button" role="switch" data-switch></button>
 </div>
 <div class="silkStyles" role="group" aria-label="尾迹样式">${options}</div>
 <div class="silkColors"><strong>流光</strong>${tones}<label title="自定颜色">${icon('pen')}<input type="color" aria-label="自定颜色" data-silk="color"></label></div>
 <div class="silkSliders">${slider('length','长度','min="2" max="16" step=".5"')}${slider('opacity','浓淡','min="5" max="100"')}</div>
 <div class="silkFooter"><small>${message}</small><div><button type="button" data-default>${icon('reset')}复原</button>${action}</div></div>`,'御剑尾迹')
 const box=root.querySelector('.sheet-in.silk')
 const one=q=>box.querySelector(q),all=q=>box.querySelectorAll(q)
 const preview=previewBlade(one('canvas'),()=>now)
 function show(){
  box.style.setProperty('--silk',now.color)
  one('.silkVista b').textContent=now.enabled?styles[now.style][0]:'藏锋'
  one('.silkVista span').textContent=now.enabled?styles[now.style][1]:'收起流光，仅留剑身。'
  const toggle=one('[data-switch]')
  toggle.setAttribute('aria-checked',String(now.enabled))
  toggle.setAttribute('aria-label','显示尾迹')
  toggle.innerHTML=(now.enabled?'已开启':'已关闭')+'<i></i>'
  for(const b of all('[data-weave]'))b.setAttribute('aria-pressed',String(+b.dataset.weave===now.style))
  for(const b of all('[data-ink]'))b.setAttribute('aria-pressed',String(b.dataset.ink===now.color))
  for(const input of all('[data-silk]')){
   const key=input.dataset.silk,v=now[key]
   if(input.value!==String(v))input.value=v
   if(key!=='color'){
    const text=key==='length'?v+' 米':v+'%'
    input.nextElementSibling.textContent=text
    input.setAttribute('aria-valuetext',text)
   }
  }
  preview.draw()
 }
 function update(patch,commit=true){
  now=cleanSilk({ ...now,enabled:true,...patch })
  if(pass){gate.silk=now;if(commit)save()}
  show()
 }
 box.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||b.hasAttribute('data-a'))return
  if(b.hasAttribute('data-switch'))update({enabled:!now.enabled})
  else if(b.hasAttribute('data-default'))update(defaults)
  else if(b.dataset.weave)update({style:+b.dataset.weave})
  else if(b.dataset.ink)update({color:b.dataset.ink})
  else return
  sfx('tap')
 }
 box.oninput=e=>{
  const key=e.target.dataset.silk
  if(key)update({[key]:key==='color'?e.target.value:e.target.valueAsNumber},false)
 }
 box.onchange=e=>{if(pass&&e.target.dataset.silk)save()}
 show()
 return ()=>{preview.stop();if(pass&&gate.silk===now)save()}
}
