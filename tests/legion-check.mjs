import {build} from 'esbuild'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

mkdirSync('tmp/legion',{recursive:true})
const script=`
import {legionView} from './src/legion.js'
import {fronts,newWar,enlist,tickField} from './src/front-rules.js'
const w=newWar()
let stage
window.mount=(id,lite=false)=>{
 if(stage)stage.dispose()
 const s={quality:lite?'lite':'high',modes:{},color:'#c94e35'}
 const host=document.querySelector('#view')
 const site=fronts[id]
 const w=newWar(),g=enlist(w,site)
 stage=legionView(host,s,site)
 window.play=(ticks,cmd={},relic=false)=>{
  w.relic=g.relic=relic
  for(let i=0;i<ticks;i++)tickField(g,site,1/60,cmd,w)
  stage.draw(g,1/60)
  const stats=stage.stats()
  return {t:g.t,active:g.guards.length+g.enemies.length,stats,aim:stage.pick(innerWidth*.5,innerHeight*.5,false)}
 }
 window.perf=async n=>{
  const start=performance.now()
  for(let i=0;i<n;i++){
   tickField(g,site,1/60,{attack:true},w)
   await new Promise(requestAnimationFrame)
   stage.draw(g,.016)
  }
  return n*1000/(performance.now()-start)
 }
 window.closeIn=()=>{stage.setClose(true);stage.draw(g,.08);stage.draw(g,.08);stage.draw(g,.08);stage.draw(g,.08);stage.draw(g,.08)}
 window.wide=()=>{stage.setClose(false);for(let i=0;i<6;i++)stage.draw(g,.08)}
 window.lockTest=()=>{
  const unique=new Set()
  for(let y=12;y<innerHeight;y+=21)for(let x=12;x<innerWidth;x+=24){
   const point=stage.pick(x,y)
   const enemy=g.enemies.find(u=>u.x===point.x&&u.z===point.z)
   if(enemy)unique.add(enemy.id)
  }
  return unique.size
 }
 window.g=g
 return window.play(24)
}
window.drop=()=>{stage.dispose();stage.dispose();return document.querySelectorAll('canvas').length}
`
const run=await build({stdin:{contents:script,resolveDir:process.cwd(),loader:'js'},bundle:true,format:'iife',write:false,loader:{'.webp':'dataurl','.png':'dataurl'}})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1572,height:876}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()!=='debug')console.log(m.text().slice(0,1000))})
 await page.setContent('<!doctype html><style>html,body,#view{position:absolute;inset:0;margin:0}</style><main id="view"></main>')
 await page.addScriptTag({content:run.outputFiles[0].text})
 const shot=async name=>page.screenshot({path:'tmp/legion/'+name+'.jpg',type:'jpeg',quality:94})
 const start=await page.evaluate(()=>mount(0));console.log(start)
 assert(Math.abs(start.aim.z-2.42)<.05)
 assert(await page.evaluate(()=>lockTest())>18)
 await shot('snow'); await page.evaluate(()=>closeIn()); await shot('close')
 assert(await page.evaluate(()=>lockTest())>12)
 await page.evaluate(()=>wide())
 console.log(await page.evaluate(()=>play(94,{z:-1,attack:true})))
 await shot('fight');await page.evaluate(()=>closeIn()); await shot('closefight');await page.evaluate(()=>wide())
 console.log(await page.evaluate(()=>play(127,{attack:true})))
 await shot('blast')
 console.log(await page.evaluate(()=>play(10,{power:true},true)))
 await shot('relic')
 if(!process.argv.includes('--fast')){
  console.log(await page.evaluate(()=>mount(1)))
  await shot('maple')
  console.log(await page.evaluate(()=>play(73,{attack:true,weapon:'bow'})))
  await shot('archery')
  console.log('fps',await page.evaluate(()=>perf(70)))
  for(const [id,name] of [[3,'fire'],[4,'sea'],[6,'night'],[7,'jade']]){
   console.log(await page.evaluate(id=>mount(id),id))
   await shot(name)
  }
  await page.setViewportSize({width:390,height:844})
  console.log(await page.evaluate(()=>mount(1,true)))
  await shot('mobile');await page.evaluate(()=>closeIn());await shot('mobileclose');assert(await page.evaluate(()=>lockTest())>4)
 }
 assert.equal(await page.evaluate(()=>drop()),0)
 assert.deepEqual(errors,[])
}finally{await browser.close()}

