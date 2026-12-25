import {buildSync} from 'esbuild'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
mkdirSync('tmp',{recursive:true})
const js=buildSync({stdin:{contents:`
 import {createWorld} from './src/desk-world.js'
 import {basePaper} from './src/desk-paper.js'
 import {lines,hand,allowed,tower,analyze,views,skyline} from './src/desk-rules.js'
 import {ink} from './src/desk-ink.js'
 import {studies} from './src/desk-studies.js'
 window.start=(id,level)=>{
 window.clean?.()
 const roots=document.querySelector('#host'),api={space:()=>({top:88,bottom:innerHeight-115,width:innerWidth,height:innerHeight})}
 const world=createWorld(roots,id,api)
 const state={id,view:-1,focus:-1,hover:-1,active:-1,hint:-1}
 if(id==='li'){
 const q=studies[level][0];state.q=q
 const g=lines(q.n,q.k),a=hand(g,q.moves),last=q.moves.at(-1)
 state.analysis={board:a,legal:allowed(g,a,last),last}
 }
 if(id==='shu'){
 const q=ink(level*8);state.q=q;state.paths=q.solution.map((a,i)=>i===0?a:[])
 }
 if(id==='math'){
 const q=tower(824771+level,level,0);state.q=q
 state.values=q.start.map((v,i)=>v||(i%7?q.answer[i]:0));state.analysis=analyze(q.n,state.values,q.clues)
 }
 state.paper=basePaper(id,state.q.n)
 world.redraw(state)
 window.side=()=>{
  state.view=0;state.axis=views(state.q.n)[0];state.visible=skyline(state.axis.map(i=>state.values[i]));world.redraw(state)
 }
 window.clean=()=>world.dispose()
 let count=0,stop=performance.now()+1500
 function tick(t){count++;if(t<stop)requestAnimationFrame(tick);else console.log(id,level,count,'frames')}
 requestAnimationFrame(tick)
 }
`,resolveDir:process.cwd()},bundle:true,write:false,minify:true}).outputFiles[0].text
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1360,height:820}})
 p.on('console',msg=>console.log(msg.type(),msg.text().slice(0,220)))
 p.on('pageerror',e=>console.error(e.message,e.stack.slice(0,450)))
 await p.setContent('<style>body{margin:0}.d-field,#host{position:absolute;inset:0;width:100%;height:100%}</style><div id="host"></div>')
 await p.addScriptTag({content:js})
 for(let key of process.argv.slice(2)){
  const [id,j]=key.split('-')
  await p.evaluate(([id,j])=>window.start(id,+j),[id,j])
  await p.waitForTimeout(1650);await p.screenshot({path:'tmp/desk-'+key+'.jpg',quality:91})
  if(id==='math'){await p.evaluate(()=>window.side());await p.waitForTimeout(1200);await p.screenshot({path:'tmp/desk-'+key+'side.jpg',quality:91})}
 }
}finally{await browser.close()}
