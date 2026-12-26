import {wingTypes,wingTones,motifs,cleanWings,wingRack,wingProfile,flightPoses,wingPosture} from './wing-rules.js'
import {icon} from './mark.js'
import {art} from './images.js'
import {paper} from './chart.js'
import {wingPreview} from './wing-preview.js'

const outlines=[
 'M2 14Q8 4 17 7T32 3Q30 11 21 12L26 12Q22 17 15 17L19 18Q13 23 6 21ZM6 16Q10 11 21 10',
 'M2 12Q14 1 30 2Q31 13 10 14C27 13 25 24 16 25Q9 25 2 12ZM5 13Q15 8 24 6M5 15Q11 15 17 21',
 'M2 13Q8 10 11 4L13 1L14 5Q25 6 31 18Q22 13 19 21Q15 17 11 24Q8 17 2 13ZM13 5Q20 9 19 21M12 5Q9 11 11 24',
 'M2 13C16 4 32 1 31 7Q30 11 2 13ZM2 14C13 9 32 16 29 21Q26 25 2 14Z',
 'M1 4Q17 1 30 5L25 9L1 7M2 12Q12 12 25 10L30 14L1 15M2 16V25H0M7 4V8M9 12V15',
 'M2 8Q8 -1 13 8V19H2ZM2 10H13L22 18L13 17M4 21L7 26L10 21'
]
const emblems=['M3 15H33','M2 16Q10 6 16 11C24 19 29 5 22 5Q17 5 19 9M12 17Q28 21 34 10','M18 1Q20 10 32 12Q20 14 18 23Q16 14 4 12Q16 10 18 1ZM30 2V8M27 5H33','M4 17Q14 17 10 9Q18 11 23 3Q22 9 33 9Q26 11 24 19Q19 15 4 17Z','M2 12Q18 -5 34 12Q18 29 2 12ZM23 12A5 5 0 1 1 13 12A5 5 0 1 1 23 12Z']
const emblem=(path,paired=false)=>`<svg viewBox="${paired?'-33 0 66 27':'0 0 36 24'}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/>${paired?'<path d="'+path+'" transform="scale(-1 1)"/>':''}</svg>`
const slider=(key,name,min,max)=>`<label class="wkRange"><span>${name}</span><input type="range" aria-label="${name}" data-wing-value="${key}" min="${min}" max="${max}" step="1"><output></output></label>`
const choices=wingTypes.map(({id,name},i)=>`<button type="button" data-wing-type="${id}">${emblem(outlines[i],true)}<span>${name}</span></button>`).join('')
const dyes=wingTones.map(([name,a,b],i)=>`<button type="button" title="${name}" aria-label="${name}配色" data-wing-tone="${i}" style="--base:${a};--inlay:${b}"></button>`).join('')
const motifsUI=motifs.map((s,i)=>`<button type="button" data-wing-pattern="${i}">${emblem(emblems[i])}${s}</button>`).join('')
const postures=flightPoses.map(({pose,name})=>`<button type="button" data-wing-pose="${pose}">${name}</button>`).join('')

export function wingStudio(root,state,{save,sfx,apply,air}){
 const previous=state.wings,previousRack=state.wingRack
 const rack=wingRack(previousRack)
 let draft=cleanWings(previous)
 rack[draft.id]=draft
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 root.innerHTML=paper('wingLab',`
  <section class="wkVista" style="--land:url('${art.celestialridge}')">
   <div class="wkName"><b></b><span></span></div>
   <canvas aria-label="翼具试装，拖动环看，滚轮缩放"></canvas>
   <div class="wkView">
    <span>拖动环看</span>
    <button type="button" data-wing-view="back">背面</button><button type="button" data-wing-view="side">侧面</button><button type="button" data-wing-view="front">正面</button>
    ${reduced?'':'<button type="button" data-wing-view="takeoff">起飞</button><button type="button" data-wing-view="pause" aria-label="暂停预览">'+icon('pause')+'</button>'}
   </div>
   <div class="wkMeters"></div>
  </section>
  <section class="wkOptions">
   <div role="group" aria-label="选择翼型" class="wkTypes">${choices}</div>
   <p class="wkHint"></p>
   <div class="wkPoses" role="group" aria-label="飞行姿势"><span>飞行姿势</span>${postures}</div>
   <div class="wkAngles">${slider('lean','前倾',0,78)}${slider('bank','侧倾',-36,36)}</div>
   <div class="wkMeasures">${slider('span','翼展',80,120)}${slider('sweep','后掠',-20,30)}</div>
   <div role="group" aria-label="纹样" class="wkPatterns">${motifsUI}</div>
   <div class="wkDyes"><label>主色<input aria-label="翼具主色" type="color" data-wing-value="main"></label>
    <label>纹色<input aria-label="翼具纹色" type="color" data-wing-value="trim"></label>${dyes}</div>
   <div class="wkMeta"><label><input type="checkbox" data-wing-value="trail"><span>翼尖尾涡</span></label><button type="button" data-wing-reset>${icon('undo')}还原此款</button></div>
  </section>
  <footer class="wkActions">
   <small role="status">每款单独保存，合上可取消修改。</small>
   <button type="button" data-wing-save="equip" class="pearl">${icon('check')}保存装备</button>
   <button type="button" data-wing-save="fly" class="solid">${icon('wing')}${air?'装好续飞':'装好试飞'}</button>
  </footer>`,'凌霄翼坊')
 const lab=root.querySelector('.wingLab')
 const one=q=>lab.querySelector(q),all=q=>lab.querySelectorAll(q)
 let preview
 try{preview=wingPreview(one('canvas'),state)}catch(error){console.warn('翼具预览暂不可用',error)}
 if(!preview)one('canvas').replaceWith(Object.assign(document.createElement('p'),{textContent:'预览暂不可用，可装备后在大世界查看。'}))
 function show(){
  const profile=wingProfile(draft),rocket=draft.id==='rocket',bamboo=draft.id==='bamboo'
  const posture=wingPosture(draft)
  const key=(el,value)=>el.setAttribute('aria-pressed',String(value))
  for(const b of all('[data-wing-type]'))key(b,b.dataset.wingType===draft.id)
  for(const b of all('[data-wing-pose]'))key(b,b.dataset.wingPose===posture.pose)
  for(const b of all('[data-wing-pattern]'))key(b,+b.dataset.wingPattern===draft.pattern)
  for(const b of all('[data-wing-tone]')){
   const [,main,trim]=wingTones[b.dataset.wingTone]
   key(b,draft.main===main&&draft.trim===trim)
  }
  one('.wkName b').textContent=profile.title
  one('.wkName span').textContent=profile.name
  one('.wkHint').textContent=profile.tip
  one('.wkMeta label').hidden=bamboo
  one('.wkMeta span').textContent=rocket?'喷流尾迹':'翼尖尾涡'
  one('.wkMeters').innerHTML=[['平飞',profile.speed+' m/s',18],['攀升',profile.lift+' m/s',16],['转向',profile.control>13?'灵敏':profile.control>9.5?'轻快':profile.control>7.5?'平稳':'舒缓',18]]
   .map(([title,text,max],i)=>'<span><small>'+title+'</small><strong>'+text+'</strong><i style="--fill:'+Math.round(100*[profile.speed,profile.lift,profile.control][i]/max)+'%"></i></span>').join('')
  for(const el of all('[data-wing-value]')){
   const k=el.dataset.wingValue
   const angle=k==='lean'||k==='bank',value=angle?posture[k]:draft[k]
   if(el.type==='checkbox')el.checked=draft[k]
   else if(el.value!==String(value))el.value=value
   if(el.type==='range'){
    const label=k==='lean'?'前倾':k==='bank'?'侧倾':k==='span'?rocket?'喷筒宽':bamboo?'桨径':'翼展':rocket?'喷口偏角':bamboo?'桨宽':'后掠'
    el.previousElementSibling.textContent=label;el.setAttribute('aria-label',label)
    const reading=angle?(k==='bank'&&value>0?'+':'')+value+'°':k==='span'?value+'%':bamboo?Math.round(100+value*Math.PI/1.8*.77)+'%':value+'°'
    el.nextElementSibling.textContent=reading;el.setAttribute('aria-valuetext',reading)
   }
  }
  preview?.update(draft)
 }
 function change(q){draft=cleanWings(q);rack[draft.id]=draft;show()}
 lab.oninput=e=>{
  const input=e.target,key=input.dataset.wingValue
  if(key)change({...draft,[key]:input.type==='checkbox'?input.checked:input.type==='range'?input.valueAsNumber:input.value})
 }
 lab.onclick=e=>{
  const button=e.target.closest('button')
  if(!button||button.dataset.a)return
  const q=button.dataset
  if(q.wingType)change(rack[q.wingType]||{id:q.wingType})
  else if(q.wingPose)change({...draft,...wingPosture({pose:q.wingPose})})
  else if(q.wingPattern)change({...draft,pattern:+q.wingPattern})
  else if(q.wingTone){const [,main,trim]=wingTones[q.wingTone];change({...draft,main,trim})}
  else if(q.wingReset!==undefined)change({id:draft.id})
  else if(q.wingView){
   const paused=preview?.pose(q.wingView)
   const play=one('[data-wing-view=pause]')
   if(play){play.setAttribute('aria-label',paused?'继续预览':'暂停预览');play.innerHTML=icon(paused?'play':'pause')}
  }else if(q.wingSave){
   state.wings=draft;state.wingRack=wingRack(rack)
   if(!save()){
    if(previous===undefined)delete state.wings
    else state.wings=previous
    if(previousRack===undefined)delete state.wingRack
    else state.wingRack=previousRack
    one('[role=status]').textContent='保存未完成，原翼具已保留。'
    return
   }
   apply(q.wingSave==='fly');return
  }else return
  sfx('tap')
 }
 show()
 return ()=>preview?.stop()
}
