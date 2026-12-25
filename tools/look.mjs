import {chromium} from 'playwright'
import {build} from 'esbuild'
const script=await build({stdin:{contents:`import {createWorld} from './src/world.js'
import {art} from './src/images.js'
let im={}
Promise.all(Object.entries(art).map(([k,v])=>{let img=new Image;img.src=v;im[k]=img;return img.decode()})).then(()=>{
 window.state={color:'#c63728',found:{},quality:'high'}
 window._world=createWorld(document.querySelector('canvas'),im,state,{active:()=>true,spot(){},arrive(){},bonus:()=>0,save(){},sfx(){},hud(){},toast(){}})
 _world.draw(.016);window.ready=true
})`,resolveDir:process.cwd()},bundle:true,write:false,loader:{'.webp':'dataurl'}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1440,height:856}});p.setDefaultTimeout(8000)
p.on('console',m=>console.log(m.type(),m.text().slice(0,450))).on('pageerror',e=>console.log(e.stack.slice(0,350)))
await p.setContent('<style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas/>')
await p.addScriptTag({content:script.outputFiles[0].text})
await p.waitForFunction(()=>window.ready)
for(let [i,a] of Object.entries([null,{night:1},{id:'plaza'},{id:'music'},{id:'ward'},{id:'tower'},{id:'tree'},{id:'ride'},{id:'gate',pitch:-.09,zoom:7}])){
 await p.evaluate((a)=>{
   if(!a)return
   state.night=!!a.night
   if(a.id==='ride')_world.setIdle('ride')
   else{_world.setIdle('');_world.go(a.id||'gate',true);Object.assign(_world.p,a)}
   _world.draw(.016)
 },a)
 await p.waitForTimeout(180)
 await p.screenshot({path:'tmp/world'+i+'.jpg',quality:93})
}
await p.evaluate(()=>_world.free())
}finally{await browser.close()}
