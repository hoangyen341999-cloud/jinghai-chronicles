import {clamp} from './atlas.js'
export const day=1440
export const cuts=[0,30,64,84,134,150]
export const havens={
 sword:{x:-92,z:-63,r:34,name:'照雪剑阁',sigil:'剑',tint:'#9ee3ff',help:'剑阵增伤'},
 forge:{x:34,z:83,r:28,name:'赤霄炉火',sigil:'焰',tint:'#ffb074',help:'炉火蓄意'}
}
export const other=id=>id==='sword'?'forge':'sword'
const spot=id=>Object.hasOwn(havens,id)?id:''
export const residents=[
 {name:'沈雁回',job:'守桥人',place:'朱桥',sign:'照影',style:8,ink:'#498a84',x:1.58,z:27.1,y:6,view:0,
  intro:'少侠，望一眼海面。天上有三个魔影，水里却只映出了一双脚。',
  question:'若要把第一剑留给真身，你会看哪儿？',
  more:'我在桥上守了四十年。云能遮住月亮，遮不住水里的回光。',ask:'你怎么认出它的？',
  answers:['迎着最高的角出剑','看水中落脚的地方','追最亮的眼睛'],right:1,
  wrong:'它故意把光借给了假身。再想想，只有谁能让水面有脚印？',
  hit:'就是那双脚。带这面旧铜镜去长城，它能照破虚影。去听潮阁找阿弦，她听过天魔的步子。',
  after:'今早有只白猫过桥，遇到我就往后退了半步。我哪有那么凶？',gift:'铜镜照破天魔虚影'},
 {name:'阿弦',job:'听潮乐师',place:'听潮阁',sign:'听雷',style:1,ink:'#b74364',x:-27.75,z:27.6,y:4.6,view:1.48,
  intro:'刚才那阵鼓，隔一道山还听得清。它落脚之前，鼓点总会空一拍。',
  question:'你来替我接下一拍。听好，咚、咚、歇，咚、咚、歇，咚、咚……',
  more:'天魔以响声吓人，真正落爪时却悄无声息。留心鼓槌悬在半空的那一瞬。',ask:'为什么要空一拍？',
  answers:['再敲一声','敲两声','在空拍闪身'],right:2,
  wrong:'先别跟着响声跑。每两次鼓响之后，有一瞬寂静。',hit:'好身法！让这一拍空着，剑意就会回来。去找赤霄火山的铸剑师，他在等人送信。',after:'师父说，一首曲子里最要紧的，恰是听不见的那一瞬。',gift:'完美闪避凝聚剑意'},
 {name:'顾野',job:'赤霄铸剑师',place:'炉火',sign:'燃烽',style:9,ink:'#a34022',x:35.9,z:81.4,y:15,view:0,
  intro:'城上有三盏烽灯，却只剩一支火把。守军来信，说风从海上往山里吹。',
  question:'三盏灯由海向山排成一列，要借风传火，先点哪盏？',
  more:'火星会跟着风跑。点在上风口，火就能自己找到下一盏。',ask:'风会怎么吹？',
  answers:['靠海的第一盏','山脚的最后一盏','中间那盏'],right:0,
  wrong:'火星不会逆风。风从海上来，吹到哪盏才是开头？',hit:'火有了来路，人就有归处。这枚火种能让长城烽台替你凝聚剑意。剑阁还有人守着最后一页剑谱。',after:'我见过熄了三天的炉子，灰底下还温着。别急着把灰扬了。',gift:'燃起长城烽台，凝聚剑意'},
 {name:'陆照霜',job:'剑阁执剑人',place:'剑阁',sign:'归一',style:7,ink:'#5664a7',x:-90.2,z:-64.5,y:32,view:0,
  intro:'那一天，三千把剑刺向它的铠甲，剑刃尽折。只有一把没动。你可知道它等的是什么？',
  question:'镜已辨真身，鼓已知空拍，烽火已亮。最后一剑，当落何处？',
  more:'剑谱最后只画了一个圈。铠甲裂开的时候，里面有颗跳动的命核。',ask:'能看看剑谱吗？',
  answers:['先打碎虚影','破甲后合剑斩核','一直砍它的角'],right:1,
  wrong:'不和铁甲拼。它的心跳会从甲缝里露出来。',hit:'长城万剑，听你一声。待它露出命核，收拢剑意，以万剑归一收尾。',after:'我小时候怕黑，师父就让我盯住一颗星。黑得越深，它反倒越亮。',gift:'破甲后以万剑归一斩断命核'}
]
export function freshWatch(cycle=1){
 return {v:1,elapsed:0,outcome:'active',cycle,known:0,heard:0,visited:0,choice:'',last:'',revived:false,attempts:0,fallen:null}
}
const num=(n,a,b)=>Number.isFinite(n)?clamp(n,a,b):a
export function watchOf(state){
 const old=state.modes.siege
 const w=freshWatch()
 if(old?.v===1){
  w.elapsed=num(old.elapsed,0,day+150)
  w.known=Math.floor(num(old.known,0,4))
  w.visited=num(old.visited,0,15)|0;w.heard=num(old.heard,0,15)|0
  w.choice=spot(old.choice);w.last=spot(old.last)
  w.revived=old.revived===true
  if(old.outcome==='won'||old.outcome==='lost')w.outcome=old.outcome
  w.cycle=Math.floor(num(old.cycle,1,99999));w.attempts=num(old.attempts,0,9999999)|0
 }
 // A stale or incomplete imported campaign must never leave a blank, locked world.
 if(w.outcome==='lost'||w.outcome==='active'&&w.elapsed>=day+150){
  w.elapsed=day+150;w.outcome='lost'
 }
 if(old?.v===1&&old.fallen&&w.outcome!=='won')w.fallen=cleanShade(old.fallen,w.elapsed)
 if(w.revived)w.elapsed=Math.max(day+60,w.elapsed)
 if(w.outcome==='won'&&!w.revived)w.known=4
 if(w.revived||w.elapsed>=day+64)w.last=w.choice=w.last||w.choice||'sword'
 else w.last=''
 return state.modes.siege=w
}
export function answer(w,i,k){
 if(w.fallen||w.outcome!=='active'||w.known!==i||!residents[i])return false
 w.visited|=1<<i
 if(k!==residents[i].right)return false
 w.known++
 return true
}
export const age=w=>w.outcome==='won'?-day:w.revived?84+clamp((w.elapsed-day-60)/90)*66:w.elapsed-day
export const phase=w=>w.outcome==='won'?0:cuts.filter(n=>age(w)>=n).length
export const clarity=w=>w.revived?4:w.known
export const onIsland=(p,q)=>p&&Math.hypot(p.x-q.x,p.z-q.z)<=q.r
export const here=p=>Object.keys(havens).find(k=>onIsland(p,havens[k]))||''
export function shelters(w){
 const a=age(w),r={sword:34,forge:28}
 if(a>=64&&w.last){
  const fade=other(w.last)
  r[fade]*=clamp(1-(a-64)/20)
  r[w.last]*=clamp(1-(a-134)/16)
 }
 return r
}
export const radius=a=>a<0?10000:a<30?184-112*a/30:Math.max(-7,72-79*(a-30)/34)
export function exists(w,p){
 if(!p||age(w)<0)return true
 if(Math.hypot(p.x,p.z)<radius(age(w)))return true
 const h=here(p)
 return !!h&&Math.hypot(p.x-havens[h].x,p.z-havens[h].z)<shelters(w)[h]
}
export function reachable(w,p){
 return exists(w,p)&&(!w.last||w.outcome==='won'||here(p)===w.last)
}
export function advanceWatch(w,dt,p){
 if(w.outcome!=='active'||!Number.isFinite(dt)||dt<=0)return
 if(w.fallen)p=w.fallen.anchor
 const at=here(p)
 if(at&&!w.last)w.choice=at
 w.elapsed=Math.min(day+150,w.elapsed+dt)
 if(age(w)>=64&&!w.last){
  const distance=i=>p?Math.hypot(p.x-havens[i].x,p.z-havens[i].z):0
  w.last=at||w.choice||(distance('forge')<distance('sword')?'forge':'sword')
  w.choice=w.last
 }
 if(age(w)>=150)w.outcome='lost'
}
export function revive(w){
 if(w.fallen||w.outcome!=='lost'||w.revived)return false
 w.outcome='active';w.elapsed=day+60;w.revived=true
 w.last=w.choice=w.last||w.choice||'sword'
 return true
}
export function defeatDemon(w){
 if(w.fallen||w.outcome!=='active'||clarity(w)<4)return false
 w.outcome='won';return true
}
export function clockText(w){
 const n=Math.ceil(Math.abs(w.elapsed<day?day-w.elapsed:day+150-w.elapsed))
 return [Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')
}

export const isShade=w=>!!w.fallen&&w.outcome==='active'
function cleanShade(s,limit){
 if(s?.v!==1)return null
 const c=s.cam||{},p=s.anchor||{}
 return {v:1,kind:['star','claw','tide','cage','rain','thunder','wheel','legion'].includes(s.kind)?s.kind:'star',
  at:num(s.at,0,limit),anchor:{x:num(p.x,-260,260),z:num(p.z,-260,260)},
  cam:{x:num(c.x,-160,160),y:num(c.y,1,145),z:num(c.z,-180,148),
   yaw:num(c.yaw,-Math.PI,Math.PI),pitch:num(c.pitch,-1.32,1.08),zoom:num(c.zoom,2.25,14)}}
}
export function fallen(w,kind,p){
 if(w.outcome!=='active'||w.fallen)return false
 const island=here(p),line=w.last||island||w.choice
 const start=age(w)>=0&&line?havens[line]:null
 const cam=start?{x:start.x,y:start===havens.sword?46:30,z:start.z+17,yaw:0,pitch:-.58,zoom:6}:
  {x:1.35,y:15,z:36,yaw:.08,pitch:-.26,zoom:5.2}
 if(island&&!w.last)w.choice=island
 w.fallen=cleanShade({v:1,at:w.elapsed,kind,anchor:p,cam},w.elapsed)
 return true
}

