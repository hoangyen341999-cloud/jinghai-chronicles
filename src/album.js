import {btn,icon} from './mark.js'
import {paper} from './chart.js'
import {found} from './memory.js'

const pages=[
 ['sword','照雪剑屿','守山古剑','正门左前方，青石之上','剑刃的两面映着不同的天光。你把它留在原处，山门依然向每个人敞开。','blade'],
 ['horse','丹枫马岛','枫林马厩','绕到红枫后，找三匹马','马场的围栏里，最小的那匹马也有一副合身的鞍。','horse'],
 ['ski','霁云雪山','雪线山门','背朝雪峰，向上看','越过雪线，往日抬头才见的山顶都在你脚下。','ski'],
 ['bay','鲸落湾','海底铜钟','两根长石柱之间，听水下的钟','清潮和尚把一口铜钟留在了旧渡口。每逢潮汐，便有鱼群从梁下经过。','wave']
]
const read=(s,id)=>!!s.found['photo/'+id]
export const total=s=>pages.filter(([id])=>read(s,id)).length
function thumbnail(src){
 return typeof src==='string'&&src.length<=56000&&/^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(src)?src:''
}
export function portfolio(s,open=false){
 return paper('portfolio',`<div class="portline"><span>山海拾影　${total(s)} / 4</span><span>${total(s)===4?'已点亮 · 极光夜空':'集齐四景，夜空将出现极光'}</span></div>
 <div class="ephemera">${pages.map(([id,place,title,hint,story,glyph])=>{
  const src=thumbnail(s.views?.[id]),done=read(s,id)
  return `<article>${src?'<img src="'+src+'" alt="'+title+'">':'<div>'+icon(glyph)+'</div>'}<aside><small>${place}</small><b>${title}${done?'　✓':''}</b><p>${done?story:hint}</p>${btn('seek/'+id,done?'再访':id==='bay'?'潜水':'去取景',id==='bay'?'wave':'camera',done?'pearl':'solid')}</aside></article>`
 }).join('')}</div>
 <div class="dock">${btn('roam','行游','back')}${btn(open?'back':'observe',open?'继续取景':'原地取景','camera')}${total(s)===4?btn('aurora','看极光','night','solid'):''}</div>
 <p>左右拖动镜头，滚轮或双指变焦。对准线索拍照即可收录。册中只留缩略图，拍照后可下载原图。</p>`,'拾影册')
}
export function expose(canvas,s,q){
 const full=canvas.toDataURL('image/png')
 let caption='留住一刻',text='你可以把眼前的风景保存到设备上。',unlocked=false
 if(q?.ready){
  const [id,place,title,hint,story]=pages.find(([key])=>key===q.id)
  const fresh=found(s,'photo/'+id,title,story)
  const mini=document.createElement('canvas'),f=312/Math.max(canvas.width,canvas.height)
  mini.width=Math.max(1,canvas.width*f);mini.height=Math.max(1,canvas.height*f)
  mini.getContext('2d').drawImage(canvas,0,0,mini.width,mini.height)
  let data=thumbnail(mini.toDataURL('image/webp',.75))||thumbnail(mini.toDataURL('image/jpeg',.64))
  if(!s.views||typeof s.views!=='object'||Array.isArray(s.views))s.views={}
  if(data)s.views[id]=data
  caption=place+' · '+title
  text=(fresh?'新收录':'已换片')+'　'+total(s)+' / 4　'+story
  if(total(s)===4)unlocked=found(s,'album/light','天光入海','四方的影像拼出了一条星河。去夜色里看极光吧。')
 }else if(q)text='这张可以保存。若想收录「'+q.name+'」，请'+q.hint+'。'
 return {full,caption,html:paper('proof',`<img src="${full}" alt="${caption}"><p>${unlocked?'四景集齐。鲸海上空出现了极光。':text}</p>
  <div class="dock">${btn('back','继续取景','camera')}${btn('album','拾影册','book')}${btn('keep','保存原图','save','solid')}${unlocked?btn('aurora','看极光','night','solid'):''}</div>`,caption)}
}
