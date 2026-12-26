import {celebrate} from './reward.js'
import {paper} from './chart.js'
import {btn} from './mark.js'
import {found} from './memory.js'
import {signsRevealed} from './curriculum-rules.js'
import {trigram} from './compass.js'

const bell=(i,v,t)=>`<button type="button" data-bell="${i}" aria-label="${'左中右'[i]}铃，现为${v+1}，目标${t+1}" class="${t===v?'accord':''}">
 <svg viewBox="0 0 92 140" aria-hidden="true">
 <path d="M46 0V33M37 25Q46 18 55 25L46 34Z" stroke="currentColor" stroke-width="2" fill="none"/>
 <path d="M36 31C17 34 19 56 16 70Q15 80 8 84L8 89Q46 103 84 89L84 84Q77 80 76 70C73 56 75 34 56 31Z" fill="url(#brass${i})" stroke="currentColor" stroke-width="1.6"/>
 <defs><linearGradient id="brass${i}" x2="1" y2=".25"><stop stop-color="#093d41"/><stop offset=".5" stop-color="${t===v?'#bd8232':'#548f82'}"/><stop offset=".9" stop-color="#183433"/></linearGradient></defs>
 <path d="M20 45Q46 52 72 45M14 78Q46 89 78 78M10 85Q46 97 82 85M46 95v28" stroke="currentColor" stroke-width="1.35" fill="none"/>
 <path d="M46 106l7 9-7 16-7-16Z" fill="#e97743"/>
 <text x="46" y="72" font-size="24" text-anchor="middle" fill="#fff7d7">${v+1}</text></svg>
 <span>${t===v?'已合':'目标 '+(t+1)}</span></button>`
// Two linked bells advance together. Addition mod 3 is reversible, so
// every position has a solution and a missed note never forces a restart.
export function strikeBells(notes,i){
 return notes.map((v,k)=>k===i||k===(i+1)%3?(v+1)%3:v)
}
export function nextBell(notes,target){
 const queue=[{notes}],seen=new Set()
 for(const a of queue){
  const key=a.notes.join('')
  if(seen.has(key))continue
  if(key===target.join(''))return a.first
  seen.add(key)
  for(let i=0;i<3;i++)queue.push({notes:strikeBells(a.notes,i),first:a.first??i})
 }
}
export function garden(host,id,s,api){
 const revealed=signsRevealed(s)
 const rhythm=id==='jie',q=trigram[id],key='garden/'+id
 let level=0,manual=matchMedia('(prefers-reduced-motion: reduce)').matches,phase=0,frame=0,ended=false
 let notes=[0,0,0],target=[2,1,1],last=performance.now()
 host.innerHTML=paper(id,`<div class="quietArt"><small>${q.dir}　·　${revealed?q.polarity+q.element+'　／　辅卦':'静心小筑'}</small>
 <h3>${revealed?(rhythm?'艮为山　·　':'兑为泽　·　'):''}${rhythm?'听竹知止':'调弦和鸣'}</h3>
 <p>${rhythm?'水滴进入金圈时，轻点「接露」。接满三滴，听一声竹响。':'点一枚铃，它和右边的铃都会升一音。最右连最左，三后回一。让三铃都与目标相合。'}</p>
 <div class="jadeStage"></div><p role="status"></p><div class="dock"></div></div>`,rhythm?'节候台':'和鸣亭','quietGarden')
 const box=host.querySelector('.quietArt'),stage=box.querySelector('.jadeStage'),dock=box.querySelector('.dock'),say=box.querySelector('[role=status]')
 const local=(k,label,active=false)=>`<button type="button" data-local="${k}" class="${active?'solid':'pearl'}">${label}</button>`
 const pos=()=>50-46*Math.cos(phase),goals=[48,78,30],radii=[13,10,8]
 function end(){
  ended=true
  const name=rhythm?'节 · 三滴清露':'和 · 沧海同声',desc=rhythm?'竹筒已满，停一停，听山风从空处穿过。':'有时只动一枚铃，就能为另一枚铃解围。'
  if(found(s,key,name,desc)){api.save();api.drawHud()}
  api.sfx('good');say.textContent=desc
  celebrate(id,name,rhythm?'接露 '+level+' / 3':'三铃相合　'+notes.map(n=>n+1).join(' · '))
  dock.innerHTML=local('again','再试一回')+btn('direct/'+(rhythm?'he':'jie'),rhythm?'去和鸣亭':'去节候台','compass','solid')+btn('back','留在此地')
 }
 function bellBoard(focus){
  stage.innerHTML='<div class="threeBells">'+notes.map((v,i)=>bell(i,v,target[i])).join('')+'</div>'
  if(focus!=null)stage.querySelectorAll('button')[focus].focus({preventScroll:true})
  say.textContent='三铃相合　'+notes.filter((v,i)=>target[i]===v).length+' / 3'
  dock.innerHTML=local('help','听提示')+local('reset','复原')+local('change','换一组')
 }
 function water(){
  stage.innerHTML=`<div class="rainPond"><div class="bamboo"><i></i><i></i><i></i></div>
    <div class="drops">${[0,1,2].map(i=>'<b class="'+(level>i?'filled':'')+'"></b>').join('')}</div>
    <div class="groove"><i style="left:${goals[level]}%;width:${radii[level]*2}%"></i><b id="springDrop"></b></div></div>`
  say.textContent='竹筒里的清露　'+level+' / 3'
  dock.innerHTML=local('slow',manual?'随风流动':'逐步接露')+(manual?local('step','走一步'):'')+local('catch','接露',true)
  update()
 }
 function update(){
  const dot=stage.querySelector('#springDrop')
  if(!dot||ended)return
  dot.style.left=pos()+'%';dot.classList.toggle('ready',Math.abs(pos()-goals[level])<=radii[level])
 }
 function tick(time){
  if(!manual&&!ended){phase+=Math.min(.075,(time-last)/1000)*(1.6+.35*level);update()}
  last=time;frame=requestAnimationFrame(tick)
 }
 function act(e){
  const b=e.target.closest('button')
  if(!b)return
  const k=b.dataset.local
  if(k==='again'){
   ended=false;phase=0;level=0
   if(rhythm)water();else change()
   return
  }
  if(ended)return
  if(k==='slow'){manual=!manual;water()}
  if(k==='step'){phase+=Math.PI/14;update()}
  if(k==='catch'){
   if(Math.abs(pos()-goals[level])>radii[level]){say.textContent='水滴还在圈外。试试逐步接露，已接住的会保留。';return}
   level++;api.sfx('note',2+level*2)
   if(level===3){stage.querySelector('.drops b:last-child').classList.add('filled');end()}
   else {phase=0;water()}
  }
  if(b.hasAttribute('data-bell')){
   const i=Number(b.dataset.bell)
   notes=strikeBells(notes,i)
   api.sfx('note',i*3+notes[i]);bellBoard(i)
   if(notes.every((v,i)=>target[i]===v)){stage.querySelectorAll('button').forEach(a=>a.disabled=true);end()}
  }
  if(k==='help'){const i=nextBell(notes,target);say.textContent='试着先敲'+('左中右'[i])+'铃，留意相邻的变化。';api.sfx('note',i*3+notes[i])}
  if(k==='reset'){notes=[0,0,0];bellBoard()}
  if(k==='change')change()
 }
 function change(){
  notes=[0,0,0];level=(level+1)%6;target=[[2,1,1],[0,1,2],[1,2,1],[1,1,2],[0,2,1],[2,2,2]][level];bellBoard()
 }
 if(rhythm){water();frame=requestAnimationFrame(tick)}else bellBoard()
 box.addEventListener('click',act)
 return ()=>{cancelAnimationFrame(frame);box.removeEventListener('click',act)}
}
