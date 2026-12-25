// Portable archive for local rebuilding, without dependencies or browser profiles.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {join,basename,dirname} from 'node:path'
const root=fileURLToPath(new URL('..',import.meta.url)),base=basename(root)
process.chdir(root)
const version=JSON.parse(fs.readFileSync('package.json')).version
const chapter='剑气长城'
const movie='鲸海纪元-v'+version+'-'+chapter+'.mp4'
const manifest='gallery/'+chapter+'-v'+version+'.json'
const digest=path=>createHash('sha256').update(fs.readFileSync(path)).digest('hex')
if(!fs.existsSync(manifest)||!fs.existsSync('gallery/'+movie))throw Error('缺少本版视频，请运行 npm run release')
const tag=JSON.parse(fs.readFileSync(manifest))
if(tag.v!==version||tag.game!==digest('dist/沧澜书院.html')||tag.video!==digest('gallery/'+movie))throw Error('游戏与演示版本不一致，请运行 npm run release')

const html='剑气长城-v'+version+'.html'
if(digest('dist/'+html)!==tag.game)throw Error('独立页面与封版校验不符')
const keep=['package-lock.json','package.json','README.md','.gitignore','review/验证记录.md']
const pick=(dir,re)=>{for(const file of fs.readdirSync(dir))if(re.test(file))keep.push(join(dir,file))}
pick('src',/\.(js|css|html|webp)$/)
pick('full',/\.webp$/)
pick('cast',/\.webp$/)
pick('portraits',/\.(webp|png)$/)
pick('score',/\.mp3$/)
pick('art',/\.(webp|md|txt|wav)$/)
pick('tests',/\.test\.js$|^(own-tour|ling-island-tour|lingqi-tour|mentor-tour|curriculum-play|portrait-tour|score-tour|ward-playbook|front-days|front-tour|starlight-tour|legion-check|region-face-tour|lingyou-tour|clay-tour|tress-tour|rampart-tour|mirror-tour|siege-tour|zodiac-tour|shouque-standalone)\.mjs$/)
pick('tools',/^(portrait-book|roster-prints|server|rooms|build|xinghuo-film|siege-preview|siege-shoot|package)\.mjs$/)
function pack(directory,base,entries,name){
 const dest=join(root,'dist',name+'.zip')
 const stage=join(root,'tmp','pack-'+process.pid+'.zip')
 fs.mkdirSync('tmp',{recursive:true})
 const options={cwd:directory,stdio:'pipe'}
 execFileSync('zip',['-q','-X','-8',stage,'-@'],{...options,input:entries.map(p=>base+'/'+p).join('\n')+'\n'})
 // macOS Info-ZIP stores UTF-8 names with no language flag when -X is
 // used. Mark them consistently in both headers so other readers resolve
 // the Chinese page, art, and relative links without locale heuristics.
 const data=fs.readFileSync(stage)
 const tail=data.length-22,u16=offset=>data.readUInt16LE(offset),u32=offset=>data.readUInt32LE(offset)
 if(u32(tail)!==0x06054b50||u16(tail+10)!==entries.length)throw Error('unexpected archive directory')
 const expected=new Set(entries.map(p=>base+'/'+p))
 const mark=at=>data.writeUInt16LE(u16(at)|0x800,at)
 let at=u32(tail+16)
 for(let i=0;i<entries.length;i++){
  const local=u32(at+42),len=u16(at+28)
  if(u32(at)!==0x02014b50||u32(local)!==0x04034b50)throw Error('unexpected ZIP header')
  const name=data.subarray(at+46,at+46+len)
  if(!name.equals(data.subarray(local+30,local+30+u16(local+26)))||!expected.delete(name.toString('utf8')))throw Error('unexpected ZIP path')
  mark(at+8);mark(local+6)
  at+=46+len+u16(at+30)+u16(at+32)
 }
 fs.writeFileSync(stage,data)
 execFileSync('unzip',['-tqq',stage],options)
 fs.renameSync(stage,dest)
 console.log(basename(dest),entries.length,'files',fs.statSync(dest).size,'bytes')
}

const key='鲸海纪元-v'+version+'-剑气长城'
const plates=['六艺师徒','二十五岛主','照影二十相'].map(s=>s+'-v'+version+'.jpg')
const volume='定妆对照-v'+version+'.html'
const newPhoto='御灵岛主-祁逐浪.png'
const temp=fs.mkdtempSync(join(root,'tmp','standalone-'))
try{
 fs.mkdirSync(join(temp,key))
 for(const [from,to] of [['dist/'+html,html],['gallery/'+movie,movie],['gallery/'+newPhoto,newPhoto],['gallery/'+volume,volume],...plates.map(f=>['gallery/'+f,f]),['review/启程指南.txt','启程指南.txt']])
  fs.copyFileSync(from,join(temp,key,to))
 pack(temp,key,[html,movie,newPhoto,volume,...plates,'启程指南.txt'],key)
}finally{fs.rmSync(temp,{recursive:true,force:true})}
keep.push('review/启程指南.txt','review/御灵岛主-提示词.txt')
pack(dirname(root),base,keep.sort(),'剑气长城-v'+version+'-源码')
