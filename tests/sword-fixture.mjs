import fs from 'node:fs'
import {build} from 'esbuild'

const {outputFiles:[file]}=await build({stdin:{contents:`import {mount} from './src/sword.js'
import {icon} from './src/mark.js'
window.main=async(options={})=>{
 const images={}
 for(const k of ['moon','bough','slate']){
  const a=new Image()
  a.src=k==='moon'?require('./art/moon.webp'):k==='bough'?require('./art/bough.webp'):require('./art/slate.webp')
  await a.decode();images[k]=a
 }
 const progress={}
 window.qa={images,progress,color:'#cd3632',sounds:[],sfx(k){window.qa.sounds.push(k)},reduced:false,icon,muted:true,save(){},toggleMute(){},exit(k){window.reason=k||'normal';window.cleanup()},qualify(){window.passed=true},...options}
 window.cleanup=mount(document.getElementById('host'),window.qa)
}`,resolveDir:process.cwd()},bundle:true,write:false,target:'es2020',loader:{'.webp':'dataurl'}})
const css=['base','sword'].map(k=>fs.readFileSync('src/'+k+'.css','utf8')).join('\n')
export const html='<!doctype html><html lang="zh-CN"><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><div id=host style="position:absolute;inset:0"></div><script>'+file.text.replace(/<\/script/gi,'<\\/script')+'</script></html>'
