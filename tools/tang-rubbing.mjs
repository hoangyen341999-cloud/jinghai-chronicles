// Build the public-domain facsimile sprite from unmodified sheet crops.
// See review/唐楷与识字.md for the catalogue, image terms and provenance.
import sharp from 'sharp'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const chars=[
 ['山',3,439,553,50],['水',3,252,169,51],['人',4,198,164,50],['日',4,303,299,44],['月',3,551,229,51],
 ['下',4,549,296,49],['一',7,550,547,39],['二',7,603,553,44],['千',4,493,172,51],['心',7,439,561,45],
 ['石',7,194,365,47],['雨',7,438,302,47],['立',5,193,488,46],['生',6,137,428,47],['風',5,604,492,48],
 ['之',3,443,165,48],['文',6,608,550,48],['九',3,503,164,48],['方',5,197,296,47],['不',5,305,234,47],
]
const sep=216
const clips=[]
for(const [i,[glyph,page,x,y,d]] of chars.entries()){
 const path='tmp/tang/page'+page+'.jpg'
 if(!existsSync(path))throw Error('Download the NDL scan for '+page+' before building')
 const size=Math.round(2919/720*d)
 const box={left:Math.round(x*2919/720-size/2),top:Math.round(y*2919/720-size/2),width:size,height:size}
 const input=await sharp(path).extract(box).png().toBuffer()
 clips.push({input,left:i%5*sep+Math.floor((sep-size)/2),top:Math.floor(i/5)*sep+Math.floor((sep-size)/2)})
}
await sharp({create:{width:5*sep,height:Math.ceil(chars.length/5)*sep,channels:3,background:'#181818'}})
 .composite(clips).webp({lossless:true}).toFile('art/tang-ou.webp')
