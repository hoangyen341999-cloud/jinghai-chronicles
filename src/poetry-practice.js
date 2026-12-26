import {plain,verses,lineMatch} from './verse-book.js'
import {found} from './memory.js'
import {drop} from './vault.js'

export function shuffle(list,random=Math.random){
 const copy=list.slice()
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1))
  ;[copy[i],copy[j]]=[copy[j],copy[i]]
 }
 return copy
}

// A fragment may straddle the comma. Anchor the selection to its first word.
export function firstLine(v,query,cost=0){
 if(v.card)return 0
 const fragment=plain(query)
 const index=v.body.indexOf(fragment)
 if(index>=0){
  let n=0
  for(const [i,t] of v.lines.entries()){
   n+=plain(t).length
   if(n>index)return i
  }
 }
 if(cost>0){
  const i=v.lines.findIndex(t=>lineMatch(plain(t),fragment)===cost)
  if(i!==-1)return i
 }
 return 0
}

export function makeLesson(v,source,random=Math.random){
 const i=v.card?0:Math.floor(random()*(v.lines.length-1))
 const puzzle=v.card?(source?'《'+v.title+'》':v.question):v.lines[i]+(source?v.lines[i+1]:'')
 const correct=source?v.author:v.card?v.answers[0]:v.lines[i+1]
 const options=[correct]
 const pool=shuffle(verses,random)
 if(v.card&&!source)options.push(...v.answers.slice(1))
 else{
  // Prefer a plausible contrast in the same metre. Do not offer a different
  // punctuation or another continuation of a repeated phrase as a second key.
  const used=new Set(source?[plain(correct)]:v.lines.map(plain))
  for(const narrow of [true,false]){
   for(const q of pool){
    if(q===v)continue
    const candidates=source?[q.author]:q.lines.slice(1)
    const item=candidates.find(t=>!used.has(plain(t))&&(!narrow||
      (source?q.era===v.era:plain(t).length===plain(correct).length&&t.at(-1)===correct.at(-1))))
    if(item){options.push(item);used.add(plain(item))}
    if(options.length===3)break
   }
   if(options.length===3)break
  }
 }
 return {i,puzzle,source,correct,options:shuffle(options,random)}
}
export const marks=(progress,id)=>Number(progress['v'+id])&3
export const recalled=(progress,v)=>{
 const n=progress['r'+v.id]
 return !v.card&&Number.isInteger(n)&&n>0&&n<=v.lines.length?n:0
}
export function markLesson(s,v,bit){
 const p=s.modes.verse,prior=marks(p,v.id)
 if(prior&bit)return {changed:false,pair:false,ink:0}
 p['v'+v.id]=prior|bit
 const pair=(prior|bit)===3
 let ink=0
 if(pair&&found(s,'verse/'+v.id,'吟风 · '+v.title,(v.card?'辨作者、解诗意':'辨出处、续原句')+'，读过《'+v.title+'》。')){
  ink=drop(s,'ink',1,'吟风台 · '+v.title)
 }
 return {changed:true,pair,ink}
}
// Only the largest completed prefix is stored. Starting another round never
// erases a finished poem. Neither the attempt nor any speech transcript is saved.
export function markRecall(s,v,count){
 const progress=s.modes.verse
 if(v.card||!Number.isInteger(count)||count<=recalled(progress,v)||count>v.lines.length)return false
 progress['r'+v.id]=count
 if(count===v.lines.length)found(s,'recited/'+v.id,'背诵 · '+v.title,'从头到尾，逐句背完了《'+v.title+'》。')
 return true
}
export function checkRecall(lines,start,input){
 const answer=plain(input)
 if(!answer)return {next:start,error:'请先拼字或输入诗句。'}
 const remaining=lines.slice(start).map(plain)
 const target=remaining.join('')
 let end=0
 const next=remaining.findIndex(line=>(end+=line.length)===answer.length)
 if(next>=0&&target.startsWith(answer))return {next:start+next+1,error:''}
 let pos=0
 while(pos<answer.length&&pos<target.length&&answer[pos]===target[pos])pos++
 let line=start,offset=pos
 while(line<lines.length&&offset>=plain(lines[line]).length)offset-=plain(lines[line++]).length
 const error=line===lines.length?'已到末句，看看后面是否多写了字。':
  '第 '+(line+1)+' 句'+(pos===answer.length?'还差 '+(plain(lines[line]).length-offset)+' 个字。':'的第 '+(offset+1)+' 个字，再想想。')
 return {next:start,error}
}
export function tilesFor(line,random=Math.random){
 const chars=[...plain(line)]
 const mixed=shuffle(chars,random)
 if(chars.join('')===mixed.join('')&&new Set(chars).size>1)mixed.push(mixed.shift())
 return mixed
}
