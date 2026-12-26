import {build} from 'esbuild'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,rmSync,cpSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const location=resolve(process.argv[2]||'../xinghai-site')
const pages=process.argv.includes('--pages')
const out=pages?location:join(location,'public')
mkdirSync(out,{recursive:true})
const asset=join(out,'a')
if(existsSync(asset)){
 if(!existsSync(join(out,'credits.txt')))throw Error('This is not a Jinghai web export')
 rmSync(asset,{recursive:true})
}
execFileSync(process.execPath,['tools/build.mjs','--web'],{env:{...process.env,JINGHAI_WEB:out},stdio:'inherit'})
if(!pages){
 await build({entryPoints:['tools/tide-worker.mjs'],bundle:true,target:'es2022',format:'esm',treeShaking:true,outfile:join(location,'worker/bridge.mjs')})
}
for(const lang of ['en','cn']){
 const file=join(out,lang+'.html')
 const page=readFileSync(file,'utf8')
 if(pages){
  const path='/jinghai-chronicles/'
  const html=page.replaceAll('__BASE__',path).replaceAll('__ORIGIN__','https://hoangyen341999-cloud.github.io'+path)
  mkdirSync(join(out,lang),{recursive:true})
  writeFileSync(join(out,lang,'index.html'),html)
  if(lang==='cn')writeFileSync(join(out,'index.html'),html)
 }else writeFileSync(join(location,'worker',lang+'.html'),page)
 rmSync(file)
}
if(pages)writeFileSync(join(out,'.nojekyll'),'')
