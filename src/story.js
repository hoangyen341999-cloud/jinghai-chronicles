import {islands} from './atlas.js'
import {letter,ready,replies} from './letters.js'
import {btn} from './mark.js'
import {paper} from './chart.js'
import {found} from './memory.js'

const chapter='一二三四五'
const thread=[
 '鲸背落下的那盏灯，灯纸上有五行褪了色的字。把它贴近耳边，能听见半句鲸歌。',
 '灯里传来一声竹笛。旧渡的船已经开了，岸上却还有人攥着两张船票。',
 '风吹动灯穗，远处有钟声来应。西岭塔上，有个人等一局棋，等到茶盏都生了苔。',
 '灯纸夹层里掉出一枚雪花。送信的人走了半生，还有一封信找不到主人。',
 '只剩最后一行。灯纸上几个针眼透出光来，恰好拼成了一幅缺了北辰的星图。'
]
const echoes=[
 ['两头鲸终于等到了彼此换气。','鲸把你弹的音倒过来唱了。'],
 ['海那头有人晃了四下灯。','一面船帆染上了你的颜色。'],
 ['迟叟在桌上添了第三只茶盏。','迟叟把棋盘翻到了新的一面。'],
 ['寒汀认出了信上年轻时的名字。','寒汀读完诗，为自己停了一趟。'],
 ['桅灯有了归港的船名。','星盘的裂痕成了回家的航路。']
]
const complete=s=>replies(s).length===islands.length
const echo=(s,id)=>echoes[islands.findIndex(a=>a.id===id)][s.trip[id]?.n]||''
export function chapterOf(s){
 const count=replies(s).length
 const target=islands.find(a=>ready(s,a.id))||
  islands.find(a=>s.trip[a.id]&&!s.trip[a.id].done)||islands.find(a=>!s.trip[a.id]?.done)
 if(!target)return {count,label:s.found['yunqi/lamp']?'灯火已还':'五信齐 · 还灯',id:''}
 const {id}=target,q=letter(id),path=q.paths[s.trip[id]?.n]
 const due=ready(s,id)
 return {count,id,due,path,who:q.who,label:due?'给'+q.who+'回信':path?'赴约 · '+path[4]:'去见'+q.who}
}
export function storyLink(s){
 const {label,count}=chapterOf(s)
 return btn('story','<span>海上来信</span><b>'+label+'</b><small>'+count+'/5</small>','sail','yunQuest','主线 · 海上来信 '+count+'/5 · '+label)
}
export function returnLamp(s){
 if(s.road!=='peace'||!complete(s))return false
 return found(s,'yunqi/lamp','云起篇 · 人间有灯',islands.map(a=>echo(s,a.id)).join('')+'灯回到朱桥，照着下一位过海的人。','show')
}
export function storyPage(s,im){
 const {id,count,who,path,due}=chapterOf(s),previous=s.storyReply
 const done=!!s.found['yunqi/lamp'],i=islands.findIndex(a=>a.id===id)
 let title,overline,prose='',actions,art
 if(id){
  overline='第'+chapter[i]+'封　／　'+islands[i].name
  title=letter(id).title
  art=letter(id).art
  const heard=islands.some(a=>a.id===previous)&&s.trip[previous]?.done
  prose=(heard?echo(s,previous):'')+thread[i]
  if(path)prose+='<em>'+ (due?'约定已成。'+who+'在等你的回信。':'你答应了'+who+'。'+path[1]+'。')+'</em>'
  const action=path&&!due?(path[2]==='notes'?'notes':'direct/'+path[2]):'storyVisit/'+id
  const label=due?'回信给'+who:path?'前往'+path[4]:'去见'+who
  actions=btn(action,label,'arrow','solid')+(path&&!due?btn('storyVisit/'+id,'重读约定','book'):'')
 }else{
  overline=done?'终章　／　云起篇 · 完':'终章　／　朱桥'
  title=done?'人间有灯':'把灯还给谁'
  art='lantern'
  prose=done?islands.map(a=>echo(s,a.id)).join('')+'鲸在桥下翻过身。灯影从水底升上来，照亮了你来时的路。':
   '五行字都显了出来。你从头读到尾，竟是五个人写下的同一句话。<em>「过桥的时候，请替后来的人留一盏灯。」</em>'
  actions=done?btn('direct/show','去灯会放一场花火','spark','solid')+btn('back','继续游历','wind'):btn('storyEnd','回朱桥 · 挂起灯','spark','solid')
 }
 if(count)actions+=btn('listen','听回信','music')
 const route=islands.map(({id:k,name},j)=>{
  const trip=s.trip[k],q=letter(k)
  const status=trip?.done?'已回信':ready(s,k)?'可回信':trip?'赴约中':name
  return btn('storyVisit/'+k,'<i>'+chapter[j]+'</i><b>'+q.who+'</b><small>'+status+'</small>','','',name+' · '+q.who+' · '+status,'data-state="'+(trip?.done?'sent':id===k?'now':'')+'"')
 }).join('')
 const html=paper('yunStory',`<article><div class="yunPageArt"></div><section><small>${overline}</small><h3>${title}</h3><p>${prose}</p><div class="dock">${actions}</div></section></article><nav aria-label="五封海上来信">${route}</nav>`,'海上来信　'+count+' / 5')
 return {html,image:im[art].src}
}
