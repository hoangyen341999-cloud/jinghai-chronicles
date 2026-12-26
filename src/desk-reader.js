// Keep the text board independent of WebGL. It describes what is on the
// table, never hidden answers, future moves or intermediate solver output.
import {linked} from './desk-ink.js'
const sides=['左','上','右','下']
const stones=['','白玉','墨玉']
const radicals={氵:'三点水',牜:'牛字旁',攵:'反文旁','⺮':'竹字头',彡:'三撇',艹:'草字头',纟:'绞丝旁',辶:'走之底',阝:'左耳旁',灬:'四点底',钅:'金字旁',扌:'提手旁',讠:'言字旁',勹:'包字头',冫:'两点水',亻:'单人旁',丨:'竖',宀:'宝盖头',犭:'反犬旁',忄:'竖心旁'}
const place=(n,i)=>'第'+(Math.floor(i/n)+1)+'行第'+(i%n+1)+'列'
export function cursorOf(s){
 if(s.focus>=0)return s.focus
 if(s.id==='math')return s.active
 if(s.id==='li')return s.analysis.legal[0]??s.analysis.last
 return s.paths[s.active]?.at(-1)??0
}
function edge(s,index){
 const from=sides[Math.floor(index/s.q.n)]
 const clue=s.q.clues[index],mark=s.analysis.checks[index]
 return from+(clue||'无')+(mark===-1?'不符':mark===1?'已满足':'')
}
function tower(s,i){
 const height=s.values[i]
 if(height)return (s.q.start[i]?'固定':'已填')+height+'层'+(s.analysis.conflicts.has(i)?'，高度重复':'')
 const possible=[]
 for(let h=1;h<=s.q.n;h++)if(s.notes[i]&(1<<h))possible.push(h)
 return '空位'+(possible.length?'，试数'+possible.join('、'):'')
}
function stone(s,i){
 if(s.stoneText)return s.stoneText(s,i)
 const {board,last,turn,legal}=s.analysis
 if(board[i])return stones[board[i]]+(i===last?'，上一手':'')
 const permission=legal.includes(i)?stones[turn]+'可落':'不可落子'
 return '空位，'+permission+(s.hint===i?'，提示位置':s.threats?.includes(i)?'，墨玉胜位':'')
}
function ink(s,i,brief){
 const {q,paths}=s
 const endpoint=q.ends[i]
 const path=paths.findIndex(v=>v.includes(i))
 if(endpoint<0&&path<0)return '空格'
 const j=endpoint>=0?endpoint:path
 const char='「'+q.words[j]+'」'
 const component=radicals[q.letters[i]]||q.letters[i]
 const name=endpoint>=0?char+'的'+component:char+'的墨线'
 if(brief)return name
 let partner=''
 if(endpoint>=0){
  const other=q.ends.findIndex((k,t)=>k===endpoint&&t!==i)
  if(other>=0)partner='，另一端'+(radicals[q.letters[other]]||q.letters[other])+'在'+place(q.n,other)
 }
 const status=path<0?'':linked(q,paths[j],j)?'，已接通':paths[j].at(-1)===i?'，当前笔尖':'，已走过'
 return name+status+partner
}
function content(s,i,brief=false){
 return s.id==='li'?stone(s,i):s.id==='shu'?ink(s,i,brief):tower(s,i)
}
export function readCell(s,i){
 const n=s.q.n
 if(s.art||!Number.isInteger(i)||i<0||i>=n*n)return ''
 let text=place(n,i)+'。'+content(s,i)+'。'
 if(s.id==='math'){
  const row=Math.floor(i/n),col=i%n
  text+='边数，'+[row,n*2+row,n+col,n*3+col].map(k=>edge(s,k)).join('，')+'。'
 }
 return text
}
export function readLine(s,i,vertical){
 const n=s.q.n
 if(s.art||!Number.isInteger(i)||i<0||i>=n*n)return ''
 const j=vertical?i%n:Math.floor(i/n),from=vertical?n+j:j
 const start='第'+(j+1)+(vertical?'列，从上到下':'行，从左到右')
 const tags=Array.from({length:n},(_,k)=>content(s,vertical?k*n+j:j*n+k,true))
 const margin=s.id==='math'?'。边数，'+edge(s,from)+'，'+edge(s,from+2*n):''
 return start+'。'+tags.join('。')+margin+'。'
}
export function readGuide(s){
 if(s.art)return ''
 const n=s.q.n
 if(s.id==='li'){
  if(s.threats?.length)return '墨玉的胜位，'+s.threats.map(i=>place(n,i)).join('，')+'。'
  return s.hint>=0?'星标在'+place(n,s.hint)+'。':''
 }
 if(s.id!=='shu'||!s.guide?.length)return ''
 const legs=[]
 for(let i=1;i<s.guide.length;i++){
  const delta=s.guide[i]-s.guide[i-1]
  const direction=delta===1?'右':delta===-1?'左':delta===n?'下':'上'
  if(legs.at(-1)?.direction===direction)legs.at(-1).steps++
  else legs.push({direction,steps:1})
 }
 return '虚线从'+place(n,s.guide[0])+'起，'+legs.map(l=>'向'+l.direction+l.steps+'格').join('，')+'。'
}
let serial=0
export function createReader(canvas){
 const root=document.createElement('div')
 root.className='d-reader'
 const desc=document.createElement('p'),voice=document.createElement('div'),table=document.createElement('table')
 desc.id='desk-read-'+(++serial)
 voice.setAttribute('role','status')
 voice.setAttribute('aria-live','polite')
 voice.setAttribute('aria-atomic','true')
 root.append(desc,voice,table)
 canvas.after(root)
 let cells=[]
 function update(s){
  if(s.art)return
  for(let i=0;i<cells.length;i++){
   const label=readCell(s,i)
   if(cells[i].textContent!==label)cells[i].textContent=label
  }
 }
 function start(s,title){
  cells=[];table.replaceChildren();voice.textContent=''
  root.hidden=!!s.art
  canvas.setAttribute('aria-label',(s.art?'自在挥毫，拖动写画':title)+'，按问号查看玩法')
  if(s.art){
   canvas.removeAttribute('role');canvas.removeAttribute('aria-describedby')
   return
  }
  // Limit application key handling to the drawing surface. The adjacent
  // table remains available to readers in normal document navigation.
  canvas.setAttribute('role','application')
  canvas.setAttribute('aria-describedby',desc.id)
  const n=s.q.n
  const action=s.instruction?'回车选子或落子。'+s.instruction:s.id==='math'?'用数字1到'+n+'造塔，0清空。':s.id==='li'?'回车落子，先连'+s.q.k+'子获胜。':'回车起笔或连线，只能横竖走。'
  desc.textContent=n+'行'+n+'列。方向键选格。'+action+'R读本行，C读本列，Z撤回。按Tab移到按钮。'
  table.createCaption().textContent=title+'，当前局面'
  const body=table.createTBody()
  for(let r=0;r<n;r++){
   const row=body.insertRow()
   for(let c=0;c<n;c++)cells.push(row.insertCell())
  }
  update(s)
 }
 return {
  start,update,
  lock(flag){root.inert=canvas.inert=flag},
  say(s,i,lead=''){if(!s.art)voice.textContent=lead+readCell(s,i)},
  guide(s){voice.textContent=readGuide(s)},
  line(s,i,vertical){voice.textContent=readLine(s,i,vertical)}
 }
}
