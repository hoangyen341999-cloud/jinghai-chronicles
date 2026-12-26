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
const keep=[manifest,'package-lock.json','package.json','README.md','.gitignore','review/验证记录.md']
const pick=(dir,re)=>{for(const file of fs.readdirSync(dir))if(re.test(file))keep.push(join(dir,file))}
pick('src',/\.(js|css|html|webp|woff2|glb|wav|mp3|json)$/)
pick('full',/\.webp$/)
pick('cast',/\.webp$/)
pick('portraits',/\.(webp|png)$/)
pick('score',/\.mp3$/)
pick('art',/\.(webp|md|txt|wav|glb|woff2|mp3)$/)
pick('foley',/\.wav$/)
pick('tests',/\.test\.js$|^(upgrade-tour|afterlight-report|afterlight-tour|pine-tour|reading-tour|seminar|foley-live|archery-tour|lx-hub-tour|sword-field-play|sword-fixture|desk-play|soundscape-live|dialogue-tour|friends-tour|expedition|portrait-motion-review|poetry-school|lingxiao-realtime|wings-tour|mech-tour|titan-tour|lesson-inputs|yunqi-save|yunqi-tour|own-tour|ling-island-tour|lingqi-tour|mentor-tour|curriculum-play|portrait-tour|score-tour|ward-playbook|front-days|front-tour|starlight-tour|legion-check|region-face-tour|lingyou-tour|clay-tour|tress-tour|rampart-tour|mirror-tour|siege-tour|zodiac-tour|shouque-standalone)\.mjs$/)
pick('tools',/^(crew-build|market|portrait-book|roster-prints|server|rooms|build|xinghuo-film|siege-preview|siege-shoot|package)\.mjs$/)
pick('tools',/^(mech-forge\.py|tang-rubbing\.mjs|hero-[a-z-]+\.(?:mjs|py))$/)
pick('review',/\.(md|txt|log)$/)
for(const folder of ['ink','pine','range','可编辑人形实渲'])pick('review/'+folder,/\.(jpg|json|webp|png)$/)
pick('review/眼睑',/\.(png|json)$/)
pick('review/afterlight',/\.(html|webp|jpg|json)$/)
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
const portrait='御灵岛主-祁逐浪.png'
const stills=['三人同机位-v'+version+'.jpg','听潮阁-对话-v'+version+'.jpg','听潮阁-竖屏对话-v'+version+'.jpg','虞听澜-衣料与动作-v'+version+'.jpg','虞听澜-三视图.png']
const guide=['启程指南.txt','同游启动.txt','百宝箱与同游.md','诗词核对.md','凌霄翼坊.md','松下六弈.md']
const extras=[...stills,'六人同游-v'+version+'.jpg','双星同铸-v'+version+'.jpg','六翼试飞-v'+version+'.jpg',portrait,'虞听澜-动作样片-v'+version+'.mp4']
const launchers=['开启局域网同游.command','开启局域网同游.cmd'].filter(f=>fs.existsSync('gallery/'+f))
for(const f of launchers)keep.push('gallery/'+f)
const items=new Map([[html,'dist/'+html]])
for(const f of [movie,volume,...plates,'同游服务.mjs',...launchers,...extras])items.set(f,'gallery/'+f)
for(const f of guide)items.set(f,'review/'+f)
for(const f of keep.filter(f=>f.startsWith('review/afterlight/')))items.set('光影对照/'+basename(f),f)
for(const f of [...extras,'海潮织锦-底纹.png','听潮阁-对话-v5.5.0.jpg'])keep.push('gallery/'+f)
for(const f of [...guide,'御灵岛主-提示词.txt','人物动作.md','第一轮实时战局.log'])keep.push('review/'+f)
const temp=fs.mkdtempSync(join(root,'tmp','standalone-'))
try{
 fs.mkdirSync(join(temp,key,'光影对照'),{recursive:true})
 for(const [to,from] of items)fs.copyFileSync(from,join(temp,key,to))
 pack(temp,key,[...items.keys()],key)
}finally{fs.rmSync(temp,{recursive:true,force:true})}
pack(dirname(root),base,[...new Set(keep)].sort(),'剑气长城-v'+version+'-源码')

// The optional artist bundle can be rebuilt separately with bpy and Chrome.
const models=['虞听澜','祁逐浪','陆照霜'].map(person=>person+'-可编辑人形-v'+version+'.blend').concat('偃师擂台-负山.blend')
if(models.some(f=>fs.existsSync('gallery/'+f))){
 if(!models.every(f=>fs.existsSync('gallery/'+f)))throw Error('可编辑工程不完整')
 const inspect=keep.filter(f=>f.startsWith('review/可编辑人形实渲/')||f.startsWith('review/眼睑/'))
 const rotation=['F03','M04','N04'].map(f=>'gallery/'+f+'-转台-v'+version+'.mp4').filter(f=>fs.existsSync(f))
 pack(dirname(root),base,[...models.map(f=>'gallery/'+f),...inspect,...rotation,'review/可编辑人形.md','review/人物动作.md',...extras.filter(f=>/^(三人同机位|虞听澜)/.test(f)).map(f=>'gallery/'+f)],'凌霄篇-v'+version+'-Blender工程')
}else console.log('未生成 Blender 工程，略过可编辑工程包。')
