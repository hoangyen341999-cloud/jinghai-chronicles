import {build} from 'esbuild'
import {linkSync,unlinkSync,existsSync,readFileSync,writeFileSync,renameSync,mkdirSync,readdirSync} from 'node:fs'
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const read=p=>readFileSync(p,'utf8')
const dir='node_modules/@fontsource/'
const brush=dir+'ma-shan-zheng/'
import {createHash} from 'node:crypto'
import {join,extname,resolve,basename} from 'node:path'
const web=process.argv.includes('--web')
const out=resolve(process.env.JINGHAI_WEB||'tmp/web')
const folder=join(out,'a')
if(web)mkdirSync(folder,{recursive:true})
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,14)
function asset(b,ext){
 const key=hash(b)+ext
 writeFileSync(join(folder,key),b)
 return 'a/'+key
}
const data=(path,type)=>web?asset(readFileSync(path),extname(path)):'data:'+type+';base64,'+readFileSync(path).toString('base64')
const fontFace=(name,path)=>'@font-face{font-family:'+name+';font-display:swap;src:url('+data(path,'font/woff2')+') format("woff2");}'
import {roster} from '../src/cast-data.js'
const targets=Array.from(roster.map(r=>r[1]).join('')+'鲸海纪元剑气长城云起篇凌霄机巧偃师招式剑随身法海市风雷羽翼云间同游普通魔族入侵故人灯渡十岛守最后一盏回音执者启程入海旧梦今朝山河有信来日听潮礼乐射御书数星鲸回音风举潮生弦动山海百步穿杨乘云逐浪落笔成章斗转星移以礼相迎一剑凌霄灯火长明破阵归来云开见月踏雪寻梅银河入梦和鸣知节星河流转十岛安澜印群英录问学'+'凌霄飞霜望岳晚荷山海化星十岛烽火长明星一点清明鲸海纪元沧澜书院剑气长城沈雁回阿弦顾野陆照霜守城手记人间天又青重走此日礼乐射御数南山听潮阁松下弈归字帖归潮阵星垣寻风竹林试锋').map(s=>s.codePointAt(0))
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
const options=web?{outdir:out,assetNames:'a/[hash]',publicPath:'',entryNames:'jinghai',metafile:true}:{}
const js=await build({entryPoints:['src/main.js'],bundle:true,write:false,target:'es2020',minify:true,loader:{'.webp':'dataurl','.png':'dataurl','.wav':'dataurl','.mp3':'dataurl','.glb':'binary','.webm':'dataurl','.woff2':'dataurl'},legalComments:'inline',...options,...(web?{loader:{'.webp':'file','.png':'file','.glb':'file','.wav':'file','.mp3':'file','.webm':'file','.woff2':'file'}}:{})})
if(web){
 const base=read('src/index.html').replaceAll('__VERSION__',JSON.parse(read('package.json')).version)
 const css=asset(fonts.replaceAll("url(a/","url(")+readdirSync('src').filter(x=>x.endsWith('.css')).sort().map(x=>read('src/'+x)).join('\n'),'.css')
 const soundtrack=readdirSync('score').filter(x=>x.endsWith('.mp3')).map(x=>'<script id="score-'+x.slice(0,-4)+'" type="application/octet-stream" data-url="'+asset(readFileSync('score/'+x),'.mp3')+'"></script>').join('')
 let code
 for(const f of js.outputFiles){
   if(f.path.endsWith('.js'))code=asset(f.contents,'.js')
   else writeFileSync(f.path,f.contents)
 }
 const licenses=[brush+'LICENSE',dir+'cinzel/LICENSE','node_modules/three/LICENSE'].map(read).join('\n')
 writeFileSync(join(out,'credits.txt'),licenses)
 const painting=asset(await sharp('art/starwar.webp').resize({width:1000}).webp({quality:78}).toBuffer(),'.webp')
 const markup=base.replace('<style>/*STYLE*/</style>','<link rel="stylesheet" href="'+css+'"><link rel="preload" as="script" href="'+code+'">')
  .replace('<main id="ocean">',()=>soundtrack+'<main id="ocean">')
  .replace('<script>/*GAME*/</script>',()=>'<script src="'+code+'" onload="document.getElementById(&quot;sea-loader&quot;)?.remove()" onerror="document.getElementById(&quot;retry-game&quot;).hidden=false"></script>')
 const emblem=read('src/index.html').match(/href="data:image\/svg\+xml,([^"]+)"/)[1]
 const appIcons=[]
 for(const size of [192,512]){
  const png=await sharp(Buffer.from(decodeURIComponent(emblem))).resize(size,size).png().toBuffer()
  appIcons.push({src:asset(png,'.png'),sizes:size+'x'+size,type:'image/png'})
 }
 for(const en of [false,true]){
  const lang=en?'en':'cn',title=en?'Jinghai Chronicles · Skyward':'鲸海纪元 · 剑气长城'
  const info=en?'Sail with friends, challenge the Sky Titan, spar and trade in a world of floating islands.':'千山乘风，双星合铸。邀请朋友共游鲸海、组队伏魔、切磋交易。'
  const loader='<aside id="sea-loader" style="position:fixed;inset:0;z-index:100000;display:grid;place-content:center;text-align:center;background:linear-gradient(#031b2820,#05273690),url('+painting+') center/cover;color:#fff8dd;font-family:Georgia,serif"><strong style="font-size:clamp(24px,5.5vw,68px);text-shadow:0 2px 18px #082635">'+title+'</strong><span style="margin:16px 0;letter-spacing:.18em;font-size:13px">'+(en?'Opening the sea scroll…':'正在铺开山海长卷…')+'</span><button id="retry-game" hidden onclick="location.reload()">'+(en?'Reconnect':'重新连接')+'</button></aside>'
  writeFileSync(join(out,lang+'.webmanifest'),JSON.stringify({
   name:title,short_name:en?'Jinghai':'鲸海纪元',lang:en?'en':'zh-CN',start_url:'./'+lang+'/',scope:'./',display:'fullscreen',
   background_color:'#0a3446',theme_color:'#0d5068',icons:appIcons
  }))
  const html=markup.replace('<head>','<head><base href="__BASE__"><link rel="manifest" href="'+lang+'.webmanifest"><link rel="apple-touch-icon" href="'+appIcons[0].src+'"><meta name="description" content="'+info+'"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+info+'"><meta property="og:image" content="__ORIGIN__'+painting+'">').replace('<body>',()=>'<body>'+loader).replace('lang="zh-CN"',en?'lang="en"':'lang="zh-CN"').replace('<title>鲸海纪元 · 剑气长城 · 凌霄篇','<title>'+title)
  writeFileSync(join(out,lang+'.html'),html)
 }
 console.log(code,'·',js.outputFiles.length,'game assets')
 process.exit(0)
}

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
const versioned='dist/剑气长城-v'+JSON.parse(read('package.json')).version+'.html'
if(existsSync(versioned))unlinkSync(versioned)
try{linkSync('dist/沧澜书院.html',versioned)}catch{writeFileSync(versioned,page)}
console.log((Buffer.byteLength(page)/1e6).toFixed(2)+' MB · dist/沧澜书院.html')
