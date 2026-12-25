import {melodyStart,maskFor,drumBoth} from './muse-orchestra.js'
import {rng,clamp} from './muse-sound.js'
// Eight subdivisions per bar. All courses use the same pentatonic fret map.
export const names=['宫','商','角','徵','羽','高宫','高商']
export const keys='ASDFGHJ'
export const voices=['筝','箫','钟','琵琶']
export const tempos=[60,72,84,96,108,120,132,144]
export const trials=[
 {name:'听潮',desc:'光点掠过金线时，轻点任一根弦。',tight:.228},
 {name:'辨弦',desc:'光点掠过金线时，拨响它所在的弦。',tight:.171},
 {name:'凌波',desc:'加速、变奏、弱起。每个音都要对准所在的弦。',tight:.121},
 {name:'听记',desc:'听一段，看琴弦亮起。灯光熄灭后，依次拨出这段旋律。'}
]
const book=[
 ['江月初升','四拍起步，每两拍听一次浪。',72,'0...2... 3...5... 4...3... 0.......'],
 ['小舟问水','短句像问答，别急着填满停顿。',80,'0.2.3... 4.3.2... 1.2.4.3. 2...0... 2.3.4... 1.2.0...'],
 ['白鸟回汀','听见休止后，在下一声鼓上回来。',86,'5...4.3. 2.3...1. 2.4.5... 6...3... 4.6...5. 4.3...1. 2...1.3. 0.......'],
 ['松声碎玉','两个紧挨着的小音，指尖快些。',90,'0.23..5. 4.3.2... 3.12..4. 3.2.0... 2.34..5. 6.4.3... 2.31..2. 0.......'],
 ['暮雨斜巷','在两声鼓之间起拍。',92,'.5.4..3. .2.3..1. .2.4..5. 6...4... .3.5..4. .2.4..3. .1.3..2. 0.......'],
 ['白露横江','长短交替，每个小句的最后一音都留白。',102,'0.12.3.. 2.34.5.. 4.35.4.. 2.13.2.. 0.23.4.. 5.46.5.. 3.21.3.. 2.10....'],
 ['灯市行歌','高低相间，用双手分管高弦和低弦。',108,'0.354.23 1.4.3... 1.465.34 2.5.4... 3.46..54 2.35..43 1.24.321 0...5...'],
 ['潮生万壑','连音与跳进交错，先分清强拍。',116,'032.3.56 4.315.4. 2.346.45 3..12.3. 0.312.45 654.3.21 0.123.56 4..32.0. 4.615.34 5.314.3. 2.435.12 0.......'],
 ['一弦天海','从低处缓缓攀升，急曲后回到最初的宫音。',126,'0.23.4.5 6.543.2. 1.32.31. 2.4.3... 012.35.4 3.543.21 2.456.54 325.4.3. .0123.45 6.435.32 1.324.31 2.100...']
]
function arrange([name,desc,beat,phrase],index){
 return {name,desc,beat,phrase:phrase.replaceAll(' ',''),index}
}
export function repertoire(seed=1){
 const rand=rng(seed)
 const a=book.map(arrange)
 const pivot=Math.floor(rand()*3),rise=rand()>.5,verse=[]
 for(let i=0;i<4;i++){
  const motif=book[2+Math.floor(rand()*(book.length-2))][3].split(' ')[i]
  verse.push([...motif].map(n=>n==='.'?'.':clamp(Number(n)+pivot-1,0,6)).join(''))
 }
 const close=verse.slice().reverse().map((bar,i)=>[...bar].map(n=>n==='.'?'.':rise?6-Number(n):Number(n)).join(''))
 close[3]='2.1.0...'
 a.push(arrange(['风入新弦','随今日潮汐变化的八小节。',94+2*Math.floor(rand()*10),verse.concat(close).join('')],9))
 return a
}
export function scoreFor(track,tier,slow=false){
 if(tier===3){
  const pitch=[...track.phrase].filter(c=>c!=='.').map(Number)
  const n=Math.min(8,3+Math.floor((track.index+1)*.5))
  const rounds=Array.from({length:track.index<2?2:3},(_,i)=>pitch.slice(i*n,i*n+n))
  const beat=Math.round((slow?.69:1)*(48+track.index*3)),unit=30/beat
  return {beat,unit,rounds,tier,slow,notes:rounds.flat(),key:'echo-'+track.index}
 }
 const profile=trials[tier]
 let phrase=track.phrase
 // Advanced variations borrow neighbours and ornament weak beats.
 if(tier===2){
  let a=[...phrase]
  for(let i=0;i<a.length-5;i++){
   if(a[i]!=='.'||i%8!==3&&i%8!==7||a[i+1]==='.')continue
   const k=Number(a[i+1])
   a[i]=String(k===6||k>0&&i%8===3?k-1:k+1)
  }
  phrase=a.join('')
 }
 const beat=Math.round(track.beat*(slow?.76:1)*(tier===2?1.14:1))
 const unit=30/beat,lead=4*unit
 let notes=[]
 for(let i=0;i<phrase.length;i++)if(phrase[i]!=='.')notes.push({i,k:Number(phrase[i]),at:lead+i*unit})
 const tight=Math.min(profile.tight*(slow?1.25:1),unit*.68)
 return {beat,unit,tight,tier,slow,notes,phrase,lead,duration:notes.at(-1).at+.76,key:'suite-'+track.index+'-'+tier}
}
export function newTake(sheet){
 return {sheet,marks:[],pos:0,combo:0,high:0,total:0,knocks:0,last:-99,extra:0,blanks:0}
}
function mark(r,quality,offset){
 r.marks.push({quality,offset})
 r.total+=quality
 r.combo=quality>.1?r.combo+1:0
 r.high=Math.max(r.combo,r.high)
 r.pos++
}
export function pass(r,t){
 const a=r.sheet
 let missed=0
 while(r.pos<a.notes.length&&a.notes[r.pos].at+a.tight<t){
  mark(r,0,null);missed++
 }
 return missed
}
export function hit(r,t,row){
 const sheet=r.sheet
 const missed=pass(r,t)
 let n=sheet.notes[r.pos]
 if(!n||t<sheet.lead-sheet.tight-.012||t-r.last<.066)return {missed,ignore:true}
 r.knocks++;r.last=t
 const d=t-n.at
 if(d< -sheet.tight||sheet.tier>0&&n.k!==row){
  r.extra++
  if(r.extra%2===1)r.combo=0
  return {missed,stray:true,aim:n.k,early:d< -sheet.tight}
 }
 const ratio=Math.abs(d)/sheet.tight
 const quality=ratio<.42?1:ratio<.78?.83:.58
 mark(r,quality,d)
 return {missed,quality,offset:d,key:n.k}
}
export function results(r){
 const count=r.sheet.notes.length,correct=r.marks.filter(m=>m.quality>.1).length
 const perfect=r.marks.filter(m=>m.quality===1).length
 // Keep audible progress visible. An extra tap discounts the points earned
 // on this attempt rather than removing a fixed slice of the whole chart.
 // Continuous button mashing stays below the 56.5% pass threshold.
 const raw=Math.round(10000*r.total/count)
 const discount=Math.min(.54,.36*r.extra/count)
 const deduction=Math.round(raw*discount)
 const score=raw-deduction
 const stars=score>=9400?3:score>=7850?2:score>=5650?1:0
 const bias=correct?r.marks.reduce((n,m)=>n+(m.offset??0),0)/correct:0
 return {count,correct,perfect,score,bias,stars,raw,deduction}
}
export function echoFor(run){
 const echo=run.echo??={index:0,cue:-1,said:[],listening:true,replays:0,wrong:0}
 return run.sheet.rounds[echo.index]
}
export function answer(run,k){
 const line=echoFor(run),echo=run.echo
 if(echo.listening||echo.said.length===line.length)return {ignore:true}
 const i=echo.said.length
 run.knocks++
 if(line[i]!==k){
  run.combo=0;echo.wrong++
  return {miss:true,clue:echo.wrong>=2?line[i]:-1}
 }
 mark(run,echo.wrong?Math.max(.32,.85-echo.wrong*.19):1,0)
 echo.said.push(k)
 echo.wrong=0
 return {end:echo.said.length===line.length,all:run.pos===run.sheet.notes.length}
}
export const blank=()=>({notes:Array(16).fill(0),beat:84,duet:false})
export const countVoice=(a,voice)=>a.reduce((n,v)=>n+((voice===4?v&drumBoth:(v>>>melodyStart[voice])&127)?1:0),0)
export function modify(notes,part,page,voice,duet,op){
 let a=notes.slice(),bits=duet?127<<(voice*7):0x7fffffff
 const start=page*part,end=start+part
 for(let j=start;j<end;j++){
  const i=op==='reverse'?start+end-j-1:op==='delay'?start+(j-start+part-1)%part:j
  a[j]=(notes[j]&~bits)|(op==='clear'?0:notes[i]&bits)
 }
 return a
}
// Nearly simultaneous parts are a duet, irrespective of who started first.
export const duetPlayed=notes=>countVoice(notes,0)>=2&&countVoice(notes,1)>=2
export function idea(track){
 const notes=[]
 for(let [i,n] of [...track.phrase.slice(0,64)].entries()){
  notes.push((n==='.'?0:1<<Number(n))|(i%8===0?1<<21:0))
 }
 while(notes.length%16)notes.push(0)
 return {notes,beat:track.beat,duet:false}
}

// Snap a real improvisation to the editor's half-beat grid. A fast sweep
// occupies consecutive cells. Simultaneous presses form one chord. Long rests
// are kept (up to two beats) and only the last 64 cells are retained.
export function transcribe(events,even=false){
 if(!events.length)return blank()
 const gaps=[]
 for(let i=1;i<events.length;i++){
  const d=events[i].t-events[i-1].t
  if(d>.088&&d<1.21)gaps.push(d)
 }
 const median=gaps.sort((a,b)=>a-b)[Math.floor(gaps.length/2)]
 const suggested=events.at(-1).backing?84:median?clamp(30/median,72,144):96
 const beat=tempos.reduce((a,b)=>Math.abs(suggested-a)<Math.abs(suggested-b)?a:b)
 const phrase=[0]
 let prev=events[0].t
 for(let j=0;j<events.length;j++){
  const {k,voice,t,slide}=events[j],delay=t-prev
  const step=!j?0:even?1:slide?1:delay<.071?0:clamp(Math.round(delay*beat/30),1,4)
  prev=t
  for(let n=0;n<step;n++)phrase.push(0)
  phrase[phrase.length-1]|=maskFor(voice,k)
 }
 const notes=phrase.slice(-64)
 while(notes.length%16)notes.push(0)
 return {notes,beat,duet:false}
}


// Optional arpeggiation of a single chord. Keep every other part, rest and
// note unchanged. There must be room in the existing score for all pitches.
export function unstack(notes,voice){
 if(![0,1].includes(voice)||countVoice(notes,voice)!==1)return null
 const mask=127<<(voice*7),i=notes.findIndex(v=>v&mask)
 const tones=Array.from({length:7},(_,j)=>maskFor(voice,j)).filter(k=>(notes[i]&k)!==0)
 if(tones.length<2||tones.length>notes.length)return null
 const at=Math.min(i,notes.length-tones.length),next=notes.slice()
 next[i]&=~mask
 tones.forEach((v,j)=>{next[at+j]|=v})
 return {notes:next,at}
}
