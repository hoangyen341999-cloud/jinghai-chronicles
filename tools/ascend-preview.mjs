// Use after ascend-shoot.mjs. Package only after the complete film is decoded.
import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const v=JSON.parse(fs.readFileSync('package.json')).version,title='鲸海纪元 · 万相伏妖 v'+v
const dir='tmp/asc/',dest='gallery/鲸海纪元-v'+v+'-万相伏妖.mp4'
const game=fs.readFileSync('dist/沧澜书院.html')
assert.ok(game.includes('万相伏妖 v'+v))
const stamp=createHash('sha256').update(game).digest('hex')
for(let i=0;i<720;i++)assert.ok(fs.statSync(dir+'film/'+String(i).padStart(4,'0')+'.jpg').size>45000)
const labels=[
 [0,47,'鲸海纪元   /   沧澜书院','万相伏妖','title'],
 [48,119,'照影台   /   六套初相','从一张脸出发','mirror'],
 [120,185,'四十七项可调','眉眼之间，细到一笔','mirror'],
 [186,263,'花钿   /   簪钗   /   光影','转过身，看看夕照下的你','mirror'],
 [264,311,'镇妖窟   /   二十境','选守将，挑难度','right'],
 [312,341,'熔海','烬麟'],
 [342,371,'冰渊','玄霜螭'],
 [372,401,'云岫','雷翎鸾'],
 [402,431,'幽都','蚀月魇'],
 [432,491,'蚀梦','追着月光走','combat'],
 [492,551,'风雷阵','看准雷线，踏风闪避','combat'],
 [552,623,'破甲   /   反击','把最后一剑留给它','combat'],
 [624,687,'解开封印','灵玉入匣','loot'],
 [688,719,'鲸海纪元   /   沧澜书院','万相伏妖','end']
]
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1920,height:1080},offline:true})
 await p.setContent(`<style>
 body{background:none;margin:0;color:#fff9de}main{position:absolute;left:0;bottom:0;padding:174px 120px 76px 84px;min-width:800px;background:radial-gradient(ellipse closest-side at 32% 66%,#061627cf,#0613278c,transparent);text-shadow:0 2px 12px #031328,0 0 22px #041a2f}
 header{color:#ffdf99;font:600 28px/1.3 "PingFang SC",sans-serif;display:flex;align-items:center;gap:21px;letter-spacing:4px}
 header:before{content:"";width:56px;height:2px;background:#ffde82}
 strong{font:600 78px/1.55 "Songti SC","Kaiti SC",serif;letter-spacing:6px}
 small{position:absolute;top:55px;right:72px;font:500 24px/1.5 Georgia;color:#fff2cd;letter-spacing:2px;text-shadow:0px 0px 8px #09243f,0 2px 4px #021426}
 main:before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse at 19% 65%,#0313279f,transparent 64%)}
 .mirror{bottom:59px}.mirror strong,.combat strong,.right strong,.loot strong{font-size:53px;letter-spacing:4px}
 .combat{bottom:60px}.combat strong{font-size:46px}
 .right{left:auto;right:0;min-width:480px;background:radial-gradient(ellipse at 85% 74%,#171127c9,transparent 67%);padding-right:70px;text-align:right}
 .right:before,.loot:before{display:none}.right header{justify-content:end}
 .loot{top:0;bottom:auto;min-width:480px;padding:50px 110px 90px 76px;background:radial-gradient(ellipse at 13% 3%,#121b2cd4,transparent 72%)}
 .title{padding:117px 63px 45px 80px}.title strong,.end strong{font-size:83px;letter-spacing:11px}
 .title:after,.end:after{content:'v${v}';font:normal 44px Georgia;color:#ffe197;text-shadow:0 2px 8px #061327;letter-spacing:2px;padding-left:16px}
 .title~small,.end~small,.right~small,.loot~small{display:none}
 .mirror~small{left:46%;right:auto}.combat~small{top:91px}
 </style><main><header></header><strong></strong></main><small>v${v}</small>`)
 for(const [i,[,,tag,line,style]] of labels.entries()){
  await p.evaluate(([tag,line,style])=>{
   document.querySelector('main').className=style||''
   document.querySelector('header').textContent=tag
   document.querySelector('strong').textContent=line
  },[tag,line,style])
  await p.screenshot({path:dir+'caption'+i+'.png',omitBackground:true})
 }
}finally{await browser.close()}
execFileSync(process.execPath,['tools/ascend-score.mjs'])
const filter=labels.map(([start,end],i)=>'['+(i?'v'+i:'0:v')+']['+(i+1)+":v]overlay=enable='between(n,"+(start+1)+','+(end+1)+")'[v"+(i+1)+']').join(';')+';[v'+labels.length+']fade=t=in:d=0.2,fade=t=out:st=29.7:d=0.3[final]'
const cards=labels.flatMap((_,i)=>['-i',dir+'caption'+i+'.png'])
const out=dir+'ascend.mp4'
execFileSync('ffmpeg',['-y','-hide_banner','-loglevel','error','-framerate','24','-i',dir+'film/%04d.jpg',...cards,'-i',dir+'score.wav','-filter_complex',filter,'-map','[final]','-map',(labels.length+1)+':a','-t','30','-r','24','-pix_fmt','yuv420p','-c:v','libx264','-crf','17','-preset','fast','-threads','5','-c:a','aac','-b:a','192k','-ar','48000','-af','volume=-3dB,afade=t=out:st=29.45:d=0.55','-metadata','title='+title,'-metadata','comment='+stamp,'-movflags','+faststart',out])
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-i',out,'-map','0:v','-map','0:a','-f','null','-'])
fs.copyFileSync(out,dest)
fs.writeFileSync('gallery/万相伏妖-v'+v+'.json',JSON.stringify({v,title,game:stamp,video:createHash('sha256').update(fs.readFileSync(dest)).digest('hex'),fps:24,frames:720},null,2))
console.log('Verified',dest,stamp)
