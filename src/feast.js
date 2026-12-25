import {lanternRoute} from './pyrography.js'
import {melody,replies} from './letters.js'
import {btn,round,esc,icon} from './mark.js'
import {clamp} from './atlas.js'
import {arranger,beats,capacity,overture,treasures,restoreNotes} from './feast-score.js'
import {names,shades,swatch} from './feast-petal.js'
import {stage,flight} from './feast-stage.js'
const tune=[0,2,3,5,6,4,3,5,2,3,1,0]
const number=i=>String(i+1).padStart(2,'0')
const copyIcon='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M5 16H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1"/></svg>'
export function festival(root,s,im,api){
 if(!s.show||typeof s.show!=='object'||Array.isArray(s.show))s.show={score:[],song:0}
 const state=s.show
 state.score=restoreNotes(state.score,names.length)
 if(!Number.isInteger(state.song))state.song=0
 const scores=state.score,edit=arranger(scores)
 const saved=s.modes.music?.saved
 const songs=[{name:'踏雪长风',beat:124,notes:tune.map(n=>1<<n)}]
 if(Array.isArray(saved))for(const song of saved){
  if(song?.beat>=40&&song.beat<=220&&Array.isArray(song.notes)&&song.notes.length>0&&song.notes.length<=64)songs.push(song)
 }
 const callers=replies(s)
 if(callers.length)songs.push(melody(s))
 const idFor=i=>!i?'sea':callers.length&&i===songs.length-1?'letters':JSON.stringify([songs[i].name,songs[i].beat,songs[i].notes])
 if(state.track)state.song=songs.findIndex((_,i)=>idFor(i)===state.track)
 state.song=clamp(state.song,0,songs.length-1)
 state.track=idFor(state.song)
 const instrument=()=>songs[state.song]
 const beat=()=>(state.song?30:60)/instrument().beat
 const route=lanternRoute(s),dragon=!!s.found['cache/dragon']
 const demo=overture(dragon),victory=route&&treasures(route)
 let selected=0,index=0,picked=null,copyFrom=null,drag=null
 let auto=false,movie=!scores.length,encore=false,watch=false,ending=false
 let prev=0,rid=0,elapsed=0,queued=0,played=0,listenAt=null
 const list=()=>encore?victory:movie?demo:scores
 const colors=shades.map((color,i)=>!i&&/^#[0-9a-f]{6}$/i.test(s.color)&&s.color||color)
 const brush=(n,i)=>btn('brush'+i,'<img alt="" draggable="false" src="'+swatch(i,colors[i])+'"><span>'+n+'</span>','','wh-brush',i===9&&!dragon?'游龙 · 在龙宫找到真龙鳞':'花式 · '+n,'style="--glow:'+colors[i]+'"'+(i===9&&!dragon?' data-locked="true"':''))
 root.className='wh-show'
 root.style.backgroundImage=`url("${im.lantern.src}")`
 root.innerHTML=`<canvas tabindex="0" aria-label="点击夜空绘制花火。方向键移动，空格点亮，P 键播放。"></canvas>
 <div class="wh-marks"></div><i class="wh-aim" hidden></i>
 <header>
 <div class="wh-ident">${round('return','back','回到书院')}<h2>鲸海灯会</h2>${route?btn('encore','九匣齐辉','spark','pearl','切换九匣齐辉与自己的灯会'):''}</div>
 <div class="wh-photo">${btn('music','','music','pearl wh-choose','更换背景曲')}${round('sound','sound','静音')}${round('photo','camera','存为明信片')}${round('why','help','灯会玩法')}${btn('watch','','eye','pearl wh-watch','观赏')}</div>
 </header>
 <div class="wh-lower">
 <div class="wh-console">
 <div class="wh-title"><b></b><span></span></div>
 <div class="wh-edit">
 ${btn('borrow','借用示范','pen','wh-action','把示范谱复制到我的空谱')}
 ${btn('preview','<span>试放</span>','spark','wh-action','试放这一拍')}
 ${btn('copy',copyIcon+'<span>复制</span>','','wh-action','复制此拍到其他拍')}
 ${btn('remove','<span>清拍</span>','trash','wh-action','清空这一拍')}
 ${round('undo','undo','撤销')}${round('redo','redo','重做')}
 ${btn('run','','play','wh-run','播放')}
 </div></div>
 <div class="wh-ticks" role="group" aria-label="十二拍时间轴，选择一拍开始编排">${Array.from({length:beats},(_,i)=>btn('jump'+i,'<b>'+number(i)+'</b><span></span><i></i>','','wh-tick')).join('')}</div>
 <div class="wh-palette" role="group" aria-label="选择花式">${names.map(brush).join('')}</div>
 </div>
 <dialog class="wh-guide">
 <h3>把花火写成一首曲子</h3>
 <p>点拍号，选花式，再点夜空。每拍可放四朵。选中光点，换花式、删除或拖动它。复制一拍后，点目标拍替换。</p>
 <p>「试放」只看这一拍。「播放」从头循环。「观赏」收起编排台。相机保存这一瞬的明信片。</p>
 <p>在听潮阁收藏乐曲，点曲名换伴奏。千色坞的底色会染上花火。六艺闯关能点灯，集齐九只宝匣能看专属灯会。</p>
 <p>键盘可用左右键选拍或换花式，方向键移动光点，空格放烟花，P 播放，Ctrl / ⌘ + Z 撤销。</p>
 ${btn('close','回到灯会','check','wh-run')}
 </dialog>`
 const el=q=>root.querySelector(q),button=a=>el('[data-a="'+a+'"]')
 const canvas=el('canvas'),sky=stage(canvas,s,im.lantern,callers,api.reduced)
 const marks=el('.wh-marks'),cursor=el('.wh-aim'),panel=el('.wh-lower'),guide=el('dialog')
 const ticks=[...root.querySelectorAll('.wh-tick')],brushes=[...root.querySelectorAll('.wh-brush')]
 let aim={x:.5,y:.32}
 const point=(node,p)=>{node.style.left=p.x*100+'%';node.style.top=p.y*100+'%'}
 const tie=(name,label,content)=>{const b=button(name);b.title=label;b.setAttribute('aria-label',label);b.innerHTML=content}
 const shade=p=>sky.paint(p)
 function timeline(){
  for(let i=0;i<beats;i++){
   const b=ticks[i],notes=list().filter(p=>p.i===i)
   const label=notes.map(p=>names[p.b]).join('、')
   b.title='第 '+(i+1)+' 拍 · '+(label||'空拍')
   b.setAttribute('aria-label',b.title)
   b.classList.toggle('wrote',notes.length>0)
   b.style.setProperty('--glow',notes.length?shade(notes[0]):'#849ab8')
   b.querySelector('span').textContent=notes.length?names[notes[0].b]:'＋'
   b.querySelector('i').innerHTML=notes.map(p=>'<em style="background:'+shade(p)+'"></em>').join('')
  }
 }
 function indicator(){
  for(const [i,b] of ticks.entries()){
   b.classList.toggle('current',i===index)
   b.setAttribute('aria-pressed',String(i===index))
  }
  const n=list().filter(p=>p.i===index).length
  el('.wh-title b').textContent=encore?'九匣齐辉':movie?'示范花谱':'第 '+number(index)+' 拍'
  el('.wh-title span').textContent=encore?'依照寻宝的次序绽放':copyFrom!==null?'点目标拍替换 · 再点原拍取消':movie?'点拍号，编排自己的花火':auto?'循环演奏中 · 点拍号编辑':picked?'拖动光点或选花式替换':n?n+' / '+capacity+' 朵 · 点光点编辑':'选花式，点夜空放烟花'
 }
 function markers(){
  const focus=document.activeElement?.dataset.a
  marks.innerHTML=auto||encore||movie||watch?'':edit.at(index).map((p,j)=>btn('mark'+j,'<i></i>','','wh-mark'+(p===picked?' active':''),'第 '+(j+1)+' 朵 '+names[p.b]+'，点击选中，拖动移位','style="left:'+p.x*100+'%;top:'+p.y*100+'%;--glow:'+shade(p)+'"')).join('')
  if(focus?.startsWith('mark'))button(focus)?.focus({preventScroll:true})
 }
 function tools(){
  root.classList.toggle('wh-view',watch);root.classList.toggle('wh-encore',encore)
  if(route)button('encore').innerHTML=icon('spark')+(encore?'回到灯会':'九匣齐辉')
  tie('sound',api.muted?'开启声音':'静音',icon(api.muted?'mute':'sound'))
  tie('watch',watch?'回到编排':'全屏观赏',icon(watch?'pen':'eye')+'<span>'+(watch?'编排':'观赏')+'</span>')
  tie('run',auto?'暂停':'播放',icon(auto?'pause':'play')+(auto?'暂停':'播放'))
  button('music').innerHTML=icon('music')+'<span>'+esc(instrument().name)+'</span>'
  button('music').title='更换背景曲 · '+instrument().name
  button('borrow').hidden=!movie||encore
  button('copy').setAttribute('aria-pressed',String(copyFrom!==null))
  button('copy').disabled=auto||encore||!edit.at(index).length
  button('remove').disabled=auto||encore||!edit.at(index).length
  tie('remove',picked?'删除选中花火':'清空这一拍',icon('trash')+'<span>'+(picked?'删除':'清拍')+'</span>')
  button('undo').disabled=encore||!edit.hasUndo
  button('redo').disabled=encore||!edit.hasRedo
  for(let [j,b] of brushes.entries())b.setAttribute('aria-pressed',String(j===selected))
  timeline();indicator();markers()
 }
 function burst(batch,delay=flight){for(const p of batch)sky.launch(p,delay)}
 function pause(){
  api.stop();auto=false;sky.reset();copyFrom=picked=listenAt=null
 }
 function run(){
  pause();auto=true;index=queued=played=elapsed=0
  tools()
 }
 function preview(sample=false){
  sky.reset()
  burst(list().filter(p=>p.i===index))
  listenAt=flight
  if(!sample)markers()
 }
 function goto(i){
  pause();movie=false;index=i
  if(encore||edit.at(i).length)preview(true)
  tools()
 }
 function changed(){
  picked=copyFrom=null;movie=false
  if(new Set(scores.map(o=>o.i)).size>=4&&!s.found['show/show'])api.discover('show','海面上的四拍','你把四拍声音画在了夜空里。下次来，花火还会照着你选的位置绽放。','sea')
  api.save();tools()
 }
 function frame(t){
  if(ending)return
  const dt=prev?clamp((t-prev)*.001,0,.15):.017;prev=t
  if(auto){
   const span=beat()
   const track=!state.song&&api.score?.()
   // Sync the display to the recording even when a frame stalls. The shell
   // has to leave the water just over half a second before its downbeat.
   let advance=dt
   if(track?.key==='rush'&&!track.muted){
    const beatOffset=track.position+flight-.21-elapsed-dt
    advance+=clamp(beatOffset-Math.round(beatOffset/span)*span,-.3*dt,.3*dt)
   }
   elapsed+=advance
   // Cue the rising shells ahead of time so they burst exactly on the musical beat.
   while(elapsed>=queued*span){
    const i=queued%beats,delay=flight+queued*span-elapsed+dt
    burst(list().filter(p=>p.i===i),delay)
    if(callers.length&&i%3===1)sky.launch({x:.21+.58*((i+callers.length)%5)/4,y:.43+.087*Math.sin(i*1.4),b:1,c:(i+callers.length)%5},delay)
    queued++
   }
   if(state.song&&played===0&&elapsed-dt<flight-.102&&elapsed>=flight-.102)api.play(instrument())
   while(elapsed>=flight+played*span){
    index=played%beats
    if(state.song&&played>0&&played%instrument().notes.length===0)api.play(instrument())
    played++;indicator()
   }
  }else if(listenAt!==null&&(listenAt-=dt)<=0){api.sfx('note',tune[index]);listenAt=null}
  sky.draw(dt)
  rid=requestAnimationFrame(frame)
 }
 function position(x,y){
  return {x:clamp(x,.047,.953),y:clamp(y,Math.min(.22,54/innerHeight),Math.min(.59,panel.getBoundingClientRect().top/innerHeight-.067))}
 }
 function compose(target){
  if(watch){watch=false;tools();return}
  if(encore){api.toast('点「回到灯会」，继续编排你的十二拍。');return}
  if(auto)goto(movie?0:index)
  const p={...position(target.x,target.y),i:index,b:selected,c:(scores.length+selected)%5}
  if(!edit.add(p)){api.toast('这一拍已有四朵，选中光点即可换花式或删除。');return}
  sky.launch(p);api.sfx('note',clamp(Math.round((1-p.y)*10),1,10));changed()
 }
 function choose(j){
  if(j===9&&!dragon){api.toast('游龙 · 在北海龙宫开启龙珠匣，带回真龙鳞。');return}
  selected=j
  if(j===3)api.toast(sky.custom?'星光由你走过的六艺连成':'任选两门技艺闯关成功，星空就会记住你的行迹。')
  if(auto||movie)goto(movie?0:index)
  else if(picked){
   if(picked.b!==selected){edit.update(picked,{b:selected});changed()}
   else {picked=null;tools()}
   preview()
  }else tools()
 }
 function action(k){
  if(k==='return'){api.exit();return}
  if(k==='why'){guide.showModal();return}
  if(k==='close'){guide.close();return}
  if(k==='encore'&&route){
   encore=!encore;movie=!scores.length;run();return
  }
  if(k==='watch'){
   watch=!watch
   if(watch&&!auto){
    if(!scores.length)movie=true
    run()
   }else tools()
   return
  }
  if(k==='sound'){api.toggleMute();tools();return}
  if(k==='photo'){
   const a=document.createElement('a');a.href=sky.photo();a.download='鲸海灯会.jpg';a.click();api.sfx('happy');return
  }
  if(k==='music'){
   state.song=(state.song+1)%songs.length;state.track=idFor(state.song)
   if(songs.length===1)api.toast('在听潮阁收藏一首歌，带回来为灯会伴奏。')
   else api.toast('灯会正在演奏「'+instrument().name+'」')
   api.save();run();return
  }
  if(k==='run'){
   if(auto){pause();tools()}
   else{if(!scores.length)movie=true;run()}
   return
  }
  if(k==='preview'){pause();preview();tools();return}
  if(k.startsWith('jump')){
   const i=+k.slice(4)
   if(copyFrom!==null&&edit.copy(copyFrom,i))changed()
   goto(i);return
  }
  if(encore||watch)return
  if(k==='borrow'&&movie&&edit.borrow(demo)){changed();goto(0);return}
  if(k==='copy'&&!auto&&edit.at(index).length){copyFrom=copyFrom===null?index:null;picked=null;tools();return}
  if(k==='remove'&&!auto){
   if(picked?edit.remove(picked):edit.clear(index)){sky.reset();changed()}
   return
  }
  if(k==='undo'||k==='redo'){
   if(edit[k]()){pause();changed()}
   return
  }
  if(k.startsWith('mark')){
   const p=edit.at(index)[+k.slice(4)]
   picked=p===picked?null:p;copyFrom=null
   if(picked){selected=picked.b;sky.launch(picked)}
   tools();return
  }
  if(k.startsWith('brush'))choose(+k.slice(5))
 }
 // Commit on click. Touch devices otherwise retarget the synthesized click
 // to the brand-new marker, selecting it and replacing it on the next brush tap.
 canvas.onclick=e=>{
  if(e.button!==0)return
  cursor.hidden=true
  compose({x:e.clientX/innerWidth,y:e.clientY/innerHeight})
 }
 marks.onpointerdown=e=>{
  const target=e.target.closest('button')
  if(!target||!e.isPrimary||e.button!==0)return
  const p=edit.at(index)[+target.dataset.a.slice(4)]
  drag={p,target,id:e.pointerId,x:e.clientX,y:e.clientY}
  target.setPointerCapture(e.pointerId)
 }
 marks.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5&&!drag.next)return
  drag.next=position(e.clientX/innerWidth,e.clientY/innerHeight);point(drag.target,drag.next)
 }
 marks.onpointercancel=()=>{drag=null;markers()}
 marks.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.id)return
  const {p,next}=drag;drag=null
  if(next&&edit.update(p,next)){changed();preview()}
 }
 root.onclick=e=>{
  const k=e.target.closest('button')?.dataset.a
  if(k)action(k)
 }
 canvas.onblur=()=>cursor.hidden=true
 function key(e){
  if(guide.open||e.isComposing||e.altKey)return
  const name=e.target.dataset?.a||''
  if(e.metaKey||e.ctrlKey){
   if(e.code==='KeyZ'||e.code==='KeyY'){e.preventDefault();action(e.shiftKey||e.code==='KeyY'?'redo':'undo')}
   return
  }
  if(e.key==='Escape'){
   if(watch)action('watch')
   else if(picked||copyFrom!==null){picked=copyFrom=null;tools()}
   else api.exit()
   return
  }
  if(e.code==='KeyP'&&!e.repeat&&!watch){e.preventDefault();action('run');return}
  if(e.code==='KeyV'&&!e.repeat){e.preventDefault();action('watch');return}
  if(watch)return
  if(e.code==='Delete'||e.code==='Backspace'){
   e.preventDefault()
   if(name.startsWith('mark'))picked=edit.at(index)[+name.slice(4)]
   if(!e.repeat)action('remove')
   return
  }
  if(e.key.startsWith('Arrow')){
   e.preventDefault()
   const dx=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0,dy=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0
   if(name.startsWith('mark')){
    const p=edit.at(index)[+name.slice(4)]
    if(p&&edit.update(p,position(p.x+dx*.018,p.y+dy*.018)))changed()
    return
   }
   if(dx&&name.startsWith('jump')){
    const i=(+name.slice(4)+dx+beats)%beats
    if(copyFrom===null)goto(i)
    ticks[i].focus();return
   }
   if(dx&&name.startsWith('brush')){
    const j=(+name.slice(5)+dx+names.length)%names.length
    brushes[j].focus()
    if(!picked)choose(j)
    return
   }
   canvas.focus({preventScroll:true});cursor.hidden=false
   aim=position(aim.x+.035*dx,aim.y+.035*dy);point(cursor,aim)
  }
  if((e.code==='Space'||e.code==='Enter')&&document.activeElement===canvas){
   e.preventDefault()
   if(!e.repeat)compose(aim)
  }
 }
 window.addEventListener('resize',sky.resize)
 window.addEventListener('keydown',key)
 run();frame(performance.now())
 return ()=>{ending=true;api.stop();cancelAnimationFrame(rid);window.removeEventListener('resize',sky.resize);window.removeEventListener('keydown',key)}
}
