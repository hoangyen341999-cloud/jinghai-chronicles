import {celebrateTrial} from './reward.js'
import {dyes,rewardTrial} from './vault.js'
import {sites,school,field,islands,pigment,clamp,dateKey,random} from './atlas.js'
export const KEY='lingxiao-v5'
export const steps=[0,38,104,193,324,487,684,945,1260]
export const degrees=['新游','识径','登堂','入室','明心','会意','融通','化境','知行']
export const titles=['山海行者','执灯人','寻风客','千里游侠','听潮使','六艺行家','星河引渡','云海宗师','鲸海知己']
export const effects=[
 ['风笺','袖边有流光，踏上新的路。'],
 ['晴岚','回到山门时，身边有花瓣飘落。'],
 ['踏浪','召来一道可以踏上的长风。'],
 ['云翼','学会驾驭更长的风，滑翔更远。'],
 ['夜航','山门点亮一排飞灯。'],
 ['逐星','起跳时会有流星掠过。'],
 ['同游','一头小鲸跟着你旅行。'],
 ['彩衣','解锁四套织锦配色。'],
 ['群星','海天之间又多了一片星群。']
]
export const rewards=[
 [1,'风笺','系上书院的红绫'],
 [2,'蝶影','一对蝴蝶在身边相随'],
 [3,'凌风','二段跳跃更高'],
 [4,'云翼','滑翔时下落更慢'],
 [5,'千灯','书院里多了一场天灯雨'],
 [6,'逐星','衣带划出一串星光'],
 [7,'同游','小鲸会跟随你旅行'],
 [8,'彩衣','获得四套织锦配色'],
 [9,'星海','唤醒环绕书院的鲸群']
]
export function fresh(){
 return {v:2,started:false,time:0,last:null,night:false,muted:false,volume:.72,quality:'auto',color:'#cc4334',zoom:0,bag:[],dyes:[],journal:[],found:{},modes:{},milestones:{},trip:{},wish:'',leafAt:0,fallen:[],awards:[],days:{},visited:[],guide:true,fx:true,rate:1}
}
export function getLevel(xp){return steps.reduce((a,b)=>a+Number(xp>=b),0)}
export function level(s,id){return getLevel(s.milestones[id]?.xp||0)}
export function report(s,id){
 let item=s.milestones[id]||{xp:0,best:{},count:0,victory:0}
 let l=getLevel(item.xp)
 return {...item,l,next:steps[l]??0,ratio:l===9?1:(item.xp-steps[l-1])/(steps[l]-steps[l-1]),medals:Object.keys(item.best).length}
}
export function mastery(s){
 let sum=0,wins=0,touched=0,earned=0
 for(let a of school){
  const b=report(s,a.id)
  sum+=b.xp;wins+=b.medals;touched+=b.medals?1:0;earned+=b.l-1
 }
 let discoveries=Object.keys(s.found).length
 const merit=earned*3+Math.min(21,discoveries)+Math.min(6,touched)
 const levels=[0,3,9,16,23,33,46,62,88]
 let rank=levels.filter(n=>merit>=n).length
 let cur=levels[rank-1],next=levels[rank]
 return {sum,merit,rank,next,cur,wins,touched,discoveries,ratio:next?(merit-cur)/(next-cur):1}
}
export function chronicle(s,title,desc,id='world',flag=''){
 s.journal.unshift({title,desc,id,day:dateKey(),flag})
 if(s.journal.length>200)s.journal.length=200
}
export function found(s,key,title,desc,id='world'){
 if(Object.hasOwn(s.found,key))return false
 s.found[key]={id,title,desc,day:dateKey()}
 chronicle(s,title,desc,id,'发现')
 return true
}
export function summary(s,id,trial){
 const {title='初试',desc='',won=true}=trial
 const stars=won?clamp(Math.floor(trial.stars||1),1,3):0
 const difficulty=clamp(Math.floor(trial.difficulty||1),1,5)
 const score=Number.isFinite(trial.score)?trial.score:0
 const oldRank=mastery(s).rank
 const b=s.milestones[id]??={xp:0,count:0,victory:0,best:{},good:0,streak:0}
 const before=getLevel(b.xp)
 const key='round/'+String(trial.key||title).slice(0,96)
 let prev=b.best[key],first=won&&!prev
 let better=prev&&won&&(stars>prev.stars||score>prev.score)
 b.count++
 b.streak=won?b.streak+1:0
 b.good=Math.max(b.good,b.streak)
 if(won){
  b.victory++
  if(first||better)b.best[key]={title,desc,stars:Math.max(prev?.stars||0,stars),score:Math.max(prev?.score||0,score),difficulty}
 }
 const daily=today(s,trial.day||dateKey())
 let freshRoute=won&&!daily.done[id]&&daily.arts.includes(id)
 if(won)daily.done[id]=true
 let consolation=4
 if(!won&&trial.draw&&id==='li'){
  b.draws=(b.draws||0)+1
  const first=trial.hardDraw&&!b.firstStand
  if(first){
   b.firstStand=true
   found(s,'li/firstStand','一局未分胜负','第一次与松亭先生下满一盘。留下的是棋局中彼此守住的每一个路口。','li')
  }
  consolation=first?42:trial.hardDraw?24:15
 }
 const xp=won?Math.round((15+6*difficulty+6*stars)*(first?1.24:better?1:.39))+(freshRoute?18:0):consolation
 b.xp+=xp
 const after=getLevel(b.xp),flag=!won?(trial.draw?'和棋':'再试'):first?'初破':better?'新纪录':'精进'
 if(won||trial.draw||b.count===1||after>before)chronicle(s,title,desc,id,flag)
 const rank=mastery(s).rank
 const result={xp,level:after,up:after>before,first,better:!!better,rank,raised:rank>oldRank,award:flag,stars,score}
 if(won)rewardTrial(s,id,first,stars)
 celebrateTrial(id,trial,result)
 return result
}
export function today(s,key=dateKey()){
 let k=String(key)
 if(!s.days[k]){
  const r=random(key),pool=school.map(a=>a.id),arts=[]
  for(let i=0;i<3;i++)arts.push(...pool.splice(Math.floor(r()*pool.length),1))
  s.days[k]={arts,done:{}}
  for(let n of Object.keys(s.days).slice(0,-28))delete s.days[n]
 }
 return s.days[k]
}
export function archive(slot=KEY){
 const s=fresh()
 let allowed=true,conflict=false,reference=null,reloading=false,protectedCopy=false
 try{
  reference=localStorage.getItem(slot)
  protectedCopy=reference!==null
  const json=JSON.parse(reference)
  if(json?.v===2){
   Object.assign(s,json);protectedCopy=false
  }
  if(protectedCopy)allowed=false
 }catch{allowed=false}
 function commit(next,replace=false){
  // A second window can have saved work since we opened this one. Keep
  // its copy intact, and leave this window's copy available for export.
  try{
   const current=localStorage.getItem(slot)
   conflict=current!==reference
   if(conflict){allowed=false;return false}
   if(protectedCopy){
    if(!replace)return false
    localStorage.setItem(slot+'-recovery-'+Date.now(),reference)
   }
   const text=JSON.stringify(next)
   if(text!==current)localStorage.setItem(slot,text)
   reference=text;allowed=true;protectedCopy=false
   return true
  }catch{allowed=false;return false}
 }
 function save(){return reloading||commit(s)}
 function replace(incoming){
  // Commit the entire replacement in a single write. The running world
  // still owns the old state until reload, including its pagehide saves.
  if(reloading||!commit({...fresh(),...incoming,wish:s.wish,leafAt:s.leafAt,fallen:s.fallen},true))return false
  reloading=true
  return true
 }
 function checkOtherTab(){
  if(reloading)return false
  try{
   conflict=reference!==localStorage.getItem(slot)
   if(conflict)allowed=false
  }catch{}
  return conflict
 }
 return {s,save,replace,checkOtherTab,get unreadable(){return protectedCopy},get allowed(){return allowed},get conflict(){return conflict}}
}
export function dye(a,b,f){
 const channels=k=>[1,3,5].map(j=>parseInt(k.slice(j,j+2),16))
 const a1=channels(a),b1=channels(b)
 return '#'+a1.map((v,i)=>Math.round(v*(1-f)+b1[i]*f).toString(16).padStart(2,'0')).join('')
}
export function savedDyes(s){
 return [...new Set([s.color,...(Array.isArray(s.dyes)?s.dyes:[])].filter(v=>typeof v==='string'&&/^#[\da-f]{6}$/i.test(v)&&!available(s).some(k=>k.color===v)))].slice(0,4)
}
export const guardianDyes=[
 {name:'熔金',color:'#ec782f'},{name:'冰绡',color:'#63d8ed'},
 {name:'孔雀翎',color:'#168686'},{name:'月下藤',color:'#ad73de'}
]
export function available(s){
 const raw=[{name:'朱绫',color:'#cc4334'},{name:'青黛',color:'#36747a'},{name:'松烟',color:'#394065'}]
 return [...raw,...dyes.filter((_,i)=>Array.isArray(s.modes?.vault?.ink)&&s.modes.vault.ink.includes(i)),...pigment.filter(a=>s.found[a.id]),...islands.filter(a=>s.found[a.id]).map(k=>({color:k.color,name:k.tint})),
  ...guardianDyes.filter((_,i)=>Number(s.modes?.abyss?.levels?.[i])>0)]
}
