// Run grove-tree, grove-paw, grove-spore and grove-gallery first.
import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const base='tmp/grove/',out=base+'frames'
fs.mkdirSync(out,{recursive:true})
let at=0
for(const [source,start,end] of [['tree',0,240],['paw',0,72],['spore',0,240],['paw',72,192],['bloom',0,48]]){
 for(let i=start;i<end;i++){
  const name=v=>String(v).padStart(4,'0')+'.jpg'
  const path=out+'/'+name(at++)
  if(fs.existsSync(path))fs.unlinkSync(path)
  fs.linkSync(base+source+'/'+name(i),path)
 }
}
assert.equal(at,720)
const captions=[
 [10,79,'鲸海纪元　·　沧澜书院','巨木之森'],
 [89,149,'双叠飞泉','循着水声，御剑穿林'],
 [161,233,'天光顶　·　离地一百三十五米','飞到树冠上看云海'],
 [246,305,'林间同行','小白，跟我来'],
 [318,400,'蘑菇世界　·　地心溪谷','天色暗了，蘑菇亮了'],
 [415,475,'星河菌与月白伞','飞过会发光的伞褶'],
 [489,546,'五伞合鸣','落上菌伞，听见五个音'],
 [555,662,'山海藏珍　·　溪月匣','带走一盏月伞灯'],
 [673,719,'鲸海纪元　·　双林奇境','八关之后，石上生花']
]
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1920,height:1080},offline:true})
 await p.setContent(`<style>html,body{background:none;margin:0}main{position:absolute;inset:0;color:#fff9e8;background:radial-gradient(ellipse 1090px 330px at 6% 99%,#021428d9,#04182955 54%,transparent);font:600 55px/1.45 "Songti SC",serif;text-shadow:0 2px 6px #051421,0 0 19px #00151e;letter-spacing:.078em}div{position:absolute;bottom:7%;left:5.3%}b{font-size:26px;line-height:1.4;display:flex;color:#ffdd97;gap:16px;align-items:center;letter-spacing:.145em;margin-bottom:9px}b:before{content:"";width:11px;height:11px;transform:rotate(45deg);border:2px solid #ffda95;box-shadow:inset 0 0 0 2px #0b2138;background:#ffda95}span{display:block}</style><main><div><b></b><span></span></div></main>`)
 for(const [i,[,,tag,line]] of captions.entries()){
  await p.evaluate(([label,name])=>{
   document.querySelector('b').textContent=label
   const title=document.querySelector('span')
   title.textContent=name;title.style.fontSize=name.length<=5?'79px':'55px'
  },[tag,line])
  await p.screenshot({path:base+'tag'+i+'.png',omitBackground:true})
 }
}finally{await b.close()}
execFileSync(process.execPath,['tools/grove-score.mjs'])
const filter=captions.map(([start,end],i)=>'['+(i?'v'+i:'0:v')+']['+(i+1)+':v]overlay=enable=between(n\\,'+(start+1)+'\\,'+(end+1)+')[v'+(i+1)+']').join(';')+';[v9]fade=t=in:d=0.25,fade=t=out:st=29.65:d=.35[final]'
const cards=captions.flatMap((_,i)=>['-i',base+'tag'+i+'.png'])
execFileSync('ffmpeg',['-y','-hide_banner','-loglevel','error','-framerate','24','-i',out+'/%04d.jpg',...cards,'-i',base+'score.wav','-filter_complex',filter.replace('d=.35','d=0.35'),'-map','[final]','-map','10:a','-t','30','-r','24','-pix_fmt','yuv420p','-c:v','libx264','-crf','17','-preset','fast','-threads','5','-c:a','aac','-b:a','192k','-ar','48000','-af','volume=-3dB,afade=t=out:st=29.45:d=0.55','-movflags','+faststart',base+'grove.mp4'])
fs.copyFileSync(base+'grove.mp4','gallery/双林奇境.mp4')
console.log('720 frames · gallery/双林奇境.mp4')
