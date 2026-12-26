import {celebrate} from './reward.js'
import {paper} from './chart.js'
import {btn,icon} from './mark.js'
import {school,clamp} from './atlas.js'
import {art} from './images.js'
import {tangWriting} from './tang-writing.js'

// The inscriptions give the provenance of each activity. Exercises, melodies,
// handwriting guides and scoring are new works, not copies of old exams.
export const lessons=[
 ['鹿鸣叙齿','《新唐书》卷四十四 · 选举志上','州县试后，长吏以乡饮酒礼会众，歌《鹿鸣》，同长者叙长幼。','按年龄从长到幼迎客，点名笺安排入席。','先辨长幼，再依序相迎。这桌来宾是虚构人物。'],
 ['书院问学','朱熹《白鹿洞书院揭示》','南宋白鹿洞书院把学习分为学、问、思、辨、行。读书之后还要拿行动印证。','一座桥常被水淹。按五个步骤，安排同窗的调查。','先广读，再发问、推想、辨明，最后实践。'],
 ['珠落玉盘','白居易《琵琶行》','唐诗用急雨和私语形容不同弦声，轻响与重响能排成一段对话。','按谱弹一遍。雨用大弦，语用小弦，空拍点停。','刚才演奏的是为这间书院新写的节奏。'],
 ['梅边旁谱','姜夔《白石道人歌曲》','南宋姜夔的一些词作在词字旁记下谱字。词句与旋律，可以一道留给后来人。','听示范，再点音阶给五个字配回旋律。可重听，点提示能看音名。','本课用新词新曲和五声音名演示字旁记谱。'],
 ['步射试风','《新唐书》卷四十四 · 选举志上','唐代武举设步射、马射等项目。这里先从原地试射开始。','按住蓄力，金线进入青色带时松手。射中三个不同距离的靶。','收住手比拉满弓更重要。蓄力条为游戏设计。'],
 ['马射候机','《宋史》卷一五七 · 选举志三','宋代武学考校兼有步射、马射和策问。练习马上射箭，还要应对位置变化。','骑行会带动金线。金线进入青色带时轻点放箭，三次命中即可。','看准来回的节律，再决定出手时机。'],
 ['逐球换线','陕西历史博物馆 · 唐墓《马球图》','章怀太子墓的马球壁画里，骑者追球、疾驰或驻足。击球之前先得控好行进路线。','每次前进一排，向左、直走或向右。连续接到六枚橙球。','单骑接球是改编练习。去「长安击鞠」可练实际挥杖。'],
 ['驿路飞书','沈括《梦溪笔谈》 · 驿传','北宋沈括记下步递、马递和急脚递，也描述过朱漆金字的急递木牌。','从山门送信到码头，选一条不超过 9 刻的路。每站需换乘，图中数字是耗时。','这里用架空路线练习调度。距离和时间没有照搬宋代定额。'],
 ['唐楷立骨','欧阳询《九成宫醴泉铭》 · 1926 年影印本','先看看拓片里的白字。山的中竖最高，左边收得低，右边略抬。换一字，看看欧阳询如何分配笔画之间的空白。','选一个碑字，从朱点沿金线写到空圈，写完一字即可。','收起底模，再看自己的字和碑拓的轻重、留白。'],
 ['寒食听雨','台北故宫 · 北宋苏轼《黄州寒食诗》卷','苏轼写黄州寒食，纸上行书的大小、欹侧和轻重也能传递心情。','沿线写「雨」，注意四点的节奏。写快些笔迹会变细，写慢些会变厚。','这是用新字样体验提按的练习，没有摹复制帖。'],
 ['重表望岛','《海岛算经》首题 · 《新唐书》选举志','唐代算学课程包括《海岛算经》。用两根等高的表杆，能从岸上测出岛峰高度。','两杆高各 2 步，相距 24 步。两次退到视线恰过杆顶，分别退 4 步、8 步。先求退距差，再求岛高。','岛高等于杆高加上杆高乘杆距除以退距差。演算用了简化数据。'],
 ['开方作法图','中国国家博物馆 · 开方作法本源图','北宋贾宪的系数图经南宋杨辉《详解九章算法》流传。数列里藏着逐行生长的规律。','两边都填一，中间每个数等于肩上两数之和。依次补齐金色空位。','数一数每行的总和，会看到它恰好是上一行的两倍。']
]
const routes={A:[['B',3],['C',4]],B:[['D',5],['E',4]],C:[['D',2],['E',4]],D:[['F',3]],E:[['F',4]]}
const stations={A:'山门',B:'西亭',C:'青岚',D:'石桥',E:'松坡',F:'码头'}
const symbols=['学','问','思','辨','行']
const sequence=[
 ['孔伯 · 七十二','陆娘 · 六十','李叔 · 四十七','阿澜 · 十九'],
 ['博览地方志','请教老船工','推想水位变化','比对三年水痕','亲手标洪线']
]
const notes=[[0,0,1,1,0,2,1,0],[0,2,1,4,3]]
const tones=['宫','商','角','徵','羽']
const shower=[
 [[30,33],[172,30]],[[45,70],[40,167]],[[45,70],[163,61],[166,166],[144,156]],[[98,37],[104,153]],
 [[61,90],[79,102]],[[125,88],[145,97]],[[61,125],[78,138]],[[124,120],[144,133]]
]

export function academy(sheet,state,id,{im,save,sound,finish}){
 const done=state.modes.seminar??={},ctrl=new AbortController(),timers=[]
 let n=Number.isInteger(Number(id))&&lessons[id]?Number(id):-1,progress=0,errors=0,ended=false,help=false
 let lastTime=0,frame=0,start=0,aim=0,zone=0,holding=false,line=1,spent=0,station='A'
 const bind=(o,k,fn)=>o.addEventListener(k,fn,{signal:ctrl.signal})
 const get=q=>sheet.querySelector(q)
 const dial=(k,v,cls='')=>`<button class="disc ${cls}" data-letter="${k}">${v}</button>`
 const tone=i=>{if(n===2){if(i<2)sound.sfx('lute',i)}else sound.sfx('note',i)}
 const wait=(fn,t)=>timers.push(setTimeout(fn,t))
 function hub(){
  const count=lessons.filter((_,i)=>done[i]).length
  sheet.innerHTML=paper('academy',`<div class="annals" style="background-image:linear-gradient(90deg,#0a344bd9,#10567121),url('${art.cape}')">
   <strong>唐宋游学</strong><p>六艺十二课　·　已集 ${count} 枚印记</p>
   <small>点一页唐卷或宋卷。材料见每课题签，练习为书院新编。</small>
   <button type="button" class="saveLeaf">${icon('save')} 存游学笺</button></div>
   <div class="timesGrid">${school.map((a,j)=>`<section><h3 style="color:${a.color}">${a.sign}</h3>${[0,1].map(k=>{
    const i=j*2+k
    return btn('academy/'+i,'<b>'+(k?'宋':'唐')+'</b>'+lessons[i][0]+(done[i]?'<i>成</i>':icon('arrow')),'','seminarLine')
   }).join('')}</section>`).join('')}</div>`,'六艺 · 课藏')
  bind(get('.saveLeaf'),'click',()=>saveLeaf(im,done,state.modes.scriptSeals))
 }
 const board=()=>get('.lessonBoard')
 function message(txt){get('.lessonAnswer').textContent=txt}
 function miss(txt){errors++;message(txt);sound.sfx('tap')}
 function win(){
  if(ended)return
  ended=true;cancelAnimationFrame(frame);timers.forEach(clearTimeout)
  const perfect=errors===0&&!help
  const stars=perfect?3:errors<3?2:1,record=done[n]||0
  done[n]=Math.max(stars,record)
  let award
  if(stars>record)award=finish(school[Math.floor(n/2)].id,{key:'annals'+n,title:lessons[n][0],stars,won:true,difficulty:1+n%2,desc:lessons[n][4],score:stars*100})
  else celebrate(school[Math.floor(n/2)].id,lessons[n][0],'温习完成',{stars})
  save();sound.sfx('good')
  const next=lessons.findIndex((_,i)=>!done[i])
  get('.lessonAnswer').innerHTML=`<div class="earned">${'✦'.repeat(stars)}　${award?'阅历 +'+award.xp:'温习完成'}　${next<0?'十二印已齐':'收得一印'}</div>${lessons[n][4]}`
  get('.lessonActions').innerHTML=btn('academy','回课藏','book')+btn('academy/'+n,'再试','reset')+(next<0?'':btn('academy/'+next,'下一课','arrow','solid'))
  board().inert=true
 }
 function ordered(){
  const a=sequence[n],order=n===0?[3,1,0,2]:[4,2,0,3,1]
  board().innerHTML=`<div class="stepStones">${a.map((_,i)=>'<b class="'+(i<progress?'filled':'')+'">'+(i<progress?'✓':n?symbols[i]:i+1)+'</b>').join('')}</div>
   <div class="lessonOpts">${order.map(k=>k>=progress?dial(k,a[k]):'').join('')}</div>`
 }
 function demo(){
  timers.forEach(clearTimeout)
  notes[n-2].forEach((v,i)=>wait(()=>{
   if(ended)return
   tone(v)
   get('.stepStones')?.querySelectorAll('b').forEach((el,k)=>el.classList.toggle('beat',k===i))
  },i*510))
  wait(()=>get('.stepStones .beat')?.classList.remove('beat'),notes[n-2].length*510)
 }
 function music(){
  const line=notes[n-2]
  const names=n===2?['大弦','小弦','停']:tones
  board().innerHTML=`<div class="stepStones compact">${line.map((k,i)=>'<b class="'+(i<progress?'filled':'')+'">'+(n===2?['雨','语','·'][k]:('月照一江梅'[i]+'<small>'+(i<progress||help?names[k]:'·')+'</small>'))+'</b>').join('')}</div>
   <div class="lessonOpts">${names.map((a,k)=>dial(k,a)).join('')}</div>
   <div class="lessonOpts">${dial('demo','听示范','thin')}${n===3?dial('hint','看提示','thin'):''}</div>`
 }
 function archery(){
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches
  board().innerHTML=`<div class="bullseye"><b>${progress} / 3</b></div><div class="aimbar"><i></i><u></u></div><div class="lessonOpts">${dial('shot',n===4?'按住蓄力 · 松开放箭':'放箭')}</div>`
  const pad=get('[data-letter=shot]'),cursor=get('.aimbar u')
  function setZone(){zone=[.36,.72,.52][progress];get('.aimbar i').style.left=(zone*100)+'%'}
  setZone()
  function tick(t){
   if(ended||ctrl.signal.aborted)return
   const vel=still?.00125:.002
   aim=n===4?holding?.5-.5*Math.cos((t-start)*vel):0:.5-.46*Math.cos(t*vel)
   cursor.style.left=(100*aim)+'%';frame=requestAnimationFrame(tick)
  }
  function hit(){
   if(ended)return
   if(Math.abs(aim-zone)<.122){
    progress++;sound.sfx('good');get('.bullseye b').textContent=progress+' / 3'
    if(progress===3){win();return}
    message('中的。再看下一处青带。');setZone()
   }else miss(aim<zone?'金线还在青带左边，等它靠近。':'金线偏右了。试试早一点。')
  }
  const begin=()=>{if(!holding&&!ended){holding=true;start=performance.now()}}
  const release=()=>{if(holding){holding=false;hit()}}
  if(n===4){
   bind(pad,'pointerdown',e=>{pad.setPointerCapture(e.pointerId);begin()})
   bind(pad,'pointerup',release);bind(pad,'pointercancel',()=>holding=false)
   bind(pad,'keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();begin()}})
   bind(pad,'keyup',release)
  }else bind(pad,'click',hit)
  frame=requestAnimationFrame(tick)
 }
 function ball(){
  const lanes=[0,1,2,1,1,0]
  board().innerHTML=`<div class="ballfield">${[2,1,0].map(i=>[0,1,2].map(k=>'<b>'+(lanes[progress+i]===k?'●':'')+'</b>').join('')).join('')}${[0,1,2].map(k=>'<b>'+(k===line?icon('horse'):'')+'</b>').join('')}</div>
  <div class="lessonOpts">${[-1,0,1].map((v,i)=>dial(v,['左','直','右'][i])).join('')}</div>`
  return lanes[progress]
 }
 function courier(){
  board().innerHTML=`<p>已至 ${stations[station]}　·　用时 ${spent} / 9 刻</p><div class="courierMap">山门　→　西亭 3　／　青岚 4<br>西亭　→　石桥 5　／　松坡 4<br>青岚　→　石桥 2　／　松坡 4<br>石桥　→　码头 3　　松坡 → 码头 4</div>
   <div class="lessonOpts">${routes[station]?.map(([k,t])=>dial(k,stations[k]+' · '+t)).join('')||''}</div>`
 }

 function tangClass(index=0){
  progress=0
  tangWriting(board(),{index,change:i=>{if(!ended){message('');tangClass(i)}},
   feedback:(txt,failed)=>failed?miss(txt):message(txt),help:()=>{help=true},
   sound:key=>sound.sfx(key),
   finish:(lines,entry)=>{
    if(lines&&!help){
     const seals=state.modes.scriptSeals??={}
     seals[8]=lines
     seals.tangGlyph=entry.glyph
    }
    win()
   }})
 }
 function ink(){
  const strokes=shower
  board().innerHTML=`<canvas class="imitate" width="600" height="600" aria-label="雨字习写"></canvas><div class="lessonOpts">${dial('undo','重写','thin')}${dial('practice','跟写一笔','thin')}</div>`
  const canvas=get('.imitate'),c=canvas.getContext('2d')
  c.scale(3,3);c.lineCap='round';c.lineJoin='round'
  let path=[],drawing=false,written=[]
  function stroke(shape,color,size){
   c.beginPath()
   for(const [x,y] of shape)c.lineTo(x,y)
   c.strokeStyle=color;c.lineWidth=size;c.stroke()
  }
  function render(){
   c.clearRect(0,0,200,200)
   strokes.forEach((shape,k)=>stroke(shape,k===progress?'#cf8934':'#dbc79c',7))
   written.forEach(points=>{for(let i=1;i<points.length;i++)stroke([points[i-1],points[i]],'#143240',points[i][2]||8)})
   if(strokes[progress]){
    const [x,y]=strokes[progress][0]
    c.beginPath();c.arc(x,y,5,0,6.284);c.fillStyle='#b4311b';c.fill()
   }
  }
  function xy(e){
   const r=canvas.getBoundingClientRect()
   return [(e.clientX-r.left)/r.width*200,(e.clientY-r.top)/r.height*200]
  }
  const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
  function accept(){
   written.push(path);path=[];progress++;render()
   if(progress===strokes.length){
    if(!help){
     const seals=state.modes.scriptSeals??={}
     // Keep only a normalized outline, without timing or raw input.
     seals[n]=written.map(path=>path.filter((_,i)=>i%Math.ceil(path.length/56)===0||i===path.length-1)
      .map(([x,y])=>[Math.round(clamp(x,0,200)),Math.round(clamp(y,0,200))]))
    }
    win()
   }
   else {message('第 '+(progress+1)+' 笔，仍从朱点起。');sound.sfx('note',3+progress)}
  }
  bind(canvas,'pointerdown',e=>{
   if(ended||drawing)return
   const p=xy(e)
   if(distance(p,strokes[progress][0])>19){message('从朱点起笔。');return}
   canvas.setPointerCapture(e.pointerId);drawing=true;path=[p];lastTime=e.timeStamp
  })
  bind(canvas,'pointermove',e=>{
   if(!drawing||!canvas.hasPointerCapture(e.pointerId))return
   const p=xy(e),last=path.at(-1)
   p[2]=clamp(11-distance(p,last)*7/Math.max(1,e.timeStamp-lastTime),4,10)
   lastTime=e.timeStamp;stroke([last,p],'#153243',p[2]);path.push(p)
  })
  bind(canvas,'pointercancel',()=>{drawing=false;render()})
  bind(canvas,'pointerup',e=>{
   if(!drawing||!canvas.hasPointerCapture(e.pointerId))return
   drawing=false;path.push(xy(e))
   const model=strokes[progress],samples=[]
   for(let i=1;i<model.length;i++)for(let k=0;k<18;k++){
    const a=model[i-1],b=model[i]
    samples.push([a[0]+(b[0]-a[0])*k/17,a[1]+(b[1]-a[1])*k/17])
   }
   if(distance(path.at(-1),model.at(-1))<19&&model.every(m=>path.some(p=>distance(p,m)<18))&&path.every(p=>samples.some(q=>distance(p,q)<22)))accept()
   else{render();miss('顺着金线走到尽头，转折处也要经过。')}
  })
  bind(get('[data-letter=undo]'),'click',()=>{progress=0;written=[];render();message('重新起笔。')})
  bind(get('[data-letter=practice]'),'click',()=>{
   if(ended||drawing)return
   help=true;path=strokes[progress];accept()
  })
  render()
 }
 function maths(){
  const tower=[[1],[1,1],[1,2,1],[1,3,3,1],[1,4,6,4,1],[1,5,10,10,5,1]]
  const gaps=[[3,1],[4,2],[5,3]]
  let picture=`<svg class="survey" viewBox="0 0 380 148"><path fill="#589c95" d="M4 126L37 12L108 126Z"/><path d="M37 12L205 126M37 12L373 126" stroke="#ffdfa3" fill="none" stroke-dasharray="4 3"/><path d="M181 110V126M325 110V126" stroke="#ffc456" stroke-width="4"/><path d="M2 126H372" stroke="#97e8ec"/><g fill="#ffefdb" font-size="13"><text x="10" y="85">？</text><text x="183" y="143">退 4</text><text x="332" y="143">退 8</text><text x="228" y="92">相距 24</text></g></svg>`
  const target=n===10?[4,14][progress]:[3,6,10][progress]
  if(n===11)picture=`<div class="arith">${tower.map((a,i)=>'<div>'+a.map((j,k)=>{
   const gap=gaps.findIndex(([row,col])=>row===i&&col===k)
   return gap>=progress?'<b class="'+(gap===progress?'lit':'')+'">?</b>':'<b>'+j+'</b>'
  }).join('')+'</div>').join('')}</div>`
  board().innerHTML=picture+(n===10?'<p>'+(progress?'岛高 = 2 + 2 × 24 ÷ 4 = ？':'退距相差几步？')+'</p>':'')+'<div class="lessonOpts">'+(n===10?progress?[12,14,18]:[4,6,12]:[[2,3,4],[6,7,8],[8,9,10]][progress]||[]).map(v=>dial(v,v)).join('')+'</div>'
  return target
 }

 function render(){
  const [title,source,story,prompt]=lessons[n]
  const a=school[Math.floor(n/2)]
  sheet.innerHTML=paper('academy',`<div class="annalPage"><aside><strong>${a.sign}</strong><small>${n%2?'宋':'唐'} 卷　/　${a.name}</small><h3>${title}</h3><p>${story}</p><small>据　${source}</small></aside><article>
    <p>${prompt}</p><div class="lessonBoard"></div><div class="lessonAnswer" role="status"></div></article></div>
    <div class="lessonActions dock">${btn('academy','回课藏','back')}${btn('academy/'+n,'重来','reset')}${btn('direct/'+a.id,'去'+a.name,'arrow')}${n===6&&document.querySelector('#voyager:not(.flatonly)')?btn('course/horse','长安击鞠','horse'):''}</div>`,'唐宋游学')
  ;[ordered,ordered,music,music,archery,archery,ball,courier,tangClass,ink,maths,maths][n]()
 }
 if(n<0)hub()
 else{
  render()
  bind(sheet,'click',e=>{
   let key=e.target.closest('[data-letter]')?.dataset.letter
   if(key===undefined||ended)return
   if(key==='demo'){demo();return}
   if(key==='hint'){help=true;music();return}
   let v=Number(key)
   if(n===0||n===1){
    if(v!==progress){miss(n===0?'请先迎接还没入席的最长者。':'试想「'+symbols[progress]+'」该怎么做。');return}
    sound.sfx('note',progress+2)
    progress++;ordered()
    if(progress===sequence[n].length)win()
    else message('已完成 '+progress+' 步')
   }else if(n===2||n===3){
    timers.forEach(clearTimeout);tone(v)
    if(v!==notes[n-2][progress]){miss('再听一次，这个位置还可以重弹。');return}
    progress++;music()
    if(progress===notes[n-2].length)win()
    else message('已奏 '+progress+' 音')
   }else if(n===6){
    const want=ball()
    if(line+v!==want){miss('先看最靠近马的那排球。');return}
    line+=v;progress++;ball();sound.sfx('note',progress)
    if(progress===6)win()
    else message('接到 '+progress+' 球')
   }else if(n===7){
    const target=routes[station].find(([k])=>k===key)
    if(!target)return
    spent+=target[1];station=key;courier()
    if(station==='F'){
     if(spent<=9)win()
     else{miss('用了 '+spent+' 刻。从山门重新安排路线。');spent=0;station='A';courier()}
    }
   }else if(n>=10){
    if(v!==maths()){miss(n===10?'先算差，再用杆距除以差。':'看看金色空位左上和右上两个数。');return}
    progress++;sound.sfx('note',3+progress)
    if(progress===(n===10?2:3)){if(n===11)maths();else board().querySelector('p').textContent='岛高 14 步';win()}
    else{maths();message('再算下一步。')}
   }
  })
 }
 return ()=>{ctrl.abort();cancelAnimationFrame(frame);timers.forEach(clearTimeout)}
}

// A local keepsake. Only finished lessons reveal their field notes.
function saveLeaf(im,done,seals){
 const count=lessons.filter((_,i)=>done[i]).length
 const canvas=document.createElement('canvas')
 canvas.width=1520;canvas.height=2100
 const c=canvas.getContext('2d')
 const ink='#124151',paper='#fff5df',verm='#ad402a',gold='#bc9256'
 const regular='"Songti SC","Noto Serif CJK SC",serif'
 function text(v,x,y,color,size,face=regular,width=1300){
  c.fillStyle=color;c.font='600 '+size+'px '+face;c.fillText(v,x,y,width)
 }
 const frame=(x,y,w,h,color,d=2)=>{c.lineWidth=d;c.strokeStyle=color;c.strokeRect(x,y,w,h)}
 const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const wash=c.createLinearGradient(0,0,480,2100)
 wash.addColorStop(0,'#eed6af');wash.addColorStop(.63,'#fff8e9');wash.addColorStop(1,'#f3e4c5')
 fill(0,0,1520,2100,wash)
 frame(28,28,1464,2044,ink,4);frame(39,39,1442,2022,gold)
 c.save();c.beginPath();c.rect(52,52,1416,452);c.clip()
 c.drawImage(im.haven,52,-81,1416,1416*im.haven.height/im.haven.width)
 const shade=c.createLinearGradient(52,0,1110,0)
 shade.addColorStop(0,'#063343e8');shade.addColorStop(.46,'#093240b8');shade.addColorStop(1,'#09324000')
 fill(52,52,1416,452,shade);c.restore()
 text('沧 澜 书 院　 ·　山 海 行 迹',114,149,'#ffe4a8',29)
 text('唐宋游学笺',103,302,paper,107,'Brush,'+regular)
 text('六 艺 十 二 课　 /　已 得  '+count+'  印',114,418,paper,32)
 function head(mark,x,label){
  text(mark,x,606,verm,56,'Brush,'+regular)
  text(label,x+90,600,ink,29)
 }
 head('唐',243,'唐 卷　·　长 安 旧 事');head('宋',873,'宋 卷　·　江 山 新 见')
 const notes=[
  '乡饮依长幼相迎。再排一次，先找席间最年长的人。','学、问、思、辨、行。读过的道理，可以怎样亲手验证？',
  '雨声与低语都是弦声。试用轻重和停顿，弹出一场急雨。','词旁可以记谱。给同一句词换个收尾，心情也会变吗？',
  '唐代武举有步射和马射。先稳住，再寻找合适的时机。','宋代武学也有策问。试说说，骑射要比步射多考虑什么？',
  '看马球图中骑者奔停的姿态。先控好方向，再迎球挥杖。','宋有步递、马递、急脚递。路段最少就一定最快吗？',
  '看一看欧阳询的碑字，比较笔画的长短与留白。','试着把「雨」的四点写得疏密不同，看看雨势如何变化。',
  '两次退距相差四步。用等高的双杆，算出岛峰高十四步。','从两肩相加的规律出发。下一行的总和，能否直接猜到？'
 ]
 function seal(i,x,y){
  c.save();c.translate(x,y);c.rotate(i%2?.064:-.053)
  frame(-32,-32,64,64,verm,3);fill(-28,-28,56,56,verm)
  const hand=seals?.[i]
  if(Array.isArray(hand)&&hand.length&&hand.length<=9&&hand.every(s=>Array.isArray(s)&&s.length&&s.length<60&&s.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=200)))){
   c.strokeStyle=paper;c.lineJoin='round';c.lineCap='round';c.lineWidth=3.9
   for(const stroke of hand){
    c.beginPath();for(const [u,v] of stroke)c.lineTo((u-100)*.274,(v-100)*.274);c.stroke()
   }
  }else text('印',-24,17,paper,48,'Brush,'+regular)
  c.restore()
 }
 for(let i=0;i<12;i++){
  const j=Math.floor(i/2),a=school[j]
  const x=i%2?872:242,y=636+j*217
  if(i%2===0){
   fill(82,y,1356,2,gold)
   text(a.sign,101,y+134,ink,79,'Brush,'+regular)
  }
  text(lessons[i][0],x,y+58,done[i]?ink:'#7b7568',40)
  if(done[i])seal(i,x+510,y+54)
  const note=done[i]?notes[i]:'尚未游学　·　'+lessons[i][3].slice(0,17)+'…'
  const pos=note.slice(0,18).search(/[。？！]/)+1||17
  text(note.slice(0,pos),x,y+109,ink,27,regular,525)
  text(note.slice(pos),x,y+146,ink,27,regular,540)
  text(lessons[i][1],x,y+190,'#765632',22,regular,543)
 }
 fill(82,1938,1356,2,gold)
 text('鲸 海 纪 元　 /　沧 澜 书 院',98,2016,ink,26)
 text('取材于唐宋史料与文物　·　习题、乐句与游戏情境为新编',767,2016,'#72522d',23,regular,650)
 const link=document.createElement('a')
 link.download='沧澜书院·唐宋游学笺.png';link.href=canvas.toDataURL('image/png');link.click()
}
