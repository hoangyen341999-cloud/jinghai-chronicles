import {abacus,equations,courier,stepHorse,route,neighbours,range} from './curriculum-rules.js'

const trailTree=`<svg viewBox="0 0 80 72" aria-hidden="true">
 <ellipse cx="39" cy="60" rx="33" ry="8" fill="#133b35" opacity=".38"/>
 <path d="M6 59L22 40H54L75 56L49 64Z" fill="#5f8e78"/>
 <path d="M4 56Q26 46 45 59L57 51L76 57" fill="none" stroke="#8eb898" stroke-width="3"/>
 <path d="M32 37L31 60H38V33 M54 37V57H58V32" fill="#784931"/>
 <path d="M55 15L42 36L47 35L35 50H74L64 35L68 37Z" fill="#337963"/>
 <path d="M34 3L16 27L22 25L8 41L17 39L6 50L24 49L33 54L48 46L58 47L48 36L54 36L43 22L49 23Z" fill="#145347"/>
 <path d="M35 3L16 27L25 24L10 41L20 36L7 50L28 45L34 24Z" fill="#85b583"/>
 </svg>`
const charger=`<svg viewBox="0 0 88 88" aria-hidden="true">
 <defs><linearGradient id="courierGold" x2="0" y2="1"><stop stop-color="#ffedba"/><stop offset="1" stop-color="#d9843d"/></linearGradient></defs>
 <circle cx="44" cy="44" r="42" fill="#732f29" stroke="#ffdc90" stroke-width="3"/>
 <circle cx="44" cy="44" r="36" fill="#9b3a29" stroke="#d48048" stroke-width="1"/>
 <path d="M25 68Q23 37 15 33L23 34L17 24L26 25L22 16Q42 14 54 27L58 13L62 31L73 55Q70 65 61 62L44 49Q40 61 47 69Z" fill="url(#courierGold)" stroke="#55352d" stroke-width="2"/>
 <path d="M24 17Q38 25 38 48M17 25Q33 33 33 57M15 33Q28 41 29 63" fill="none" stroke="#3c2c29" stroke-width="5"/>
 <path d="M49 54L65 40M44 29L53 48L68 56" stroke="#8b4327" stroke-width="3" fill="none"/>
 <circle cx="56" cy="37" r="2.5" fill="#272a2d"/>
 </svg>`

export function relay({n,phase,field,brief,tell,play,fail,done,icon,spot}){
 const map=courier(n,phase),{size,start,finish,points,tiles,labels,supply}=map
 const history=[],initial={pos:start,at:0,energy:map.energy}
 let state=initial,hinted=-1
 const current=()=>points[state.at]??finish
 const name=()=>points[state.at]!==undefined?['取信','到驿站换马','盖印'][state.at]:'送到终点'
 const sequence=labels.concat('终')
 const iconAt=i=>i===finish?'终':i===start?'起':labels[points.indexOf(i)]
 brief(['山门接信','驿站换马','关山急递'][phase],'点相邻格或按方向键，按次序到站。每步扣格中脚力，树林绕行。')
 const cells=tiles.map((price,i)=>{
  const station=iconAt(i)
  const label=station?station+'站':price?price+' 脚力':'树林'
  return `<button type="button" data-road="${i}" aria-label="第 ${Math.floor(i/size)+1} 行 第 ${i%size+1} 列 ${label}" class="cu-cost${price} ${station?'cu-flag':''}" ${!price?'disabled':''}>
  ${!price?trailTree:station?'<span>'+station+'</span>':'<b>'+price+'</b>'}
  </button>`
 }).join('')
 field.innerHTML=`<div class="cu-route" style="--side:${size}"><div class="cu-roadbar">
 <strong></strong><div>${sequence.map(k=>'<span>'+k+'</span>').join('')}</div>
 <button type="button" data-rein aria-label="退回一步">${icon('undo')}退一步</button></div>
 <div class="cu-gridmap">${cells}<div class="cu-horse">${charger}</div></div></div>`
 const squares=[...field.querySelectorAll('[data-road]')],undo=field.querySelector('[data-rein]'),extra=spot('.cu-extra')
 const pathfinder=()=>route(map,state.pos,current())
 function update(){
  const reach=neighbours(state.pos,size)
  field.querySelector('.cu-roadbar strong').textContent='脚力 '+state.energy
  field.querySelectorAll('.cu-roadbar span').forEach((el,i)=>el.className=i===state.at?'cu-due':i<state.at?'cu-past':'')
  extra.innerHTML=`<span>下一站　${name()}${state.at===1&&supply[1]?'　+'+supply[1]+' 脚力':''}</span>`
  squares.forEach((el,i)=>{
   el.classList.toggle('cu-reach',reach.includes(i)&&!!tiles[i])
   el.classList.toggle('cu-trace',history.some(step=>step.pos===i))
   el.classList.toggle('cu-due',current()===i)
   el.classList.toggle('cu-pass',points.includes(i)&&points.indexOf(i)<state.at)
   el.classList.toggle('cu-lit',i===hinted)
  })
  field.querySelector('.cu-horse').style.transform=`translate(${state.pos%size*100}%,${Math.floor(state.pos/size)*100}%)`
  undo.disabled=!history.length
 }
 function ride(i){
  if(!neighbours(state.pos,size).includes(i)||!tiles[i]){tell('沿亮起的格子走，不能斜穿。');return}
  const next=stepHorse(map,state,i)
  if(!next){fail('脚力不够，先退一步，试试绕过费力的路。');return}
  const old=state
  history.push(old);state=next;hinted=-1;update()
  if(next.won){
   const spent=map.energy+supply.reduce((a,b)=>a+b,0)-state.energy
   done('共行 '+history.length+' 步，耗脚力 '+spent+'。'+(spent===map.optimal?'这条路已经是最省力的路线。':'本图最省脚力为 '+map.optimal+'。'))
   return
  }
  if(next.at!==old.at){
   tell(['已取信，','已换马，补足 '+supply[1]+' 脚力。','已盖印，'][old.at]+'下一步'+name()+'。','good')
   play('good')
  }else{
   play('tap')
   if(points.includes(i)||i===finish)tell('还未轮到这一站，先'+name()+'。')
   else tell('刚用去 '+tiles[i]+' 脚力。'+(tiles[i]>1?'厚土费力，看看有没有平路。':''))
  }
  if(!neighbours(state.pos,size).some(j=>tiles[j]&&tiles[j]<=state.energy)){
   fail('前路脚力不足。可以退一步，重新选路。')
  }
 }
 function rewind(){
  if(!history.length)return
  state=history.pop();hinted=-1;update();play('tap');tell('退回一步，脚力也回来了。')
 }
 field.onclick=e=>{
  const el=e.target.closest('button')
  if(el?.dataset.road!==undefined)ride(+el.dataset.road)
  if(el===undo)rewind()
 }
 update()
 tell(n<=2?'亮起的金框是目的地。沿着四周的浅色路格前进。':'每个站牌耗 1 脚力。先估算路程再起步。')
 return {hint(){
  const leg=pathfinder()
  hinted=leg.path[0];update()
  tell('金色路格是下一步。抵达这一站至少还需 '+leg.cost+' 脚力。','help')
 },key(e){
  const step={ArrowLeft:-1,ArrowRight:1,ArrowDown:size,ArrowUp:-size}[e.key]
  if(step){ride(state.pos+step);return true}
  if(e.key==='Backspace'){rewind();return true}
 },close(){field.onclick=null}}
}

export function numbers({n,phase,field,brief,tell,play,fail,done,icon}){
 const map=abacus(n,phase),{law,size,initial,answer,weights,fixed,diagonal}=map
 const cells=range(size*size),history=[],values=initial.slice()
 let selected=-1,help=[]
 const details=law==='加总'?'金钉固定。':law==='带符号相加'?'红色减号格要减去该数。':'蓝色双倍格按两倍计入。'
 brief(['调平横行','照顾纵横','两线交汇'][phase],'先后点两枚算筹交换。让'+['每行','各行各列','行、列和两条斜线'][phase]+'都达到标记的目标。',`<span>${details} 读作「现值 / 目标」。</span>`)
 const counters=cells.map(i=>{
  const weight=weights[i]
  return `<button type="button" data-counter="${i}" class="cu-stone ${weight===2?'cu-double':weight===-1?'cu-negative':''}" style="grid-row:${Math.floor(i/size)+1};grid-column:${i%size+1}" ${fixed.has(i)?'disabled':''}>
  ${fixed.has(i)?'<i></i>':''}<b></b>${weight===1?'':'<small>'+(weight===2?'×2':'−')+'</small>'}
  </button>`
 }).join('')
 field.innerHTML=`<div class="cu-numbers" style="--side:${size}">
 <div class="cu-ribbon"><i></i>${law}<i></i><button type="button" data-unswap>${icon('undo')}悔步</button></div>
 <div class="cu-matrix">${counters}${map.lines.slice(0,2*size).map((_,j)=>`<span data-sum="${j}" style="grid-row:${j<size?j+1:size+1};grid-column:${j<size?size+1:j-size+1}"></span>`).join('')}</div>
 ${diagonal?'<div class="cu-diags"><span data-sum="'+(size*2)+'"></span><span data-sum="'+(size*2+1)+'"></span></div>':''}</div>`
 const undo=field.querySelector('[data-unswap]'),slots=[...field.querySelectorAll('[data-counter]')]
 function update(){
  const total=equations(map,values)
  for(const el of field.querySelectorAll('[data-sum]')){
   const j=+el.dataset.sum,{total:value,goal,ok}=total[j]
   el.classList.toggle('cu-success',ok)
   el.innerHTML=`${j===2*size?'↘ ':j===2*size+1?'↙ ':''}<b>${value}</b> / ${goal}${ok?' ✓':''}`
  }
  slots.forEach((el,i)=>{
   el.querySelector('b').textContent=values[i]
   el.setAttribute('aria-label',('第'+(Math.floor(i/size)+1)+'行 第'+(i%size+1)+'列　')+values[i]+(weights[i]===2?' 双倍':weights[i]===-1?' 负数':''))
   el.setAttribute('aria-pressed',String(i===selected))
   el.classList.toggle('cu-lit',help.includes(i))
  })
  undo.disabled=!history.length
  return total
 }
 function swap(a,b){[values[a],values[b]]=[values[b],values[a]]}
 function place(i){
  if(fixed.has(i))return
  help=[]
  if(selected===i||selected<0){
   selected=i===selected?-1:i;play('tap')
   tell(selected<0?'已放下。':'选中了 '+values[i]+'。与哪一枚交换？')
   update();return
  }
  const a=selected
  selected=-1
  history.push([a,i]);swap(a,i)
  const totals=update(),right=totals.filter(t=>t.ok).length
  if(right===totals.length){
   done('用 '+history.length+' 次交换让 '+totals.length+' 条线同时相合。'+(n===10&&diagonal?'每条线的和都是三十四。':''));return
  }
  if(history.length%12===0)tell('可以退一步，或找找哪条线的差最小。','help')
  else{
   play('note',right%6)
   tell('已合 '+right+' / '+totals.length+' 条。'+(right<totals.length?'绿色是已达成的目标。':''),right?'good':'')
  }
 }
 field.onclick=e=>{
  const btn=e.target.closest('button')
  if(btn===undo&&history.length){swap(...history.pop());selected=-1;help=[];update();play('tap');tell('还原了上一次交换。');return}
  if(btn?.dataset.counter!==undefined)place(+btn.dataset.counter)
 }
 const start=update().find(t=>!t.ok)
 tell('先看一条未亮的线。现值 '+start.total+'，还要'+(start.total>start.goal?'减少 ':'增加 ')+Math.abs(start.goal-start.total)+'。')
 return {hint(){
  const i=cells.find(i=>values[i]!==answer[i]),j=values.indexOf(answer[i])
  help=[i,j];selected=-1;update()
  tell('一种走法是交换 '+values[i]+' 和 '+values[j]+'。金框已标出。','help')
 },close(){field.onclick=null}}
}
