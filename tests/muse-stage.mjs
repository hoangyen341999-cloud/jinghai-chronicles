import {chromium} from 'playwright'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const script=buildSync({entryPoints:['src/muse-stage.js'],bundle:true,write:false,format:'iife',globalName:'Muse',loader:{'.webp':'dataurl'}}).outputFiles[0].text
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage()
 p.on('pageerror',e=>console.log('err',e.message,e.stack.slice(0,200)))
 p.on('console',e=>{if(['warning','error'].includes(e.type()))console.log('!',e.text().slice(0,160))})
 await p.setContent('<style>body{margin:0;background:#001327}#test,.mu-stage,.mu-overlay,.mu-horizon{position:absolute;inset:0;width:100%;height:100%;background-position:center 45%;background-size:cover}</style><div id=test></div>')
 await p.addScriptTag({content:script})
 await p.evaluate(()=>{const t=performance.now();window.p=Muse.theater(document.getElementById('test'));window.cost=performance.now()-t})
 for(let [w,h,a,b] of [[1440,900,114,803],[390,844,157,730],[812,375,60,319]]){
  await p.setViewportSize({width:w,height:h})
  console.log(w,await p.evaluate(([a,b])=>{const t=performance.now();window.p.resize(a,b,'solo');window.p.render(.03);return [cost,performance.now()-t,window.p.stage,window.p.lanes[0]]},[a,b]))
  await p.waitForTimeout(500)
  await p.screenshot({path:'tmp/muse-visual-'+w+'.jpg',quality:95})
 }
}finally{await b.close()}
