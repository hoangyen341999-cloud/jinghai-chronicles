// Check the complete offline capture, including the picture, stereo mix,
// build hash and version burned into the file's metadata.
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const v=JSON.parse(fs.readFileSync('package.json')).version
const title='鲸海纪元 · 剑气长城 · 凌霄篇 v'+v
const preview=process.env.MENTOR_HTML
const dir=preview?'tmp/mentor-film/':'tmp/asc/',gallery=preview?dir:'gallery/'
const dest=gallery+'鲸海纪元-v'+v+'-剑气长城.mp4'
const meta=JSON.parse(fs.readFileSync(dir+'capture.json'))
const game=hash(preview||'dist/沧澜书院.html')
if(!preview)assert.equal(game,hash('dist/剑气长城-v'+v+'.html'))
assert.deepEqual(meta,{game,v,frames:720,fps:24},'game or captured frames changed, run npm run movie')
const out=dir+'xinghuo.mp4'
const decoded=spawnSync('ffmpeg',['-hide_banner','-xerror','-i',out,'-map','0:v','-map','0:a','-af','silencedetect=n=-50dB:d=0.18','-progress','pipe:1','-nostats','-f','null','-'],{encoding:'utf8'})
assert.equal(decoded.status,0,decoded.stderr.slice(-300))
for(const [tag,value] of [['title',title],['comment',game]]){
 const line=decoded.stderr.split('\n').find(line=>line.trimStart().startsWith(tag+' '))
 assert.equal(line?.split(':').slice(1).join(':').trim(),value,'Recorded '+tag+' mismatch')
}
assert.match(decoded.stdout,/^frame=720$/m)
assert.match(decoded.stdout,/^progress=end$/m)
assert.match(decoded.stderr,/Duration: 00:00:30\.00/)
assert.match(decoded.stderr,/Video: h264.*yuv420p.*1920x1080.*24 fps/)
assert.match(decoded.stderr,/Audio: aac.*48000 Hz, stereo/)
assert.doesNotMatch(decoded.stderr,/silence_start:/)
fs.mkdirSync(gallery,{recursive:true})
fs.copyFileSync(out,dest)
fs.writeFileSync(gallery+'剑气长城-v'+v+'.json',JSON.stringify({...meta,title,video:hash(dest),music:'云上仙阙'},null,2))
console.log('Verified',dest,game)
