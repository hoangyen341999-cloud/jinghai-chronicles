import {celebrate} from './reward.js'
import {islands,lookup,poems,pigment,clamp,dateKey} from './atlas.js'
import {found,chronicle,report} from './memory.js'
import {btn,esc,round,icon} from './mark.js'
import {dialogue} from './dialogue.js'
const stories={
 east:{
 who:'闻川',job:'听鲸人',art:'keeper',title:'鲸落下的半句',thing:'回声',
 first:'鲸每年经过这里，都要唱很长的一句。今年只有半句。闻川把铜筒从耳边移开，递给你。',
 words:'「我追着它跑了半块礁石。后来才想，另一半也许该由我们来唱。」',
 paths:[
 ['飞到鲸背上听','乘鲸飞完一条航线','tower',s=>s.air?.count,'凌霄上阁','你学着鲸的样子抬起两臂，风灌进袖口。闻川把铜筒往天上一指，海的那边也飞来了一头鲸。','两句不是同一头鲸唱的。它们隔着整片海，等彼此换气。'],
 ['试着弹一句回答','听潮阁闯过任意一曲，或收藏乐曲','music',s=>s.modes.music?.saved?.length||report(s,'music').medals,'听潮阁','你只弹了几个音就停下。浪花安静下来，忽然，鲸从海底把它们倒过来唱了一遍。','我以前总把空拍涂掉。现在，每一段曲子里都给它留了位置。']
 ]},
 south:{
 who:'棠音',job:'制笛人',art:'reed',title:'未寄出的船票',thing:'笛穗',
 first:'码头上，棠音把做好的竹笛一支支放进船舱。最底下却压着两张撕了一半的船票。',
 words:'「妹妹想去远方学造船。临走那天，她问我会不会想她。我只顾检查行李，忘记答了。」',
 paths:[
 ['请她在海上也抬头','在灯会的四个不同拍号上放烟火','show',s=>new Set((s.show?.score||[]).map(a=>a.i)).size>=4,'鲸海灯会','第四朵花开在海面。隔着三道浪，有人晃了四下灯。棠音一挥手，满船的红穗都扬了起来。','后来我们约好，若正好都在海上，看见灯，就算见过一面。'],
 ['择一色，系上船帆','在千色坞染一次衣带','dye',s=>s.found['染'],'千色坞','你拆下一截衣带，棠音照着染了半匹绢。第二年，一张旧船票从港外运来，背面画着一艘同色的船。','我还是想她。这一次，我把它写进了信。']
 ]},
 west:{
 who:'迟叟',job:'守钟人',art:'oldbell',title:'输给半盏茶',thing:'钟音',
 first:'塔上有一盘半途而止的棋。两只茶盏，一只已经长了青苔。你坐了下来，老人才把棋子从袖里拿出来。',
 words:'「他每次要输了，便说茶凉了。上回我也想输给他一局，可惜那天，他走得太早。」',
 paths:[
 ['陪他把这一局走完','在松下弈落完一局，胜负皆可','li',s=>report(s,'li').count,'松下弈','你下完最后一子。老人执起茶壶，往两只杯子里都斟了一回，又给你找来第三只。','人走了，棋谱还记得他。你方才那一步，倒是他从未下过的。'],
 ['问他钟声有几重','解开一座星垣','math',s=>report(s,'math').medals,'星垣','你从塔后走回，发现所谓第二座钟，不过是对岸的回声。老人笑了，把棋谱翻到背面，画出一张新棋盘。','这一面空着，本来是留给下一局的。时候正好。']
 ]},
 north:{
 who:'寒汀',job:'山间信使',art:'heron',title:'一封没有地址的信',thing:'鹤羽',
 first:'寒汀递给你一封空白的信。封面有几行小字，墨被雪水晕开，只辨得出「交给走得最慢的人」。',
 words:'「我跑了半生，居然不知道那个人住在哪儿。你愿陪我等他一会儿吗？」',
 paths:[
 ['慢慢写完一个字','在归字帖解出一题，或典藏一幅作品','shu',s=>report(s,'shu').medals||s.modes.shu?.works?.length,'归字帖','写到收笔时，寒汀的手搭在了纸边。封口的雪融了，露出她年轻时的名字。','那是我第一次出门送信时写给自己的。信上说，走慢一点，路旁的梨花开了。'],
 ['一起读沿路的诗','拾得三张散佚诗笺','notes',s=>poems.filter(a=>s.found[a.id]).length>=3,'游记找诗','读到第三张，远处的山先被太阳染亮了。寒汀停住脚，忽然认出信封上自己写的字。','我给每个人都送过信。今天，总算也为自己停了一趟。']
 ]},
 star:{
 who:'栖衡',job:'观星者',art:'chartist',title:'不存在的北辰',thing:'星盘',
 first:'星盘上有一道细窄的裂纹。栖衡转动铜环，整座书院恰好落在两颗星之间的空白处。',
 words:'「从海上看，最亮的一颗星每天都变。若我把它当作北方，那些船会走错路。你平时靠什么辨方向？」',
 paths:[
 ['看风里不动的东西','在逐风台射过任意一关','archery',s=>report(s,'archery').medals,'逐风台','风旗往东，箭落往西。你们在石头上划下两道影子。那颗星忽然熄去，原来是桅杆头的灯。','我把那盏会动的灯从星图上擦掉，记在了回港的船名下面。'],
 ['沿着来时的路看','守住三潮，或走访三座离岛','ward',s=>s.modes.ward?.topWave>=3||islands.filter(a=>s.found[a.id]).length>=3,'归潮阵','你们用彩线排出船队交错的来路。连到一半，一盏船灯就从星图的裂纹里慢慢移了出来。','星盘上的裂痕刚好可以当航路。等它们都回家，我再替它补上。']
 ]}
}
export const letter=id=>stories[id]
export const stamp=(s,id)=>s.trip?.[id]
export const ready=(s,id)=>{let a=stamp(s,id);return !!a&&!a.done&&!!stories[id]?.paths[a.n]?.[3](s)}
export const replies=s=>islands.filter(a=>s.trip?.[a.id]?.done)
export const pending=s=>islands.filter(a=>ready(s,a.id))
export const melody=s=>{
 let notes=[]
 for(const [i,a] of islands.entries()){
  let q=stamp(s,a.id)
  if(!q?.done)continue
  for(let step of (q.n?[0,2,1,0,4,0,1,0]:[1,2,0,4,3,0,2,0]))notes.push(step?1<<((i+step-1)%7):0)
 }
 return {name:'海上来信',beat:84,notes}
}
export function letters(s){
 let count=replies(s).length
 return `<h3>海上来信 · ${count} / 5</h3><p>五座离岛，五位故人。走上岛与他们说话，离岛后也能在这里回信。</p>
 <div class="littleLetters">${islands.map(a=>{
  const b=stories[a.id],e=s.trip[a.id],seen=!!s.found[a.id]
  const tag=!seen?'出海寻访':!e?'未读':e.done?'已回信':ready(s,a.id)?'可回信':'进行中'
  return btn((seen?'meet/':'walk/')+a.id,`<span><b>${seen?b.who+' · '+b.title:a.name}</b><small>${seen?e?e.done?b.paths[e.n][0]:b.paths[e.n][1]:'听听'+b.job+'的故事':a.info}</small></span><i>${tag}</i>`,'',ready(s,a.id)?'ready':'')
 }).join('')}</div>
 ${count?`<p>已收到 ${count} 件信物。每一封回信都会给「海上来信」多写一句。</p><div class="dock">${btn('listen','听回信','music')}${btn('direct/show','去灯会','spark')}</div>`:''}`
}
export function meet(sheet,s,id,im,api,alt=false,candidate=null){
 let q=stories[id],island=islands.find(a=>a.id===id)
 if(!q||!s.found[id])return
 let current=alt?null:candidate||stamp(s,id)
 const canDeliver=!!current&&!current.done&&!!q.paths[current.n]?.[3](s)
 let x=current&&q.paths[current.n]
 let body='',actions=''
 const thisRoute=i=>btn('take/'+i,'<b>'+q.paths[i][0]+'</b><small>'+q.paths[i][1]+'</small>','',q.paths[i][3](s)?'answered':'')
 if(!current){
  body=`<p>${q.first}</p><blockquote>${q.words}</blockquote><div class="storyPaths">${thisRoute(0)}${thisRoute(1)}</div>`
  actions=btn('back','回头再说','wind')
 }else if(current.done){
  body=`<p>${x[5]}</p><blockquote>「${x[6]}」</blockquote><p class="token">收下了${q.who}的「${q.thing}」 · 灯会新曲 ${replies(s).length} / 5</p>`
  actions=(s.road==='peace'?btn('story',replies(s).length===5?'回到终章':'下一封来信','arrow','solid'):'')+(id==='east'?btn('choir','与鲸对歌','music','solid'):'')+btn('listen','听回信','music')+btn('notes','看游记','book')+btn('direct/show','去灯会','spark','solid')+btn('revise','另一种答法','reset')
 }else{
  body=`<p>${q.first}</p><blockquote>${q.words}</blockquote><p>你说「${x[0]}」。</p><p class="token">${canDeliver?(candidate?'读完这封回音，才会换掉原来的旋律。':'现在可以回信了。'):x[1]+(candidate?'。回来再选这条路，原来的信会留着。':'。离开后，随时可在游记里续上。')}</p>`
  actions=(canDeliver?btn('deliver',s.road==='peace'?'回信 · 读回音':'读回音','heart','solid'):btn(x[2]==='notes'?'notes':'direct/'+x[2],x[4],'arrow','solid'))+btn('revise','换个答法','reset')+btn('back','先离开')
 }
 sheet.innerHTML=dialogue({
  kind:'stories',label:'海上来信 · '+q.who,who:q.who,job:q.job,art:im[q.art].src,
  header:`<span>${icon('sail')}海上来信</span><small>${island.name}</small>${round('back','close','合上')}`,
  body:`<div class="storyBox"><h3>${q.title}</h3>${body}<div class="dock">${actions}</div></div>`
 })
 const frame=sheet.querySelector('.storyBox')
 // A fresh sheet starts at scrollTop 0. On a small screen bring the new
 // action into view even if larger text pushed it below the last line.
 if(current&&matchMedia('(max-height:530px), (max-width:690px)').matches){
  const pane=frame.closest('.sheet-scroll')
  const next=frame.querySelector('.dock button')
  const overflow=next.getBoundingClientRect().bottom-pane.getBoundingClientRect().bottom
  if(overflow>0)pane.scrollTop=overflow+10
 }
 frame.onclick=e=>{
  const cmd=e.target.closest('[data-a]')?.dataset.a
  if(!cmd)return
  if(cmd==='revise'){meet(sheet,s,id,im,api,true);return}
  if(cmd==='take/0'||cmd==='take/1'){
   let n=+cmd[5]
   if(s.trip[id]?.done){
    const trial=s.trip[id].n===n?null:{n,day:dateKey(),done:false}
    meet(sheet,s,id,im,api,false,trial);return
   }
   s.trip[id]={n,day:dateKey(),done:false}
   api.save();api.refreshStory?.();api.sfx('note',2);meet(sheet,s,id,im,api);return
  }
  if(cmd==='deliver'&&canDeliver){
   current.done=true;s.trip[id]=current;s.storyReply=id
   const first=found(s,'reply/'+id,'回信 · '+q.title,x[6],id)
   if(!first)chronicle(s,'再回信 · '+q.title,x[6],id,'新答法')
   if(first&&replies(s).length===5)found(s,'sea-letters','五岛齐鸣','鲸海灯会，五岛的来信谱成一曲。','show')
   s.show??={score:[],song:0}
   if(!s.show.track||s.show.track==='letters'){
    s.show.song=1+(s.modes.music?.saved?.length||0);s.show.track='letters'
   }
   api.save();api.sfx('good')
   meet(sheet,s,id,im,api);api.renew()
   celebrate('journey','回信 · '+q.title,'五岛来信 '+replies(s).length+' / 5')
  }
 }
}
