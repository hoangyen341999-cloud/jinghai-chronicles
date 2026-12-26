import {cleanCape} from './brocade.js'
import {cleanWings,wingRack} from './wing-rules.js'
import {cleanCourseGhosts} from './course-ghost.js'
import {btn,icon,round,esc} from './mark.js'
import {sites,islands,pigment,poems,clamp} from './atlas.js'
import {mastery} from './memory.js'
import {paper} from './chart.js'

export {coloring} from './brocade-studio.js'
export {wishTree} from './leaf-letter.js'
export function pauseOverlay(id,div,s,api){
 let breath=id==='rest',invisible=id==='view'
 let born=performance.now()
 const names={rain:'听雨',sea:'观海',flute:'闻箫'}
 const voices=['rain','sea','flute']
 if(id==='rest')api.ambience(s.weather||'rain')
 function display(){
  div.innerHTML=`${id==='rest'||id==='ride'?btn('veil','','eye','pearl wh-round veil','隐藏画面按钮，再轻点画面恢复'):''}<nav>${invisible?'':round('sound',s.muted?'mute':'sound',s.muted?'开启声音':'静音')}${id==='ride'?btn('sky','御风行','wing','solid'):''}${invisible?'':btn('dusk',s.night?'天明':'入夜',s.night?'sun':'night')}${id==='rest'?btn('breathe',breath?'发呆':'观息',breath?'eye':'wind'):''}${invisible?round('resume','back','返回'):btn('resume','返回','back')}</nav>
  ${id==='rest'?'<div class="quietRack">'+voices.map(k=>btn('weather/'+k,names[k],k==='flute'?'music':k==='sea'?'wave':'rain',k===(s.weather||'rain')?'solid':'pearl')).join('')+'</div>':''}
  ${id==='ride'&&(s.air?.count||s.trip.east?.done)?btn('choir','与鲸对歌','music','pearl echoOpen'):''}
  ${breath?'<div class="inhale"><i></i><i></i><b>静听</b><small>跟着自己的节奏，想停就停</small></div>':''}`
  const music=div.querySelector('.quietRack')
  if(music)music.onclick=e=>{
   const k=e.target.closest('[data-a]')?.dataset.a.split('/')[1]
   if(voices.includes(k)){s.weather=k;api.ambience(k);display()}
  }
  div.querySelector('nav').onclick=e=>{
   let k=e.target.closest('[data-a]')?.dataset.a
   if(k==='breathe'){breath=!breath;born=performance.now();display()}
   if(k==='dusk'){api.dusk();display()}
  }
 }
 display()
 return ()=>{
  if(!breath)return
  const t=(performance.now()-born)/1000%9
  const n=t<4?t/4:(9-t)/5
  const c=div.querySelector('.inhale')
  if(!c)return
  c.style.setProperty('--grow',.65+.56*(1-Math.cos(n*Math.PI))/2)
  c.querySelector('b').textContent=t<4?'吸气':'呼气'
 }
}
export function storeBook(s){
 const bag={...s,wish:''}
 delete bag.fallen;delete bag.leafAt
 const file=URL.createObjectURL(new Blob([JSON.stringify({format:'沧澜书院 2',bag})],{type:'application/json'}))
 const a=document.createElement('a');a.href=file;a.download='鲸海纪元·化星·行囊.json';a.hidden=true
 try{document.body.append(a);a.click()}
 finally{a.remove();setTimeout(()=>URL.revokeObjectURL(file),30000)}
}
// A normal Unicode save may take more UTF-8 bytes when downloaded than
// the number of UTF-16 code units stored by the browser.
export const maxBookBytes=16*1024*1024
export function readBook(src){
 if(typeof src!=='string'||src.length>maxBookBytes||src.length>maxBookBytes/3&&new Blob([src]).size>maxBookBytes)throw Error('too big')
 const text=[]
 const {bag:b,format:k}=JSON.parse(src,function(key,v){
  if(['__proto__','prototype','constructor'].includes(key)||/[<>"&]/.test(key)||typeof v==='number'&&!Number.isFinite(v))throw Error('bad data')
  if(typeof v==='string'&&/[<>]/.test(v))text.push([this,key])
  return v
 })
 if(k!=='沧澜书院 2'||b.v!==2||!Array.isArray(b.journal)||!Array.isArray(b.visited)||!/^#[\da-f]{6}$/i.test(b.color))throw Error('bad format')
 for(const a of [b.days,b.milestones,b.modes,b.found])if(!a||typeof a!=='object'||Array.isArray(a))throw Error('bad records')
 if(b.last&&Object.values(b.last).some(n=>typeof n!=='number'||Math.abs(n)>20000))throw Error('bad location')
 if(!Number.isFinite(b.time)||!Number.isFinite(mastery(b).merit))throw Error('bad xp')
 // Song titles such as "山海 <3" also travel in a copied draft, the
 // festival's track selector and the journal. Keep the exact text in
 // those fields. Display sites use textContent or escaped strings.
 if(text.length){
  const music=b.modes.music
  const songs=new Set(Array.isArray(music?.saved)?music.saved:[])
  songs.add(music?.draft);songs.add(music?.duetDraft)
  const works=b.modes.shu?.works
  const drawings=new Set(Array.isArray(works)?works:[])
  const portraits=new Set(Array.isArray(b.modes.visage?.slots)?b.modes.visage.slots:[])
  const stories=new Set([...b.journal,...Object.values(b.found)])
  for(const [owner,key] of text){
   if(key==='name'&&(songs.has(owner)||drawings.has(owner)||portraits.has(owner)))continue
   if(key==='track'&&owner===b.show)continue
   if(key==='desc'&&stories.has(owner))continue
   throw Error('bad data')
  }
 }
 if(b.cape!=null)b.cape=cleanCape(b.cape)
 if(b.wings!=null)b.wings=cleanWings(b.wings)
 if(b.wingRack!=null)b.wingRack=wingRack(b.wingRack)
 b.wish='';delete b.fallen;delete b.leafAt
 if(b.modes.courseGhosts!=null)b.modes.courseGhosts=cleanCourseGhosts(b.modes.courseGhosts)
 return b
}
