import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {execFile} from 'node:child_process'

import {rooms} from './rooms.mjs'
import {networkInterfaces} from 'node:os'
const village=rooms(),lan=process.argv.includes('--lan')
setInterval(village.sweep,10000).unref()
const host='127.0.0.1',port=Number(process.env.PORT)||(lan?4246:4245)
const url='http://'+host+':'+port+'/'
const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version
const file=new URL('../dist/剑气长城-v'+version+'.html',import.meta.url)
const launch=process.argv.includes('--open')
const info=()=>{
 console.log('剑气长城 · '+url)
 if(lan)console.log('仅在可信局域网中使用。朋友进入下方地址后，还要填写你在游戏中创建的同游码。')
 if(lan)for(const net of Object.values(networkInterfaces()).flat())if(net.family==='IPv4'&&!net.internal)console.log('同一局域网的玩家可打开 http://'+net.address+':'+port+'/')
 if(launch&&process.platform==='darwin')execFile('/usr/bin/open',[url])
}
function serve(req,res){
 if(req.url==='/room')return village.handle(req,res)
 if(!['HEAD','GET'].includes(req.method)){res.writeHead(405);res.end();return}
 if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return}
 try{
  const page=readFileSync(file)
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Length':page.length})
  res.end(req.method==='HEAD'?undefined:page)
 }catch{
  res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8'})
  res.end('未找到发布文件，请在项目目录运行 npm run build。')
 }
}
const server=createServer(serve)
server.on('error',async e=>{
 if(e.code==='EADDRINUSE'){
  // Reuse a running copy only when it serves this exact build.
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
 console.log(lan?'按 Control + C 停止同游服务。':'游戏中请保留此终端。关闭后，运行 npm start 可以重开。')
})
