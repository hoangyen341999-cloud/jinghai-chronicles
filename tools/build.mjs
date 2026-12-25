import {build} from 'esbuild'
import {readFileSync,writeFileSync,renameSync,mkdirSync,readdirSync} from 'node:fs'
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const read=p=>readFileSync(p,'utf8')
const dir='node_modules/@fontsource/'
const brush=dir+'ma-shan-zheng/'
const data=(path,type)=>'data:'+type+';base64,'+readFileSync(path).toString('base64')
const fontFace=(name,path)=>'@font-face{font-family:'+name+';font-display:swap;src:url('+data(path,'font/woff2')+') format("woff2");}'
import {roster} from '../src/cast-data.js'
const targets=Array.from(roster.map(r=>r[1]).join('')+'群英录问学'+'凌霄飞霜望岳晚荷山海化星十岛烽火长明星一点清明鲸海纪元沧澜书院剑气长城沈雁回阿弦顾野陆照霜守城手记人间天又青重走此日礼乐射御数南山听潮阁松下弈归字帖归潮阵星垣寻风竹林试锋').map(s=>s.codePointAt(0))
let fonts=fontFace('Cinzel',dir+'cinzel/files/cinzel-latin-600-normal.woff2')
for(let block of read(brush+'400.css').split('/*')){
  if(!block.includes('unicode-range')) continue
  let ranges=block.split('unicode-range:')[1].split(';')[0].trim().split(',')
  if(!ranges.some(range=>{
    let [x,y]=range.split('U+')[1].split('-').map(s=>parseInt(s,16))
    return targets.some(t=>t>=x&&t<=(y??x))
  }))continue
  fonts+=fontFace('Brush',brush+block.match(/(files\/.+?woff2)/)[1]).slice(0,-1)+'unicode-range:'+ranges.join(',')+';}'
}
const art=readdirSync("art").filter(x=>x.endsWith(".webp")&&!x.includes("-")).map(x=>x.slice(0,-5))
writeFileSync("src/images.js","export const art={"+art.map(x=>x+":require('../art/"+x+".webp')").join(",")+"}")
const js=await build({entryPoints:['src/main.js'],bundle:true,write:false,target:'es2020',minify:true,loader:{'.webp':'dataurl','.png':'dataurl'},legalComments:'inline'})
let page=read('src/index.html').replaceAll('__VERSION__',JSON.parse(read('package.json')).version).replace('/*STYLE*/',()=>fonts+readdirSync('src').filter(x=>x.endsWith('.css')).sort().map(x=>read('src/'+x)).join('\n')).replace('/*GAME*/',()=>js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
const score=readdirSync('score').filter(x=>x.endsWith('.mp3')).sort().map(x=>
 '<script type="application/octet-stream" id="score-'+x.slice(0,-4)+'">'+readFileSync('score/'+x).toString('base64')+'</script>').join('')
page=page.replace('<main id="ocean">',()=>score+'<main id="ocean">')
page=page.replace('</body>',()=>'<template id="licenses">'+[brush+'LICENSE',dir+'cinzel/LICENSE','node_modules/three/LICENSE'].map(read).join('\n')+'</template></body>')
mkdirSync('dist',{recursive:true})
// Live previews only see complete builds, including if the build is interrupted.
const pending='dist/.canglan-'+process.pid+'.tmp'
writeFileSync(pending,page)
renameSync(pending,'dist/沧澜书院.html')
writeFileSync('dist/剑气长城-v'+JSON.parse(read('package.json')).version+'.html',page)
console.log((Buffer.byteLength(page)/1e6).toFixed(2)+' MB · dist/沧澜书院.html')
