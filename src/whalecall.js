import {patterns,respond,verses,duet} from './response.js'
import {btn,esc,round,icon} from './mark.js'
import {names} from './muse-score.js'
import {clamp} from './atlas.js'
import {found} from './memory.js'

export function sing(node,s,api){
 const all=verses(s.modes.music?.saved),q=k=>node.querySelector(k)
 let song,phrase,reply,choice=0,method=0,playing=false,stamp=0,bar=-1,changed=false,voice=null
 const glyph=k=>k>=0?names[k]:'休'
 const current=()=>all[choice]
 const action=(k,label,ic='',cls='pearl')=>btn('choir-'+k,label,ic,cls)
 const clearDraft=()=>{phrase=[...current().notes];changed=false}
 clearDraft()
 node.innerHTML=`<div class="echoSky"><nav>${round('sound',s.muted?'mute':'sound',s.muted?'开启声音':'静音')}${btn('resume','返回','back')}</nav>
 <div class="echoSign"><h2>与鲸对歌</h2><b role="status">筝起，箫答</b></div>
 <section class="echoPage"><header><label>${icon('music')}<select aria-label="取哪段旋律">${all.map((a,i)=>`<option value="${i}">${esc(a.name)} · 第 ${a.line} 句</option>`).join('')}</select></label>
 <div>${patterns.map(([v],i)=>action(i,v)).join('')}</div></header>
 <div class="echoBars"></div>
 <div class="echoCaption"><span>点金色弦格改音，再点留白。</span><span></span></div>
 <footer>${action('undo','还原','reset')}${action('hear','合奏','play','solid')}${action('write','收进曲册','save')}${action('feast','去灯会','spark')}</footer>
 </section></div>`
 const page=q('.echoPage'),caption=q('.echoCaption span+span'),sign=q('.echoSign b'),play=q('[data-a=choir-hear]')
 const setSign=msg=>{sign.textContent=msg}
 function transport(){
  play.innerHTML=icon(playing?'pause':'play')+(playing?'停下':'合奏')
  play.setAttribute('aria-pressed',String(playing))
 }
 function stop(){
  if(playing)api.sound.stop()
  playing=false;bar=-1;transport()
  for(const el of node.querySelectorAll('.echoNote.isOn'))el.classList.remove('isOn')
  setSign('筝起，箫答')
 }
 function graph(line,i){
  const title=i?'鲸 · 箫':'你 · 筝'
  const coords=line.map((v,j)=>v<0?null:[j*100+50,130-v*20]).filter(Boolean)
  const path=coords.length<2?'':`<svg aria-hidden="true" viewBox="0 0 800 140" preserveAspectRatio="none"><polyline points="${coords.map(c=>c.join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg>`
  return `<div class="echoPart"><b>${title}</b><div class="echoLines">${path}${line.map((pitch,index)=>{
   const label=title+'，第 '+(index+1)+' 格，'+glyph(pitch)+(pitch<0?'止':'')
   const mark=`<i style="top:${(6.5-pitch)*100/7}%" ${pitch<0?'hidden':''}></i><small>${glyph(pitch)}</small>`
   return i?`<div class="echoNote" aria-label="${label}">${mark}</div>`:
    `<button type="button" class="echoNote" data-row="${index}" aria-label="${label}，上下换音，删除键留白">${mark}</button>`
  }).join('')}</div></div>`
 }
 function draw(){
  reply=respond(phrase,method)
  song=duet(phrase,method,current().beat)
  q('.echoBars').innerHTML=graph(phrase,0)+graph(reply,1)
  for(const [k,el] of node.querySelectorAll('.echoPage header button').entries()){
   el.setAttribute('aria-pressed',String(k===method))
  }
  caption.textContent=patterns[method][1]
  q('[data-a=choir-undo]').disabled=!changed
  q('[data-a=choir-feast]').hidden=true
  voice=null
 }
 const empty=()=>!phrase.some(n=>n>=0)
 function hear(){
  if(playing){stop();return}
  if(empty()){api.toast('给鲸一个音，它就能接下去。');return}
  playing=true;stamp=performance.now()
  const started=api.sound.play(song)
  bar=-1
  if(!started||s.muted)setSign('静音 · 看星光应答')
  transport()
 }
 function adjust(i,n,key=false){
  stop();phrase[i]=n;changed=true
  if(n>=0)api.sound.sfx('note',n)
  draw()
  if(key)q('[data-row="'+i+'"]').focus({preventScroll:true})
 }
 function write(){
  if(empty()){api.toast('留下一点声音，再带它回去吧。');return}
  const p=s.modes.music??={},saved=p.saved??=[]
  let take=saved.find(t=>t.beat===song.beat&&t.notes.join()===song.notes.join())
  if(!take){
   if(saved.length>=24){api.toast('曲册已收满 24 首，请先去听潮阁腾个位置。');return}
   const title=patterns[method][0]+' · '+current().name
   take={...song,name:[...title].slice(0,22).join(''),color:s.color}
   saved.unshift(take)
   p.scribed=true
   found(s,'whale-sings','隔海对歌','星鲸唱起《'+take.name+'》。下一次，可以让它换一种方式回答。','music')
  }
  voice=take
  const kept=api.save()
  q('[data-a=choir-feast]').hidden=false
  if(kept)api.toast('《'+take.name+'》已在听潮阁，可续写或下载。')
 }
 node.querySelector('select').onchange=e=>{
  stop();choice=+e.target.value;clearDraft();draw()
 }
 q('.echoBars').onkeydown=e=>{
  const index=e.target.dataset.row
  if(index===undefined||e.altKey||e.metaKey||e.ctrlKey)return
  const i=+index,n=phrase[i]
  if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Delete','Backspace'].includes(e.key))return
  e.preventDefault()
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   const next=clamp(i+(e.key==='ArrowLeft'?-1:1),0,7)
   q('[data-row="'+next+'"]').focus({preventScroll:true})
  }else adjust(i,e.key==='ArrowUp'?clamp(n+1,0,6):e.key==='ArrowDown'?clamp(n-1,-1,6):-1,true)
 }
 page.onclick=e=>{
  const el=e.target.closest('button')
  if(!el)return
  if(el.dataset.row!==undefined){
   const box=el.getBoundingClientRect(),i=+el.dataset.row
   const n=e.detail===0?(phrase[i]+1)%7:clamp(6-Math.floor((e.clientY-box.y)*7/box.height),0,6)
   adjust(i,n===phrase[i]?-1:n,e.detail===0);return
  }
  const k=el.dataset.a?.split('-')[1]
  if(['0','1','2'].includes(k)){const singAgain=playing;stop();method=Number(k);draw();if(singAgain)hear()}
  if(k==='undo'){stop();clearDraft();draw()}
  if(k==='hear')hear()
  if(k==='write')write()
  if(k==='feast'&&voice){
   s.show??={song:0,score:[]}
   s.show.track=JSON.stringify([voice.name,voice.beat,voice.notes])
   s.show.song=s.modes.music.saved.indexOf(voice)+1
   api.save();api.feast()
  }
 }
 draw()
 function tick(){
  if(!playing)return
  const n=api.sound.beat()??((performance.now()-stamp-102)*song.beat/30000)
  if(n>=32){stop();setSign('海上又多了一支歌');return}
  const beat=Math.max(0,Math.floor(n))
  if(beat===bar)return
  bar=beat
  const phase=bar>>3,idx=bar%8
  const items=node.querySelectorAll('.echoNote')
  for(const [i,b] of items.entries()){
   const on=i<8?phase!==1&&idx===i&&!(phase===3&&idx>=6):phase>0&&idx===(phase===3?i-6:i-8)&&!(phase===3&&idx>=6)
   b.classList.toggle('isOn',on)
  }
  const msg=['你先弹一句','听鲸回答','筝箫合奏','错开两格，落回第一个音'][phase]
  setSign((s.muted?'静音 · ':'')+msg)
  if(bar===6)api.sound.sfx('whale')
  const pitch=phase===1?reply[idx]:phase===3&&idx===6?phrase.find(n=>n>=0):phase===3&&idx===7?-1:phrase[idx]
  if(pitch>=0)api.ring(pitch,phase===1)
 }
 tick.stop=stop
 return tick
}
