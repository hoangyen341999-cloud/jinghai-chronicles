import {roster} from './cast-data.js'
import {random,clamp} from './atlas.js'
import {repertoire,names as tones} from './muse-score.js'

// One entry is a complete three-act expedition. The site ids are shared with
// the free practices, while all checkpoints are isolated under .curriculum.
export const arts={
 li:['乾','礼','水榭开筵','迎客、排席、赠礼，让每个人都觉得自在。','haven',['迎宾','分席','赠礼']],
 music:['坤','乐','潮声十曲','学一句，听一句，再把它变成自己的回答。','lantern',['依谱','听记','变奏']],
 archery:['震','射','穿云逐风','看旗读风，算准落差，在靶心相遇。','celestialridge',['试射','换风','逐影']],
 ward:['巽','御','驿路千山','策马接信，调配脚力，把牵挂送到远方。','horsepost',['接信','换马','急递']],
 shu:['离','书','落笔生花','从甲骨到毛体，换十种写法，临字、辨帖、集印。','cape',['读帖','临写','成章']],
 math:['坎','数','星垣算阵','调换算筹，让纵横的数目彼此照应。','constellation',['横观','纵横','合阵']]
}
export const chapters={
 li:'松亭初会 细雨借伞 客从远来 携杖过桥 童子迎春 合奏之前 花朝雅集 星夜借宿 石窟听泉 千帆归宴'.split(' '),
 music:repertoire(360).map(t=>t.name),
 archery:'晨雾初开 杏花微雨 山谷回声 潮起东风 雪原一线 云舟试箭 逆风过岭 双燕穿林 关山飞雪 一矢惊澜'.split(' '),
 ward:'石桥家书 溪畔送茶 云间药囊 轻骑入林 山雨欲来 梅岭寻驿 千骑卷尘 寒谷新灯 夜渡急报 飞蹄千里'.split(' '),
 shu:'一二三 上中下 人大小 口田回 山川水 日月明 木林森 王玉主 天地人 云雨雪'.split(' '),
 math:'珠落平湖 分水两岸 山上有山 双星相望 巧移算筹 奇偶相生 错落有致 九星同辉 江河纵横 万象归一'.split(' ')
}
export const artIds=Object.keys(arts)
export const numerals=[...'一二三四五六七八九十']
export const range=n=>Array.from({length:n},(_,i)=>i)
export function shuffled(values,rnd){
 const copy=values.slice()
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(rnd()*(i+1)),v=copy[i];copy[i]=copy[j];copy[j]=v
 }
 return copy
}
const int=(v,end=99999)=>Number.isSafeInteger(v)?clamp(v,0,end):0
export function records(progress){
 const src=progress?.curriculum
 return range(10).map(i=>{
  const obj=src?.[i+1],step=int(obj?.step,2)
  return {stars:int(obj?.stars,3),score:int(obj?.score,1000),runs:int(obj?.runs),step,
   errors:step?int(obj.errors):0,helps:step?int(obj.helps):0}
 })
}
export function courseProgress(s,id){
 const pages=(id?[id]:artIds).flatMap(key=>records(s?.modes?.[key]))
 const cleared=pages.filter(p=>p.stars).length,stars=pages.reduce((total,p)=>total+p.stars,0)
 const pending=pages.findIndex(p=>p.step),fresh=pages.findIndex(p=>!p.stars)
 const next=1+Math.max(0,pending>=0?pending:fresh>=0?fresh:pages.findIndex(p=>p.stars<3))%10
 return {cleared,stars,total:pages.length,next}
}
export function checkpoint(progress,n,draft){
 const all=records(progress)
 all[n-1]={...all[n-1],step:draft.step,errors:draft.errors,helps:draft.helps}
 progress.curriculum=Object.fromEntries(all.map((q,i)=>[i+1,q]).filter(([,q])=>q.stars||q.step))
}
export function finishRecord(progress,n,draft){
 const best=records(progress)[n-1]
 const score=Math.max(350,1000-draft.errors*28-draft.helps*65)
 const stars=score>=920?3:score>=745?2:1
 checkpoint(progress,n,{step:0,errors:0,helps:0})
 progress.curriculum[n]={stars:Math.max(stars,best.stars),score:Math.max(score,best.score),runs:best.runs+1}
 return {score,stars,best:score>best.score}
}

// Hospitality. The first act uses a stable ordering with rotating priorities.
// The second act deduces one seating plan from independent relations. The
// third gives each guest a choice of gifts; scarce options force a matching.
const agesByName=new Map(roster.filter(([code])=>code.startsWith('B')).map(([,name,,age])=>[name,parseInt(age)]))
const invitees=[...agesByName.keys()]
export const gifts=['伞','灯','琴','茶','书','花']
export const wishes=['返程避雨','照亮夜路','月下合奏','温一盏茶','窗前夜读','点缀新居']
const reasons=['远道','淋雨','远道','携杖','幼学','调弦','携花','点灯','携杖','归航']
function permutations(list){
 if(list.length===1)return [list]
 return list.flatMap(a=>permutations(list.filter(b=>a!==b)).map(r=>[a,...r]))
}
const allOrders={}
export function relation(clue,row){
 const [kind,a,b]=clue,x=row.indexOf(a),y=row.indexOf(b)
 return [x===b,x+1===y,x<y,Math.abs(x-y)===1,Math.abs(x-y)===2,x===0||x===row.length-1][kind]
}
export function condition(clue,names){
 const [kind,a,b]=clue,l=names[a],r=names[b]
 return [l+'坐第'+(b+1)+'席',l+'紧挨在'+r+'左边',l+'在'+r+'左边',l+'与'+r+'相邻',l+'与'+r+'隔一席',l+'坐在一端'][kind]
}
export function banquet(n){
 const rand=random(n*75337),count=n<=3?4:n<=7?5:6,people=range(count)
 const names=shuffled(invitees,rand).slice(0,count)
 // Consume the former age draw so seating clues and gift choices keep their original seed.
 for(let j=0;j<5+count;j++)rand()
 const ages=names.map(k=>agesByName.get(k))
 const first=n===1?[]:shuffled(people,rand).slice(0,1+n%3)
 const older=![3,5,7,9].includes(n),tag=reasons[n-1]
 const priority=people.slice().sort((a,b)=>Number(first.includes(b))-Number(first.includes(a))+(older?1:-1)*(ages[b]-ages[a])/100)
 const greeting=(first.length?'先请「'+tag+'」来客，再请其余人。每组':'')+(older?'从年长到年少':'从年少到年长')+'依次点选。'+(new Set(ages).size<ages.length?'同组同龄可任选。':'')
 const answer=shuffled(people,rand)
 const options=[]
 for(let i=0;i<count;i++){
  if(n<=4)options.push([0,answer[i],i])
  if(!i||i===count-1)options.push([5,answer[i],0])
  if(i+1<count)for(const j of [1,3])options.push([j,answer[i],answer[i+1]])
  if(i+2<count)options.push([4,answer[i],answer[i+2]])
  for(let j=i+1;j<count;j++)options.push([2,answer[i],answer[j]])
 }
 let possible=allOrders[count]??=permutations(people)
 const clues=[]
 for(const clue of shuffled(options,rand)){
  const subset=possible.filter(line=>relation(clue,line))
  if(subset.length>=possible.length||(!subset.length))continue
  if(n<=3&&clues.length===0&&clue[0]!==0)continue
  clues.push(clue);possible=subset
  if(possible.length===1)break
 }
 // If the first beginner clue was late in the shuffle, add a final anchor.
 for(let i=0;possible.length>1;i++){
  const anchor=[0,answer[i],i],subset=possible.filter(row=>relation(anchor,row))
  if(subset.length<possible.length){clues.push(anchor);possible=subset}
 }
 for(let i=clues.length-1;i>=0;i--){
  if(allOrders[count].filter(row=>clues.every((q,j)=>i===j||relation(q,row))).length===1)clues.splice(i,1)
 }
 const initial=shuffled(answer,rand)
 if(answer.filter((k,i)=>initial[i]===k).length>count-3)initial.push(initial.shift())
 const presents=shuffled(range(6),rand).slice(0,count),order=shuffled(people,rand)
 const likes=people.map(i=>{
  const others=order.slice(0,order.indexOf(i))
  const acceptable=shuffled(others,rand).slice(0,n>6?2:1)
  return shuffled([i,...acceptable].map(k=>presents[k]),rand)
 })
 return {names,ages,people,first,tag,priority,greeting,answer,clues,initial,presents,likes,giftOrder:shuffled(presents,rand)}
}

// Melody. Variation is expressed as operations on a seven-string degree map.
const variations=['倒过来弹','移高一弦','第一音移到句尾','移低一弦','每两音交换先后','从高到低翻转音位','倒序后移高一弦','每三音反过来弹','翻转音位后倒序','每两音交换，再移高一弦']
export function tune(n,stage){
 const {phrase,beat}=repertoire(360)[n-1]
 const pitches=[...phrase].filter(k=>k!=='.').map(Number)
 const length=stage===0?5+Math.ceil(n*.66):stage===1?3+Math.ceil(n*.5):4+Math.floor(n*.5)
 const notes=range(length).map(i=>pitches[(i+stage*4)%pitches.length])
 const reverse=a=>a.slice().reverse(),invert=a=>a.map(k=>6-k),up=a=>a.map(k=>k+1)
 const blocks=(a,len)=>{
  const changed=[]
  for(let i=0;i<a.length;i+=len)changed.push(...a.slice(i,i+len).reverse())
  return changed
 }
 let goal=notes,guide=''
 if(stage===2){
  if([2,7,10].includes(n))for(let i=0;i<length;i++)notes[i]=Math.min(5,notes[i])
  if(n===4)for(let i=0;i<length;i++)notes[i]=Math.max(1,notes[i])
  goal=[reverse(notes),up(notes),notes.slice(1).concat(notes[0]),notes.map(k=>k-1),blocks(notes,2),invert(notes),up(reverse(notes)),blocks(notes,3),reverse(invert(notes)),up(blocks(notes,2))][n-1]
  guide=variations[n-1]+'。'+([6,9].includes(n)?'第一弦对第七弦，第四弦不动。':(n===5||n===10)?'单出的末音略过交换。':'')
 }
 return {notes,goal,guide,beat,tones}
}

// Archery. Board units are independent of pixels, including shot flight time.
export function volleys(n,stage){
 return range(2+Math.floor((n+1)/4)+Number(stage===2)).map(i=>{
  const r=random(n*47923+stage*7813+i*4121)
  const span=stage===2?32+4*n:stage===1&&n>=5?30:0
  const wind=(n===1&&!stage?0:1)*(r()>.5?1:-1)*(8+Math.floor(r()*(n*3+11))+stage*6)
  const drop=n===1&&!stage?0:Math.floor(9+r()*(12+n*2)+stage*4)
  return {wind,drop,cx:184+Math.round(r()*352),cy:140+Math.round(r()*127),span,tilt:stage===2?[0,0,17,12,18,25,22,29,26,30][n-1]:0,
   path:n-1,
   speed:.66+n*.085,flight:.38+n*.019+stage*.038,radius:55-n*1.65-stage*3}
 })
}
export function targetAt(q,t){
 const a=t*q.speed,s=Math.sin(a),c=Math.cos(a),double=Math.sin(2*a)
 const dx=[s,-s,s,s,s,c,double,s,s,(s+.33*Math.sin(3*a))*.83][q.path]
 const dy=[0,0,s,-s,c,double,s,double,Math.cos(2*a),Math.sin(3*a)][q.path]
 return {x:q.cx+dx*q.span,y:q.cy+dy*q.tilt}
}
export function aimPoint(q,t){
 const {x,y}=targetAt(q,t+q.flight)
 return {x:x-q.wind,y:y-q.drop}
}
export function shot(q,t,aim){
 const centre=targetAt(q,t+q.flight)
 const x=aim.x+q.wind,y=aim.y+q.drop,distance=Math.hypot(centre.x-x,centre.y-y)
 return {x,y,centre,distance,hit:distance<=q.radius,bull:distance<=q.radius*.32}
}

// Courier. A route has an ordered set of errands. Search accounts for the
// next errand as well as the square, so visiting a station twice is legal.
export function neighbours(a,size){
 const x=a%size,y=Math.floor(a/size),out=[]
 if(x>0)out.push(a-1)
 if(x<size-1)out.push(a+1)
 if(y>0)out.push(a-size)
 if(y<size-1)out.push(a+size)
 return out
}
export function stepHorse(map,state,to){
 const {size,points,tiles,finish}=map
 if(!neighbours(state.pos,size).includes(to)||!tiles[to])return null
 const cost=tiles[to]
 if(state.energy<cost)return null
 const stop=to===points[state.at],at=state.at+Number(stop)
 const energy=state.energy-cost+(stop?map.supply[state.at]:0)
 return {pos:to,at,energy,won:at===points.length&&to===finish}
}
export function route(map,pos,next){
 const {size,tiles}=map
 const open=[{pos,cost:0,path:[]}],seen=new Set()
 while(open.length){
  open.sort((a,b)=>a.cost-b.cost)
  const e=open.shift()
  if(e.pos===next)return e
  if(seen.has(e.pos))continue
  seen.add(e.pos)
  for(const v of neighbours(e.pos,size)){
   if(!tiles[v]||seen.has(v))continue
   open.push({pos:v,cost:e.cost+tiles[v],path:e.path.concat(v)})
  }
 }
 return null
}
export function courier(n,stage){
 const rand=random(n*81311+stage*37111),size=4+Number(n>2)+Number(n>6)+Number(stage===2&&n>8)
 const start=size*(size-1),finish=size-1,cells=range(size*size)
 const count=1+Number(stage>0)+Number(stage===2&&n>3)
 for(let attempt=0;attempt<300;attempt++){
  const available=cells.filter(i=>Math.abs(i%size-start%size)+Math.abs(Math.floor(i/size)-Math.floor(start/size))>=2&&Math.abs(i%size-finish%size)+Math.floor(i/size)>=2)
  const points=shuffled(available,rand).slice(0,count)
  const tiles=cells.map(i=>{
   if([start,finish,...points].includes(i))return 1
   const q=rand()
   return q<.17?0:(n>1||stage>0)&&q>.66?(q>.89&&n>5?3:2):1
  })
  const map={size,start,finish,tiles,points}
  const sequence=[start,...points,finish]
  const legs=sequence.slice(1).map((to,i)=>route(map,sequence[i],to))
  if(legs.some(l=>!l||l.path.length<2))continue
  const optimal=legs.reduce((s,x)=>s+x.cost,0),supply=points.map((v,i)=>i===1?Math.min(5,legs[i+1].cost):0)
  const bonus=n<4?5-stage:n<7?3-stage:2-stage
  return {...map,supply,optimal,labels:['信','驿','印'].slice(0,count),energy:optimal+bonus-supply.reduce((a,b)=>a+b,0)}
 }
 throw Error('不可通行的驿道')
}

// Number boards. Targets are derived from one arrangement. Other correct
// arrangements are equally valid. Some counters stay pinned as landmarks.
export const laws=['加总','加总','带符号相加','按倍数相加','带符号相加','按倍数相加','加总','带符号相加','按倍数相加','加总']
export function equations(map,values){
 const {size,weights,lines,goals}=map
 return lines.map((line,i)=>{
  const total=line.reduce((s,k)=>s+values[k]*weights[k],0)
  return {line,total,goal:goals?.[i]??total,ok:total===goals?.[i]}
 })
}
export function abacus(n,stage){
 const rand=random(741541+n*9811+stage*3203),size=(n>=7&&stage===2||n>=9)?4:3
 const cells=range(size*size),law=laws[n-1]
 const rows=range(size).map(i=>range(size).map(j=>i*size+j))
 const cols=range(size).map(i=>rows.map(row=>row[i]))
 const lines=rows.concat(stage?cols:[]),diagonal=stage===2
 if(diagonal)lines.push(range(size).map(i=>i*(size+1)),range(size).map(i=>(i+1)*(size-1)))
 const weights=cells.map(i=>law==='加总'?1:Math.floor(i/size)===i%size||rand()<.32?law==='带符号相加'?-1:2:1)
 const answer=n===10&&stage===2?[16,2,3,13,5,11,10,8,9,7,6,12,4,14,15,1]:shuffled(cells.map(i=>i+1),rand)
 const fixed=new Set(shuffled(cells,rand).slice(0,n<=2?4-stage:n<7?2:stage===0?2:1))
 const map={size,weights,lines,law,answer,fixed,diagonal}
 map.goals=equations(map,answer).map(row=>row.total)
 const movable=cells.filter(c=>!fixed.has(c))
 const swaps=Math.min(2+stage+Math.floor((n-1)/3),Math.floor(movable.length/2))
 for(;;){
  const initial=answer.slice(),order=shuffled(movable,rand)
  for(let i=0;i<swaps;i++){
   const a=order[i*2],b=order[i*2+1]
   ;[initial[a],initial[b]]=[initial[b],initial[a]]
  }
  if(equations(map,initial).filter(r=>!r.ok).length>=2)return {...map,initial}
 }
}

// One star qualifies a chapter. Free practice and repeated runs never stack.
export const revealCount=8
export const signsRevealed=state=>courseProgress(state).cleared>=revealCount
export function revealHint(state){
 const cleared=courseProgress(state).cleared
 return cleared>=revealCount?'太极台已显 · 点舆图中央听八方':'通过任意八个不同的六艺关卡，唤醒广场石刻。已过 '+cleared+' / '+revealCount+' 关。'
}
