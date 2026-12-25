import { chromium } from 'playwright'
import { buildSync } from 'esbuild'
import { mkdirSync } from 'node:fs'
mkdirSync('tmp',{recursive:true})
const script=buildSync({stdin:{contents:`
import * as g from './src/ward-model.js'
import {makeWorld} from './src/ward-world.js'
let old=null
window.show=(map,busy)=>{
 old?.cleanup()
 const s=g.start({map})
 if(busy){
 s.gold=900
 g.build(s,3,'fire');g.build(s,6,'frost');g.build(s,1,'bow');g.build(s,7,'fire');g.build(s,5,'frost')
 g.upgrade(s,3,0);g.upgrade(s,3);g.upgrade(s,6,1)
 s.wave=5
 if(busy!=='preview'){g.sendWave(s);for(let i=0;i<340;i++)g.tick(s)}
 }
 old=makeWorld(document.body,s,{select:()=>{},cast:()=>{}})
 old.render(.018,0)
 return old.fallback
}
window.frame=(ms)=>old.render(ms/1000,performance.now()/1000)
`, resolveDir:process.cwd()},bundle:true,format:'iife',write:false,target:'es2020'}).outputFiles[0].text
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1360,height:820}})
p.on('pageerror',e=>console.log(e.message))
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,640))})
await p.setContent('<style>body,canvas{position:absolute;inset:0;margin:0;width:100%;height:100%;overflow:hidden}.wd-fx{pointer-events:none}.wd-pads{position:absolute;inset:0;display:none}</style>')
await p.addScriptTag({content:script})
for(let [i,busy] of [[0,false],[0,true],[1,true],[2,'preview'],[2,true]]){
 console.log('fallback',await p.evaluate(([i,b])=>window.show(i,b),[i,busy]))
 await p.waitForTimeout(340)
 await p.evaluate(()=>window.frame(30))
 await p.screenshot({path:'tmp/ward-scene'+i+(busy==='preview'?'preview':busy?'b':'')+'.jpg',quality:94})
}
console.log('time',await p.evaluate(async()=>{let t=performance.now();for(let n=0;n<30;n++){await new Promise(requestAnimationFrame);window.frame(70)}return (performance.now()-t)/30}))
}finally{await b.close()}
