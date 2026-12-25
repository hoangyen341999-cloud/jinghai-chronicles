import {maskFor} from './muse-orchestra.js'
import {tempos} from './muse-score.js'
import {chapters,banquet,condition,relation,gifts,wishes,tune} from './curriculum-rules.js'

import {castList} from './cast.js'
import {castThumb} from './cast-images.js'
const guests=new Map(castList.filter(q=>q.code.startsWith('B')).map(q=>[q.name,q.id]))
const portrait=name=>'<img class="cu-guest-pic" draggable="false" src="'+castThumb(guests.get(name))+'" alt="">'

const scenario=[
 '水榭开门，先为年长的来客留出从容的步子。','春雨忽至，先把淋雨的客人迎进廊下。','有人翻山越岭而来，也有人从村口走来。',
 '石桥有些滑，让携杖的人走在前面。','孩子们要上台献诗，给他们时间准备。','乐工要提前调弦，让他们先入席。',
 '花枝怕晒，先让捧花的来客去荫凉处。','点灯人还要回去巡夜，先请他们进院。','山道崎岖，让携杖的人早些落座。','船刚靠岸，先迎接归航的旅人。'
]
export function hospitality(ctx){
 const {field,n,phase,brief,tell,play,fail,done}=ctx,b=banquet(n)
 const {people,names,ages,first,tag,greeting,priority,initial,answer,clues,likes,presents,giftOrder}=b
 let arrivals=[],seats=phase===2?answer.slice():phase===1?initial.slice():people.slice(),selected=-1,assigned=people.map(()=>-1),moves=0
 const guest=(k,j)=>{
  const entered=arrivals.includes(k),item=assigned[k],on=selected===k
  const info=!phase?(entered?'已迎入':ages[k]+' 岁'):(phase===1?'第 '+(j+1)+' 席':item!==-1?'已赠'+gifts[item]:likes[k].map(g=>gifts[g]).join('·'))
  return `<button type="button" data-person="${k}" aria-pressed="${on}" class="cu-guest ${entered||item!==-1?'cu-served':''}" ${entered?'disabled':''}>
  ${portrait(names[k])}<b>${names[k]}</b><small>${info}</small>
  ${!phase&&first.includes(k)?'<i>'+tag+'</i>':''}</button>`
 }
 if(!phase){
  brief('让谁先入席？',greeting)
  tell(scenario[n-1])
 }else if(phase===1){
  brief('为来客排席','座次从左到右。依次点两人交换，满足全部约定。')
  tell('先找确定的位置。相邻的两位也可以左右换位。')
 }else{
  brief('一份心意','每人想要的礼物写在名下。先点人，再点礼物，每样只有一份。')
  tell('先照顾选择最少的人。已送出的礼物也能重新分配。')
 }
 function render(){
  const statuses=clues.map(c=>relation(c,seats))
  const line=!phase?`<div class="cu-placecards">${people.map((_,i)=>'<span class="'+(i===arrivals.length?'cu-due':'')+'">'+(names[arrivals[i]]||'第'+(i+1)+'位')+'</span>').join('')}</div>`:phase===1?
   `<div class="cu-rules">${clues.map((c,i)=>`<span class="${statuses[i]?'cu-fitted':''}">${statuses[i]?'✓':'◇'} ${condition(c,names)}</span>`).join('')}</div>`:
   `<div class="cu-presents">${giftOrder.map(k=>`<button type="button" data-present="${k}" title="${wishes[k]}" class="${assigned.includes(k)?'cu-given':''}"><b>${gifts[k]}</b><small>${names[assigned.indexOf(k)]||'待赠'}</small></button>`).join('')}</div>`
  const progress=!phase?arrivals.length+' / '+people.length+' 位':phase===1?statuses.filter(Boolean).length+' / '+statuses.length+' 条':assigned.filter(k=>k!==-1).length+' / '+people.length+' 份'
  field.innerHTML=`<div class="cu-feast" style="--guests:${people.length}">
  <div class="cu-ribbon"><i></i>${['水榭迎宾','席次约定','各有所好'][phase]}<i></i><small>${progress}</small></div>
  <div class="cu-visitors">${seats.map(guest).join('')}</div>
  <div class="cu-table">${line}</div></div>`
 }
 field.onclick=e=>{
  const el=e.target.closest('button')
  if(!el||el.disabled)return
  const oldFocus=el.dataset.person
  if(oldFocus!==undefined){
   const k=+oldFocus
   if(!phase){
    const expected=priority.find(i=>!arrivals.includes(i))
    if(first.includes(k)!==first.includes(expected)||ages[k]!==ages[expected]){
     const pending=expected
     fail(first.includes(pending)&&!first.includes(k)?'还有「'+tag+'」的宾客在等候。':'再比较一下这一组来客的年岁。')
     return
    }
    arrivals.push(k);play('note',arrivals.length)
    tell('已迎入'+names[k]+'，还有 '+(people.length-arrivals.length)+' 位。','good')
   }else if(phase===1&&selected!==-1&&selected!==k){
    const x=seats.indexOf(selected),y=seats.indexOf(k)
    ;[seats[x],seats[y]]=[seats[y],seats[x]];selected=-1;moves++
    const left=clues.find(c=>!relation(c,seats))
    tell(left?'再看看「'+condition(left,names)+'」。':'宾客各得其所。')
    play('tap')
   }else{
    selected=selected===k?-1:k;play('tap')
    tell(selected===-1?'已放下。':phase===1?names[k]+'已选好，与谁换座？':names[k]+'想要'+likes[k].map(h=>wishes[h]).join('，或')+'。')
   }
  }else if(el.dataset.present!==undefined){
   const v=+el.dataset.present
   if(selected<0){tell('先点想送礼的来客。');return}
   if(!likes[selected].includes(v)){fail(names[selected]+'更想要'+likes[selected].map(k=>gifts[k]).join('或')+'。');return}
   const previous=assigned.indexOf(v)
   if(previous!==-1)assigned[previous]=-1
   assigned[selected]=v;play('note',v)
   tell(names[selected]+'收下了'+gifts[v]+'。'+(previous>=0&&previous!==selected?'还要给'+names[previous]+'准备一份。':''),'good')
   selected=-1
  }
  render()
  if(e.detail===0)(field.querySelector(`[data-person="${selected}"]`)||field.querySelector('.cu-guest:not(:disabled)'))?.focus({preventScroll:true})
  if(!phase&&arrivals.length===people.length)done('依约迎入 '+people.length+' 位来客。长幼之外，也要看见眼前的急需。')
  if(phase===1&&clues.every(c=>relation(c,seats)))done('换座 '+moves+' 次，照顾了 '+clues.length+' 条席次约定。')
  if(phase===2&&assigned.every(k=>k!==-1))done('席上 '+people.length+' 位朋友，都收到了称心的礼物。')
 }
 render()
 return {hint(){
  if(!phase)tell('先迎入'+names[priority.find(i=>!arrivals.includes(i))]+'。','help')
  else if(phase===1){
   const j=seats.findIndex((k,i)=>answer[i]!==k)
   tell('把'+names[answer[j]]+'换到第 '+(j+1)+' 席。','help')
  }else{
   const j=assigned.findIndex((k,i)=>k!==presents[i])
   tell('先把'+gifts[presents[j]]+'送给'+names[j]+'。','help')
  }
 },close(){field.onclick=null}}
}

export function recital(ctx){
 const {field,n,phase,brief,tell,play,done,fail}=ctx
 const {tones,goal,notes,guide,beat}=tune(n,phase),keys='ASDFGHJ'
 const instrument=n%2?'note':'bayTone',unit=Math.max(345,Math.floor(38500/beat))
 const phrase=notes.map(k=>tones[k]).join(' ')
 const answer=goal.slice()
 const outro=[]
 let at=0,queued=[],playing=false,glow,finished=false
 const lesson=[
  ['谱上初声','从左到右照谱拨弦。弦位越靠右，声音越高。'],
  ['听风记音','听示范或看亮起的琴弦。轮到你时，按同样顺序回答。'],
  ['把乐句变个样',guide+' 最后自由添两音收尾。']
 ]
 brief(...lesson[phase])
 field.innerHTML=`<div class="cu-harp">
 <div class="cu-ribbon"><i></i>${n%2?'海上筝':'钟磬和鸣'}<i></i><button data-demonstrate type="button"></button></div>
 <div class="cu-melody"></div>
 <div class="cu-tones">${tones.map((s,i)=>`<button type="button" data-note="${i}" aria-label="第${i+1}弦 ${s}"><em>${i+1}</em><i></i><b>${s}</b><small>${keys[i]}</small></button>`).join('')}</div></div>`
 const button=field.querySelector('[data-demonstrate]'),line=field.querySelector('.cu-melody')
 function paint(show=-1){
  button.textContent=playing?'停下示范':phase===2?'听原句':'听示范'
  const hidden=phase!==0
  line.innerHTML=`${phase===2?'<small>原句　'+phrase+'</small>':''}<div>${answer.map((v,i)=>{
   const text=i<at||!hidden||show===i?tones[v]:'·'
   return `<span class="${i<at?'cu-on':(playing?show:at)===i?'cu-current':''}">${text}</span>`
  }).join('')}${phase===2?[0,1].map(i=>`<span class="cu-free ${outro[i]!=null?'cu-on':at===goal.length&&outro.length===i?'cu-current':''}">${tones[outro[i]]||'+'}</span>`).join(''):''}</div>`
 }
 function glowKey(k){
  clearTimeout(glow)
  field.querySelectorAll('[data-note]').forEach(el=>el.classList.toggle('cu-pluck',+el.dataset.note===k))
  play(instrument,k)
  glow=setTimeout(()=>field.querySelector('.cu-pluck')?.classList.remove('cu-pluck'),Math.min(unit-40,280))
 }
 function stop(){
  queued.forEach(t=>clearTimeout(t));queued=[];playing=false
 }
 function demo(){
  if(playing){stop();paint();tell('轮到你了。');return}
  if(finished)return
  playing=true;paint()
  tell('跟着琴弦上的金光听一听。可以随时停下。')
  notes.forEach((k,i)=>queued.push(setTimeout(()=>{glowKey(k);paint(phase===2?-1:i)},i*unit)))
  queued.push(setTimeout(()=>{stop();paint();tell('轮到你了，从第 '+(at+1)+' 音开始。')},unit*notes.length))
 }
 function pluck(k){
  if(finished)return
  if(playing)stop()
  glowKey(k)
  if(at>=answer.length)outro.push(k)
  else if(k!==answer[at]){
   fail('第 '+(at+1)+' 音，试试再往'+(k>goal[at]?'左':'右')+'拨。');paint();return
  }else at++
  paint()
  if(at===answer.length){
   if(phase===2&&outro.length<2){tell('变奏已成。再选 '+(2-outro.length)+' 个喜欢的音。','good');return}
   finished=true
   if(!phase){done('你弹完了 '+answer.length+' 个音。下一幕，试着把谱留在耳朵里。');return}
   if(phase===1){done('凭记忆奏回 '+answer.length+' 个音。把几个音听成一句，就更容易记住。');return}
   tell('变奏回放 · 聆听你留下的尾音。','good')
   const whole=answer.concat(outro)
   const finish=()=>done('你的变奏共 '+whole.length+' 音，以「'+outro.map(k=>tones[k]).join('、')+'」作结。')
   button.textContent='收卷';button.onclick=()=>{stop();finish()}
   whole.forEach((v,i)=>queued.push(setTimeout(()=>glowKey(v),310+i*182)))
   queued.push(setTimeout(finish,420+whole.length*182))
  }else tell('已合上 '+at+' 音，继续。','good')
 }
 button.onclick=demo
 field.onclick=e=>{const key=e.target.closest('[data-note]');if(key)pluck(+key.dataset.note)}
 paint()
 if(phase===1)demo()
 else tell(phase===2?'原句在上，答句在下。数字是弦位。':'可以直接拨弦，或用键盘 A S D F G H J。')
 function collect(){
  const api=ctx.api,p=api.progress
  const songs=Array.isArray(p.saved)?p.saved:[]
  const notes=Array(16).fill(0),phrase=answer.concat(outro)
  phrase.forEach((k,i)=>{notes[Math.round(i*14/(phrase.length-1))]=maskFor(n%2?0:3,k)})
  const name='十曲 · '+chapters.music[n-1]+' · '+outro.map(k=>tones[k]).join('')
  if(songs.some(s=>s?.name===name&&s.notes?.join?.()===notes.join()))return {message:'曲册里已经有这一句。'}
  if(songs.length>=24)return {error:true,message:'曲册已有 24 首了，请先在听潮阁腾出空位。'}
  const closest=tempos.reduce((a,b)=>Math.abs(a-beat)<Math.abs(b-beat)?a:b)
  const before=p.saved
  p.saved=[{beat:closest,notes,duet:false,color:api.color,name},...songs]
  if(api.save({inline:true})===false){p.saved=before;return {error:true,message:'本机写入失败，原曲册保持不变。'}}
  return {message:'已收进曲册。在听潮阁可续编，也能带去鲸海灯会。'}
 }
 return {collectLabel:'把变奏收进曲册',collect:phase===2?collect:null,hint(){
  if(finished)return false
  if(playing)stop()
  paint()
  tell(at<goal.length?'下一音是「'+tones[goal[at]]+'」，拨第 '+(goal[at]+1)+' 弦。':'挑两个你喜欢的音。','help')
 },key(e){
  const k=keys.indexOf(e.key.toUpperCase())
  if(k===-1||e.key.length!==1)return false
  if(!e.repeat)pluck(k)
  return true
 },close(){stop();clearTimeout(glow);field.onclick=null}}
}
