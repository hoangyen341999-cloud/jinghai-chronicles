// Exercise full chapter progression through ordinary keyboard input.
// The reference solutions and deterministic replies are computed in Node.
// No writes to game state, no requests to #qa and no accelerated time.
import {chromium} from 'playwright'
import fs from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {session,yourMove,theirMove} from '../src/desk-session.js'
import {cursorOf} from '../src/desk-reader.js'
import {force} from '../src/desk-rules.js'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const path='tmp/ascend'+(process.env.VARIANT||''),t0=Date.now()
fs.writeFileSync(path+'.jsonl','')
const record=(kind,data={})=>fs.appendFileSync(path+'.jsonl',JSON.stringify({kind,when:new Date().toISOString(),t:+((Date.now()-t0)/1e3).toFixed(2),...data})+'\n')
const p=await b.newPage({viewport:{width:1184,height:720}})
p.setDefaultTimeout(8200)
p.on('pageerror',e=>record('error',{text:e.message.slice(0,180)})).on('console',m=>{if(m.type()==='error')record('error',{text:m.text().slice(0,140)})})
const act=(k,sel='a')=>p.locator('[data-'+sel+'="'+k+'"]:not([inert] *):visible').last().click()
const d=k=>act(k,'d'),shot=k=>p.screenshot({path:path+'-'+k+'.jpg',quality:89})
let count=0
const press=async(k,ms=82)=>{await p.keyboard.press(k);count++;await wait(ms)}
const walk=async(n,a,z)=>{
 let dx=z%n-a%n,dy=Math.floor(z/n)-Math.floor(a/n)
 for(let i=0;i<Math.abs(dx);i++)await press(dx<0?'ArrowLeft':'ArrowRight')
 for(let i=0;i<Math.abs(dy);i++)await press(dy<0?'ArrowUp':'ArrowDown')
}
const label=()=>p.locator('.fate').innerText()
try{
 await p.goto(new URL('../dist/沧澜书院.html',import.meta.url).href)
 await act('start');await wait(5400)
 if(!process.env.ARTS){
  await act('walk/plaza');await wait(4600)
  for(let id of ['west','east','star','north','south']){
   await press('m',340);await act('pin/'+id);await act('hop/'+id);await wait(1550)
   record('arrive',{id,rank:await label()})
  }
 }
 for(let id of (process.env.ARTS||'li shu math').split(' ')){
  await press('m',340);await act('direct/'+id)
  const first=Number(process.env.FIRST||0)
  if(first){await d('choose');await d('stage-'+first)}
  for(let i=first;i<(Number(process.env.LIMIT)||40);i++){
   await wait(570)
   const s=session(id,{seed:47,progress:{}},i),q=s.q
   if(id==='math'){
    for(let j=0;j<q.start.length;j++)if(!q.start[j])await press(String(q.answer[j]),315)
   }else if(id==='li'){
    while(!s.analysis.done){
     let n=force(s.g,s.analysis.board.slice(),s.analysis.last,1,q.target-s.count)[0]
     if(n===undefined)throw Error('No winning response '+i)
     const a=cursorOf(s)
     await press('ArrowLeft');await walk(q.n,a,n);await press('Enter',186)
     assert.ok(yourMove(s,n))
     if(!s.analysis.done){theirMove(s);await wait(730)}
    }
   }else{
    let cursor=0;await press('ArrowLeft')
    for(let path of q.solution){
     for(let n of path){
      await walk(q.n,cursor,n);await press('Enter',133);cursor=n
     }
     await wait(140)
    }
   }
   const award=p.locator('.d-award')
   await award.waitFor({timeout:5100})
   const text=await award.innerText()
   record('clear',{id,i,count,text})
   if(i%10===9||i===0)await shot(id+i)
   if(!text.includes('没有借助提示'))throw Error('unexpected stars '+text)
   await wait(920)
   if(i+1<(Number(process.env.LIMIT)||40))await d('next')
  }
  await press('Escape',440);await d('exit');await wait(2600)
  await press('j',690);await shot(id+'-progress');await press('Escape',350)
  record('chapter',{id,rank:await label(),count})
  await p.reload();await p.waitForSelector('#start:enabled')
  await act('start');await wait(1310)
  record('restored',{id,rank:await label()})
 }
 await press('m',410);await act('direct/dye');await wait(390)
 const free=await p.locator('input[type=color]').count()
 await shot('color');await press('Escape',320)
 await press('m',340);await act('direct/tower');await wait(5100)
 await shot('whales');await press('Escape',590);await act('night');await wait(3610)
 await shot('night');record('done',{count,free,rank:await label()})
 if(!process.env.ARTS){assert.equal(free,1);assert.match(await label(),/鲸海知己/)}
}catch(err){
 record('problem',{detail:err.message.slice(0,320)});await shot('issue');throw err
}finally{await b.close()}
