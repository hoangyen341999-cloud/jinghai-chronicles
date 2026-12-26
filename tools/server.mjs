import {createServer} from 'node:http'
import {readFileSync,createReadStream,statSync,mkdirSync,readdirSync,existsSync} from 'node:fs'
import {join,dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFile} from 'node:child_process'
import {homedir,networkInterfaces} from 'node:os'
import {rooms} from './rooms.mjs'
import {market} from './market.mjs'

const lan=process.argv.includes('--lan')
const host='127.0.0.1',port=Number(process.env.PORT)||(lan?4266:4265)
const url='http://'+host+':'+port+'/'
function gameFile(){
 if(process.env.LINGXIAO_HTML)return resolve(process.env.LINGXIAO_HTML)
 const here=dirname(fileURLToPath(import.meta.url))
 const siblings=readdirSync(here).filter(name=>/^剑气长城-v\d+\.\d+\.\d+\.html$/.test(name))
 if(siblings.length===1)return join(here,siblings[0])
 if(siblings.length>1)throw Error('同目录有多个游戏版本，请用 LINGXIAO_HTML 指定文件。')
 const pkg=join(here,'..','package.json')
 if(!existsSync(pkg))throw Error('请把同游服务和本版剑气长城 HTML 放在同一目录。')
 const version=JSON.parse(readFileSync(pkg)).version
 return join(here,'..','dist','剑气长城-v'+version+'.html')
}
const file=gameFile()
const launch=process.argv.includes('--open')
const networks=Object.values(networkInterfaces()).flat().filter(n=>n.family==='IPv4'&&!n.internal)
const networkURL=net=>'http://'+net.address+':'+port+'/'
const publicURL=process.env.PUBLIC_URL?new URL(process.env.PUBLIC_URL):null
if(publicURL&&(publicURL.protocol!=='https:'||publicURL.href!==publicURL.origin+'/'))throw Error('PUBLIC_URL 只接受 HTTPS 根地址，例如 https://game.example.org/')
const share=publicURL?.href||(lan&&networks.length?networkURL(networks[0]):'')
const dbPath=process.env.LINGXIAO_DB||join(homedir(),'.lingxiao','market.sqlite')
if(dbPath!==':memory:')mkdirSync(dirname(dbPath),{recursive:true,mode:0o700})
process.umask(0o077)
const shop=market(dbPath),village=rooms(Date.now,shop,share)
setInterval(village.sweep,10000).unref()
const info=()=>{
 console.log('剑气长城 · 凌霄篇 '+url)
 if(publicURL)console.log('经 HTTPS 反向代理访问 '+publicURL.href)
 if(lan)console.log('仅在可信局域网中使用。朋友打开下方地址后，还要填写你在游戏中创建的同游码。')
 if(lan)for(const net of networks)console.log('同一局域网的玩家可打开 '+networkURL(net))
 if(launch&&process.platform==='darwin')execFile('/usr/bin/open',[url])
}
function serve(req,res){
 if(req.url==='/room')return village.handle(req,res)
 if(!['HEAD','GET'].includes(req.method)){res.writeHead(405);res.end();return}
 if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return}
 // The source tree, secrets and SQLite files must never be mounted as static assets.
 if(req.url?.split('?')[0]!=='/'){res.writeHead(404);res.end();return}
 try{
  const {size}=statSync(file)
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Length':size,
   'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
   'Content-Security-Policy':"base-uri 'none'; object-src 'none'; frame-ancestors 'none'; connect-src 'self' data: blob:"})
  if(req.method==='HEAD'){res.end();return}
  const stream=createReadStream(file)
  stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res)
 }catch{
  res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8'})
  res.end('未找到发布文件，请在项目目录运行 npm run build。')
 }
}
const server=createServer({requestTimeout:15000,headersTimeout:10000},serve)
server.on('error',async e=>{
 shop.close()
 if(e.code==='EADDRINUSE'){
  try{
   const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(3200)})
   if(!lan&&res.ok&&Buffer.from(await res.arrayBuffer()).equals(readFileSync(file))){info();return}
  }catch{}
  console.error('本机端口已被其他程序或不同版本占用。可以直接打开 dist 里的独立 HTML。')
 }else console.error(e.message)
 process.exitCode=1
})
server.listen(port,lan?'0.0.0.0':host,()=>{
 info()
 console.log('联机账本 '+dbPath)
 console.log(lan?'按 Control + C 停止同游服务。':'游戏中请保留此终端。关闭后，运行 npm start 可以重开。')
})
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(()=>shop.close()))
