import {chromium} from 'playwright'
import {build} from 'esbuild'
import {writeFileSync} from 'node:fs'
const script=await build({stdin:{contents:`import * as T from 'three'
import {campus,crags,environment,groundMesh} from './src/land.js'
import {woods,drifting} from './src/nature.js'
import {floor} from './src/atlas.js'
${process.env.ACTORS?"import {createHero,makeWhale} from './src/hero.js'":''}
import {art} from './src/images.js'
let im={}
Promise.all(Object.entries(art).map(([k,v])=>{let img=new Image;img.src=v;im[k]=img;return img.decode()})).then(()=>{
 const renderer=new T.WebGLRenderer({antialias:true})
 renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 document.body.append(renderer.domElement)
 let scene=new T.Scene(),env=environment(scene,im),cam=new T.PerspectiveCamera(52,innerWidth/innerHeight,.1,470)
 let ground=groundMesh(im);scene.add(ground);crags(scene,im);campus(scene)
 let forest=woods(scene,im),drift=drifting(scene)
 ${process.env.ACTORS?"const hero=createHero(),whale=makeWhale();scene.add(hero.group,whale.group);hero.step(1,0,0);whale.step(2);whale.group.position.set(9,19,-22);whale.group.rotation.y=-.24;":""}
 window.look=(p)=>{
   const k={x:p[0],y:floor(p[0],p[2]),z:p[2]}
   cam.position.set(p[0],k.y+p[1],p[2]);cam.rotation.order='YXZ';cam.rotation.set(p[3],p[4],0)
   ${process.env.ACTORS?"hero.group.position.set(k.x-4*Math.sin(p[4]),floor(k.x-4*Math.sin(p[4]),k.z-4*Math.cos(p[4])),k.z-4*Math.cos(p[4]));hero.group.rotation.y=p[4];":""}
   env.step(cam,k,3,p[5]);forest.step(3);drift(3,k,p[5],1)
   renderer.render(scene,cam)
   console.log(JSON.stringify(renderer.info.render))
 }
 window.ready=true
})`,resolveDir:process.cwd()},bundle:true,write:false,loader:{'.webp':'dataurl'}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1280,height:756}});p.setDefaultTimeout(9000)
p.on('console',m=>console.log(m.type(),m.text().slice(0,680))).on('pageerror',e=>console.log(e.stack.slice(0,500)))
await p.setContent('<style>body{margin:0}</style>')
await p.addScriptTag({content:script.outputFiles[0].text})
await p.waitForFunction(()=>window.ready)
let k=0
for(let pose of [[0,2.6,34,-.13,0,0],[0,2.2,15,.062,.063,0],[7,4.5,1,-.15,-.75,0],[2,56,43,-.77,0,0],[0,2.32,34,-.08,0,1]]){
 await p.evaluate(q=>window.look(q),pose)
 await p.waitForTimeout(250)
 await p.screenshot({path:'tmp/angle'+k+++'.jpg',quality:94})
}
}finally{await browser.close()}
