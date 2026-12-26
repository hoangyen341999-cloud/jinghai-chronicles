import {lingHUD,lingBook,lingPanel,islandAction} from './ling-hall.js'
import {onIsle} from './ling-rules.js'
import {storyLink,storyPage,returnLamp} from './story.js'
import {openIntro} from './yun-intro.js'
import {chooseRoad} from './story-road.js'
import {newFace} from './cast.js'
import {portraitImage} from './portrait-atlas.js'
import {directory,conversation} from './mentor-hall.js'
import {person,recordVisit,canMeet,islandLetters} from './mentors.js'
import {inspectGuest} from './cast-stage.js'
import {openSalon} from './portrait-salon.js'
import {forest} from './forest.js'
import {mirror} from './mirror.js'
import {abyss} from './abyss.js'
import {titan} from './titan.js'
import {nine} from './nine.js'
import {verseRoom} from './verse-room.js'
import {orbitTrial} from './orbit-trial.js'
import {starHall,atCourt,atHall,unlocked,beyond} from './cloud-map.js'
import {treasury} from './treasury.js'
import {owned,cache} from './relics.js'
import {curriculum,courseProgress} from './curriculum.js'
import {garden} from './garden.js'
import {signsRevealed,revealHint} from './curriculum-rules.js'
import {octants} from './compass.js'
import {current} from './identity.js'
import {fellowship,invitation} from './fellowship.js'
import {vaultWindow} from './vault-window.js'
import {expedition} from './expedition.js'
import {portfolio,expose} from './album.js'
import {region,regions,zoneAt} from './regions.js'
import {mount as sword} from './sword.js'
import {mount as mech} from './mech.js'
import {swordSilk} from "./sword-silk.js"
import {wingStudio} from './wing-studio.js'
import {showRoam,roamingHud} from './roam-menu.js'
import {academy} from './seminar.js'
import {sing} from './whalecall.js'
import {art} from './images.js'
import {letter,meet,pending,melody,ready} from './letters.js'
import {stargaze} from './stargaze.js'
import {starKey,visions} from './asterisms.js'
import {titleFx} from './title.js'
import {portraits} from './portrait.js'
import {consumed} from './front-rules.js'
import {guardIsland} from './front-battle.js'
import {siege} from './siege.js'
import {rampart} from './rampart.js'
import {createWorld} from './world.js'
import {seaSound} from './muse-sea.js'
import {foleyClips} from './foley-clips.js'
import {mount as desk} from './desk.js'
import {mount as music} from './muse.js'
import {mount as archery} from './bow.js'
import {mount as ward} from './ward.js'
import {festival} from './feast.js'
import {sites,field,islands,school,lookup,origin,center,clamp,dateKey,dist,floor,reach} from './atlas.js'
import {archive,mastery,found,report,summary,today,titles,degrees,rewards,savedDyes} from './memory.js'
import {icon,btn,round,esc} from './mark.js'
import {chart,learn,notes,prefs,paper} from './chart.js'
import {wishTree,coloring,pauseOverlay,readBook,storeBook,maxBookBytes} from './haven.js'
import {displayControls} from './display-controls.js'
import {initLocale} from './locales.js'
initLocale()
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)]
const title=$('#title'),stage=$('#voyager'),canvas=$('#mountain'),pilot=$('#pilot'),sheet=$('#sheet'),play=$('#play'),callout=$('#callout')
const runFx=titleFx($('#glint')),player=current(),book=archive(player.key),s=book.s,sound=seaSound(foleyClips),im={}
const qa=location.hash==='#qa'
let hasFace=!!s.modes.visage?.face
if(!s.started&&!s.modes.visage?.face){
 s.modes.visage={face:newFace(16),slots:s.modes.visage?.slots||[]}
 s.bareCape=true
}
if(s.modes.visage?.face)portraitImage(s.modes.visage.face.likeness)
let world,mode='title',modal='',idle='',tickIdle,dispose,toastId,arriveId,lastFrame=0,started=false,mem=null,rank=1,bad=false,importing=null
let notified=''
const conflictMessage='另一页已更新存档。请先导出本页行囊，再刷新。'
function save(options){
 const ok=book.save()
 if(ok)notified=''
 else{
  const message=book.conflict?conflictMessage:book.unreadable?'无法读取原存档，已保留原记录。请在设置中载入备份。':'本机未能保存。离开前请在设置中导出行囊。'
  if(notified!==message){
   notified=message
   if(!options?.inline||book.conflict)toast(message,5700)
  }
 }
 return ok
}
function toast(t,d=2800){
 clearTimeout(toastId);callout.textContent=t
 callout.classList.remove('show');void callout.offsetWidth;callout.classList.add('show')
 toastId=setTimeout(()=>callout.classList.remove('show'),d)
}
function notice(t,d=2900){
 const m=mastery(s)
 if(rank<m.rank){
  toast('第 '+m.rank+' 阶 · '+titles[m.rank-1]+'　'+rewards[m.rank-1][2],4300)
  rank=m.rank;sound.sfx('win');drawHud()
 }else toast(t,d)
}
const load=Promise.all(Object.entries(art).map(async([k,src])=>{
 for(let i=0;i<3;i++){
  const img=new Image()
  if(['starwar','lantern'].includes(k))img.fetchPriority='high'
  img.src=src;im[k]=img
  try{await img.decode();return}catch(e){
   if(i===2||src.startsWith('data:'))throw e
   await new Promise(ok=>setTimeout(ok,450*(i+1)))
  }
 }
}))
function fit(){
 const k=s.road==='peace'?'lantern':'starwar'
 if($('#paperSky').dataset.k!==k){
  $('#paperSky').style.backgroundImage='url("'+art[k]+'")';$('#paperSky').dataset.k=k
 }
}
const showTitle=()=>{
 fit()
 const shades=!!s.modes.siege?.fallen||s.modes.siege?.outcome==='lost'
 const peaceful=s.road==='peace'
 $('.sqMotto').textContent=peaceful?'普通　·　五封海上来信':'魔族入侵　·　守住最后一盏灯'
 const enterLabel=shades?s.modes.siege.outcome==='lost'?'静观余烬':'灵体巡游':s.started?'重返山海':peaceful?'启程游历':'启程守城'
 $('#start').textContent=enterLabel
 $('#start').setAttribute('aria-label',enterLabel)
 $('#start').disabled=false
 const tools=shades?'':btn('mirror','照影造型','user','')
 $('#ascend').innerHTML=qa?tools+(shades?'':btn('fronts','十岛烽火','blade','')):
  tools+btn('yunCast','重选人物','heart','')+btn('yunMode','切换模式','compass','')
 $('.covertools').innerHTML=btn('party',(player.name?'<span translate="no">':'<span>')+esc(player.name||'注册玩家名')+'</span>','user','pearl playerGate','行者名册 · 注册与同游')+btn('trips','山海行游','compass','pearl crestTrip','山海行游 · 伏魔、机偶、翼坊与游学')+round('sound',s.muted?'mute':'sound',s.muted?'开启声音':'静音')+round('prefs','settings','设置与存档')
}
function resumeAudio(){sound.enable();sound.volume(s.volume);sound.mute(s.muted);sound.mix?.(s.mix||{})}
sound.mute(s.muted);sound.volume(s.volume);sound.mix?.(s.mix||{})
function toggleMute(){
 s.muted=!s.muted;sound.mute(s.muted)
 if(!s.muted)resumeAudio()
 drawHud();save()
}
const worldMusic=()=>sound.scene(idle==='front'||idle==='abyss'||idle==='arena'||idle==='titan'||idle==='rampart'?'battle':idle==='rest'?'rest':s.night?'night':'world')
function dusk(){
 s.night=!s.night;worldMusic();sound.sfx('wind')
 if(!world){standby();canvas.style.backgroundImage='url("'+art[s.night?'moon':'cape']+'")'}
 drawHud();save()
}
const battleAPI={
 home,qa,
 get world(){return world},get mode(){return mode},get idle(){return idle},get modal(){return modal},
 save,sfx:sound.sfx,get muted(){return s.muted},toggleMute,
 drift(){world?.stop();world?.trek.reset();sound.scene('night')},
 awaken(){worldMusic();drawHud()},
 startFront(q){rest('front',q)},
 startBattle(){rest('rampart')},
 detach(){if(modal)back();if(mode!=='world')exit();if(idle)resume();if(world?.first)observe();world?.stop()}
}
const peacefulWatch={step(){},after(){},view:()=>({}),status:()=>null}
let sentinel=peacefulWatch,campaign
function road(value){
 chooseRoad(s,value)
 if(s.road==='siege'){
  campaign??=siege(s,battleAPI)
  sentinel=campaign
  campaign.mount(true)
 }else{
  campaign?.mount(false)
  sentinel=peacefulWatch
 }
}
const display=displayControls({back,clearPads,surface(){
 if(modal==='intro')return 'intro'
 if(modal||idle||sentinel.busy)return ''
 if(mode==='title')return 'cover'
 return mode==='world'&&world&&!sentinel.fallen?'world':''
}})
road(qa?'siege':s.road)
function beginIntro(step){
 title.hidden=true;modal='intro'
 openIntro({
  step,mode:s.road,muted:s.muted,face:s.modes.visage?.face,slots:s.modes.visage?.slots,started:s.started||hasFace,
  onMusic:resumeAudio,onMute:toggleMute,
  onCrew:/^https?:$/.test(location.protocol)?()=>{modal='';title.hidden=false;load.then(()=>{if(!modal&&mode==='title')open('party')}).catch(()=>toast('画卷载入失败，请刷新'))}:null,
  onHome(){modal='';showTitle();title.hidden=false;$('#start').focus({preventScroll:true})},
  onEnter({id,mode}){
   modal=''
   if(id!==null){
    const face=newFace(id)
    s.modes.visage={face,slots:s.modes.visage?.slots||[]}
    s.bareCape=true;s.costume='sail'
    portraitImage(id)
    world?.fieldKit.hero.setFace(face)
   }
   road(mode)
   start()
  }
 })
}
const active=()=>mode==='world'&&!modal&&!sentinel.busy
let cancelLesson=null
const party=fellowship(sheet,player,s,{
 arena(){if(world?.first)observe();rest('arena')},
 sfx:sound.sfx,updateMarket(){chestWindow.update()},
 save,toast,back,get world(){return world},get outside(){return mode==='world'&&!idle&&!sentinel.fallen},get inMenu(){return modal==='party'},
 begin(){back();start();open('party')},menu(){open('party')},refresh(){if(mode==='title')showTitle();else drawHud()},
 meet(q){back();world?.visit(q)}
})
const chestWindow=vaultWindow(sheet,s,player,party,{
 save,toast,back,sfx:sound.sfx,get world(){return world},get started(){return mode==='world'},
 refresh(){if(mode==='title')showTitle();else drawHud()}
})
const quest=expedition(s,{
 player,party,save,toast,back,open,drawHud,get world(){return world},dive(){observe('bay')},exitLens(){observe()},sfx:sound.sfx,
 reward(t){save();drawHud();sound.sfx('win');toast(t,5000)}
})
const nearEl=$('#wayfinding')
const targets=Object.fromEntries(field.map(a=>{
 let node=document.createElement('button')
 node.className='guidepost'+(a.sign?'':' fragment')
 node.dataset.a='walk/'+a.id;node.setAttribute('aria-label','前往'+a.name)
 node.innerHTML=a.sign?`<b style="color:${a.color}">${a.sign}</b>${a.name}`:icon(a.tint?'sail':a.color?'bloom':'book')+a.name
 node.hidden=true
 $('#wmarks').append(node)
 return [a.id,node]
}))
const hand=()=>innerWidth<700||matchMedia('(pointer:coarse)').matches
let nearTag='',introAt=0,awake=false,firstRoam=false
function drawHud(){
 awake=signsRevealed(s)
 world?.refreshDial()
 showTitle()
 const m=mastery(s)
 $('#courthud').innerHTML=btn('learn',`<b>${m.rank}</b><span><strong>六艺谱</strong><small> · ${titles[m.rank-1]}</small><i><u style="width:${m.ratio*100}%"></u></i></span>`,'','fate','成长与六艺谱')+
 `<div>${world?btn('portrait','同行','user','pearl alongside','同行 · 换装与留影 C'):''}${round('night',s.night?'sun':'night',s.night?'切到白昼':'切到月夜')}${round('sound',s.muted?'mute':'sound',s.muted?'开启声音':'静音')}${round('prefs','settings','设置与玩法')}</div>`
 if(s.road==='peace')$('#courthud').insertAdjacentHTML('beforeend',storyLink(s))
 $('#excursions').innerHTML=btn('mentors','问学','book','pearl mentorGate','问学 · 岛主与六艺师徒 U')+btn('roam','行游<kbd>V</kbd><span class="lxTip">点行游，战巨魔、斗机偶、试飞</span>','compass','pearl lxOpen','行游 · 伏魔、机偶、翼坊与游学 V','aria-haspopup="dialog"')+(world?btn(party.id?'party':'discover','<span id="crewCount">'+(party.id?'同游 '+(party.members.length+1):'奇遇')+'</span>','bag','pearl','山海奇遇 · 寻宝、炼器与同游')+round('observe','camera','第一人称取景 Z'):'')
 $('#stepbar').innerHTML=`<div>${btn('chart','舆图','map','pearl mapBtn')}${btn('notes','游记'+(pending(s).length?'<u>'+pending(s).length+'</u>':''),'book','pearl noteBtn')}</div>
 <div>${btn('swim','前游','wave','pearl','按住前游 W')}${round('reset','compass','视角回正')}${round('boost','wind','疾行')}${round('view','eye','静观鲸海 H')}${round('down','fall',world?.submerged?'按住下潜 X':'按住下降 X')}${round('fly',world?.submerged?'jump':'wing',world?.submerged?'按住上浮 · 空格':'轻点跳跃，双击起飞，长按上升')}</div>`
 if(lift!==null)bar.querySelector('[data-a=fly]')?.classList.add('lifting')
 nearTag='\u0001'
}
function refreshStory(){
 const link=$('.yunQuest')
 if(link)link.outerHTML=storyLink(s)
}
function spot(a,announce=true){
 if(a?.region){
  if(found(s,'landfall/'+a.id,a.name,'踏上'+a.name+'。'+a.info)){save();if(announce)notice('抵达'+a.name);drawHud()}
  return
 }
 if(!a||a.sign||s.found[a.id])return
 let msg=a.tint?'访得 '+a.name+' · 染色「'+a.tint+'」':a.color?'采得 '+a.name+' · 千色坞已收录':a.name+'　'+a.info+'　游记里可转动星图。'
 found(s,a.id,a.name,a.info||'为披风和灯会采得了新颜色。')
 save();sound.sfx('good');if(announce)notice(msg,3900);drawHud()
}
function arrive(id){
 const a=lookup[id]||region(id)
 if(a&&mode==='world'&&!idle){
  introAt=0
 }
}
let proof=null
function observe(k){
 if(!world)return
 back()
 if(k&&k!=='bay')world.go(k,true)
 const on=k?true:!world.first
 if(!on){clearTimeout(toastId);callout.classList.remove('show');quest.clear()}
 world.observe(on,k==='bay')
 nearTag='';introAt=0
 if(on){
  $('#sight').innerHTML='<div class="lensNav">'+btn('observe',world.submerged?'浮出水面':'收镜','back')+btn('album','拾影册','book')+'</div><i class="reticle"></i><div class="exposure">'+btn('recenter','<span id="clue"></span>','target')+btn('shutter','拍照','camera','solid')+'</div><output id="focal"></output>'
  $('#sight').insertAdjacentHTML('beforeend','<div class="lensBox"></div>')
  if(world.submerged)$('#sight').insertAdjacentHTML('beforeend','<div class="diveNav">'+btn('palace','龙宫','wave')+btn('discover','寻宝','bag')+'</div><div class="stoneTip" hidden>点光圈奏响</div><div class="bayMusic">'+btn('chime','<span id="bellCue"></span>','music','pearl','','aria-label="循声或奏响水下乐石"')+'</div>')
  toast(world.submerged?(hand()?'摇杆前游 · 拖动转向 · 右下角浮潜':'W 前游 · 空格上浮 · X 下潜 · R 循声'):hand()?'拖动转向，双指变焦，摇杆移动':'拖动转向 · 滚轮变焦 · P 拍照 · Z 收镜',3000)
 }
 pilot.classList.toggle('seaSurvey',on)
 pilot.classList.toggle('inWater',world.submerged)
 for(let [name,text,ic] of [['fly',world.submerged?'按住上浮 · 空格':'轻点跳跃，双击起飞，长按上升',world.submerged?'jump':'wing'],['down',world.submerged?'按住下潜 X':'按住下降 X','fall']]){
  const el=bar.querySelector('[data-a='+name+']')
  el.title=text;el.setAttribute('aria-label',text);el.innerHTML=icon(ic)
 }
 canvas.focus({preventScroll:true})
}
function takePhoto(){
 if(!world?.first)return
 proof=expose(canvas,s,world.frameSubject());world.save();sound.sfx('good');open('proof')
}
function throughLens(){
 const q=world.frameSubject(),sub=world.submerged
 const chest=quest.byHand(),box=$('.lensBox')
 if(box&&box.dataset.chest!==(chest?.id||'')){
  box.dataset.chest=chest?.id||''
  box.innerHTML=chest?btn('unseal','开启'+chest.name,'bag','solid'):''
 }
 if(sub){
  const deep=world.diveEye.z< -11.5
  $('.bayMusic').hidden=deep
  const nav=$('.diveNav button')
  if(nav.dataset.a!==(deep?'palace/bell':'palace')){
   nav.dataset.a=deep?'palace/bell':'palace'
   nav.innerHTML=icon('wave')+(deep?'回铜钟':'龙宫')
  }
  const r=world.trail
  const tip=r.done?'看星鲸':r.near?'奏响「'+r.q.name+'」':r.auto?'停下':'循声 · '+r.q.name+'　'+Math.ceil(r.d)+' m'
  const lab=(r.done?'三音和鸣':r.line+'　'+r.count+'/3')+'<b>'+tip+'</b>'
  const hint=$('.stoneTip')
  if(hint)hint.hidden=!(r.near&&!r.auto)
  const cue=$('#bellCue')
  if(cue&&cue.innerHTML!==lab)cue.innerHTML=lab
 }
 const line=q?q.name+' · '+q.hint:sub?(world.diveEye.z< -11.5?'北海龙宫 · 自由取景':'鲸落湾'):'自由取景'
 const clue=$('#clue')
 if(clue&&clue.textContent!==line){
  clue.textContent=line;clue.parentElement.disabled=!q
  clue.parentElement.title=q?'对准'+q.name:'可拍任意风景'
 }
 pilot.classList.toggle('composed',!!q?.ready)
 pilot.classList.toggle('inAir',sub||world.trek.air)
 const txt=sub?(world.diveEye.z< -11.5?'龙宫　水深 ':'鲸落湾　水深 ')+world.depth.toFixed(1)+' 米':hand()?'拖动转向 · 双指变焦':'Z 收镜　P 拍照　拖动转向'
 if($('#focal').textContent!==txt)$('#focal').textContent=txt
}
function hud(p,near,project,t,kite){
 if(world)party.draw(p,t,world.first||!!idle||sentinel.fallen||mode!=='world')
 if(sentinel.fallen)return
 if(modal||idle)return
 const moving=!!p.way.length
 const id=p.target
 let label='',tag='',up=near?.sign
 const sweeping=world?.sweeping
 pilot.classList.toggle('sweeping',!!sweeping)
 const trek=world.trek,context=roamingHud(p,trek,hand(),near,sound.performing)
 pilot.classList.toggle('inAir',trek.air)
 pilot.classList.toggle('onBack',trek.aboard)
 pilot.classList.toggle('seaSurvey',world.first)
 quest.compass()
 const chest=quest.byHand(),team=party.hud(p)
 if(world.first){throughLens();return}
 if(sweeping){tag='sweep';label=btn('stop','略过远眺','fast','pearl')}
 else if(team){[tag,label]=team}
 else if(chest){tag='box'+chest.id;label=btn('unseal','开启'+chest.name,'bag','solid goInside')+'<small>'+chest.where+'　·　'+(hand()?'轻点开匣':'按 F 开匣')+'</small>'}
 else if(context){[tag,label]=context}
 else if(moving&&id){
  const a=id==='observatory'?starHall:field.find(q=>q.id===id)
  if(a){
   tag='to'+id
   label=btn('stop',a.name+'　<span id="waitDist"></span>','close','pearl')
  }
 }else if(moving){
  tag='to-ground'
  label=btn('stop','停步　<span id="waitDist"></span>','close','pearl')
 }else if(atCourt(p)){
  const here=atHall(p)
  tag='palace'+here+beyond(s)
  label='<div class="airstrip"><small>云上宫阙　·　'+(here?'观星阁':'北行过桥，沿白玉阶登阁')+'</small><div>'+(here?btn('observatory','观星阁','spark','solid'):btn('walk/observatory','循阶登阁','wing','solid'))+btn('nine','时空之门','spark')+btn('verse/12','小学诗词','book')+'</div></div>'
 }else if(near?.tint&&s.found[near.id]){
  tag=near.id+'-meet'
  label=btn('meet/'+near.id,'<span>'+near.name+'　'+letter(near.id).who+'</span>','heart','solid goInside')+'<small>海上来信 · '+letter(near.id).title+'</small>'
 }else if(onIsle(p)&&p.on){
  ;[tag,label]=lingHUD(s,p)
 }else if(near?.region&&p.on){
  tag=near.id+'-landing'+trek.mode
  label='<div class="airstrip"><small>'+near.name+'</small><div>'+btn(near.route,near.action,near.glyph,'solid')+(near.id==='forge'?btn('abyss','下镇妖窟','blade')+btn('forest/mushroom','蘑菇世界','bloom'):near.id==='horse'?btn(trek.mode==='horse'?'motion/walk':'motion/horse',trek.mode==='horse'?'下马':'唤马','horse')+btn('stable','马厩','bag'):'')+'</div></div>'
 }else if(near?.id==='tree'){
  const count=(s.wish?1:0)+(s.fallen?.length||0)
  tag='tree'+count
  label='<div class="airstrip"><small>无言树　·　'+(count?'树下有 '+count+' 片叶，轻点可捡起':'写一封信，留下一片叶')+'</small><div>'+(count?btn('direct/tree','捡起树叶','leaf','solid')+btn('newLeaf','写新叶','pen'):btn('direct/tree','写一片叶','leaf','solid'))+btn('forest/tree','巨木之森','sprout')+'</div></div>'
 }else if(near?.gua&&!near.aux){
  const done=courseProgress(s,near.id).cleared
  tag=near.id+'-chapter'+done
  label='<div class="airstrip"><small>'+(awake?near.gua+' · '+near.name+'　'+near.dir+'属'+near.element:near.name+'　'+near.dir)+'</small><div>'+btn('chapters/'+near.id,near.sign+'艺十关　'+done+'/10','book','solid')+btn('direct/'+near.id,near.action,'play')+btn('audience/'+near.id,'请教','','pearl mAsk')+'</div></div>'
 }else if(up){
  tag=near.id+'-in';label=btn('direct/'+near.id,'<span>'+near.name+'　'+near.action+'</span>','play','solid goInside')+'<small>'+near.info+'</small>'
 }else if(dist(p,center)<6&&(s.guide||world.overhead)&&!moving){
  tag=world.overhead?'plazaTop':'plaza'
  if(!awake)label='<div class="airstrip"><small>'+revealHint(s)+'</small><div>'+btn('learn','六艺十关','book','solid')+btn(world.overhead?'stop':'meridian',world.overhead?'回到地面':'俯瞰照花台','eye')+'</div></div>'
  else label='<div class="splitRoad">'+octants.map(a=>btn('walk/'+a.id,a.art,'','directional',a.gua+' · 前往'+lookup[a.id].name,'style="--tint:'+lookup[a.id].color+'"')).join('')+'</div><div class="dialControls">'+(world.overhead?btn('octave','听八方','music','pearl aerialView'):'')+btn(world.overhead?'stop':'meridian',world.overhead?'回到地面':'俯瞰太极台','eye','pearl aerialView')+'</div>'
 }else if(!moving&&p.run<.12&&dist(p,origin)<6&&s.guide){
  const fresh=performance.now()<introAt
  tag='gate'+hand()+fresh
  label=btn('walk/plaza','过桥入院','arrow','solid crossGate')+(fresh?'<small>'+(hand()?'拖动转向　双击羽毛起飞':'WASD 行走　双按空格起飞　V 行游')+'</small>':'')
 }else if(performance.now()<introAt&&!moving&&p.run<.1&&s.guide){
  tag='start'+hand()
  label=`<span class="firstSteps">${hand()?'摇杆行走，拖动画面转身':'WASD 行走　拖动画面转身'}　<b>舆图可直达六艺</b></span>`
 }else if(p.boat){tag='boat';label='<span class="firstSteps">泛舟 · 向远方的岛屿驶去</span>'}
 else if(!s.guide)tag=''

 pilot.classList.toggle('lxFirst',firstRoam&&tag.startsWith('gate')&&performance.now()<introAt+6500)
 if(tag!==nearTag){nearTag=tag;nearEl.innerHTML=label;nearEl.classList.toggle('junction',tag.startsWith('plaza'))}
 const skillTime=$('#skillTime')
 if(skillTime){const v=trek.cooldown?'　'+trek.cooldown+'s':hand()?'':'　R';if(skillTime.textContent!==v)skillTime.textContent=v}
 const altitude=$('#flightHeight')
 if(altitude)altitude.textContent=trek.goal==='region'&&trek.destination?'还剩 '+Math.ceil(dist(p,trek.destination))+' m':trek.goal==='whale'?'距鲸 '+trek.range+' m':'离地 '+trek.height+' m'
 const distance=$('#waitDist')
 if(distance&&moving)distance.textContent=Math.ceil(dist(p,p.way.at(-1)))+' 步'
 const occupied=[]
 if(onIsle(p)&&!sweeping&&!world.overhead&&!trek.air&&!trek.aboard&&!trek.pose&&s.guide)world.ling.labels(project,occupied)
 if(!sweeping&&!world.overhead&&!trek.air&&!trek.aboard&&!trek.pose&&s.guide)world.defense.academy.labels(project,occupied)
 let candidates=field.map(a=>[a,dist(a,p)]).sort((a,b)=>a[1]-b[1])
 for(let [a,d] of candidates){
  const el=targets[a.id]
  let can=!atCourt(p)&&!world.overhead&&!trek.aboard&&!trek.pose&&s.guide&&d>4.6&&d<(a.region?trek.air?215:122:a.sign?56:a.tint?80:23)&&(!s.found[a.id]||a.sign||a.tint)&&a!==near
  if(!can){el.hidden=true;continue}
  let pt=project(a.x,(a.y??floor(a.x,a.z))+(a.sign?4.8:2.7),a.z)
  let {x,y}=pt
  // In short landscape viewports, the right half of the scene is already
  // clear below the single row of controls. Leave space for the label itself.
  const top=innerHeight<475&&innerWidth>innerHeight?(x<302?141:92):(x<354?163:105)
  if(!pt.visible||x<57||x>innerWidth-57||y<top||y>innerHeight-75||
    (Math.abs(x-innerWidth/2)<65&&y>innerHeight*.45&&y<innerHeight*.78)||
    (trek.air&&Math.abs(x-innerWidth/2)<Math.min(innerWidth*.47,innerHeight*.4+50)&&y>innerHeight*.31&&y<innerHeight*.77)||
    (kite&&Math.abs(kite.x-x)<kite.r+61&&y>kite.y-.88*kite.r&&y<kite.y+1.25*kite.r+38)||
    occupied.some(o=>Math.abs(x-o.x)<111&&Math.abs(y-o.y)<48)||occupied.length>=(hand()?3:5)){
   el.hidden=true;continue
  }
  occupied.push(pt)
  el.hidden=false;el.style.transform=`translate3d(${Math.round(x)}px,${Math.round(y)}px,0) translate(-50%,-100%)`
 }
}
function build(){
 if(world||bad)return
 try{
  world=createWorld(canvas,im,s,{active,watches:()=>sentinel.view(),save,portal:k=>{if(active()&&!idle&&!world.first)rest(k)},clearPads,peers:()=>party.members,spatial:sound.spatial,inCourse:()=>separateMaps.includes(idle),discovery:(key,t,d)=>{if(found(s,'journey/'+key,t,d))save()},inspect:k=>rest('portrait',k),pickLeaf:at=>open('tree',at),spot,arrive,hud,dusk,play:sound.play,return:()=>rest('ride'),bonus:()=>rank-1,toast,sfx:sound.sfx})
 }catch(e){
  console.error(e);bad=true
  stage.classList.add('flatonly')
  canvas.style.backgroundImage='url("'+art.cape+'")';canvas.tabIndex=-1
 }
}
// The title studio has its own lifecycle. No adventure or countdown starts here.
function fitting(tryId){
 back()
 if(!s.muted)resumeAudio()
 mode='studio';idle='mirror';title.hidden=true;stage.hidden=false
 pilot.hidden=false;pilot.className='atRest'
 function leave(){
  tickIdle?.stop();tickIdle=null;idle=''
  hasFace=!!s.modes.visage?.face
  world?.fieldKit.hero.setFace(s.modes.visage?.face)
  $('#rest').replaceChildren();pilot.className='';stage.hidden=true
  mode='title';title.hidden=false;showTitle();$('#start').focus({preventScroll:true})
 }
 try{tickIdle=mirror($('#rest'),s,{tryId,exit:leave,sfx:sound.sfx,save})}
 catch(error){leave();console.error(error);toast('照影台暂时未能打开，请检查浏览器的三维加速设置。')}
}
function start(){
 display.leave()
 if(started&&mode!=='title')return
 if(!s.muted)resumeAudio()
 const first=!s.started
 lastFrame=performance.now();started=true;rank=mastery(s).rank;mode='world';s.started=true;save()
 title.hidden=true;stage.hidden=false;pilot.hidden=false
 build();firstRoam=first;drawHud();introAt=performance.now()+9200;worldMusic()
 canvas.focus({preventScroll:true})
 if(!world){standby();open('chart')}
 else{
  if(first&&!sentinel.fallen&&!matchMedia('(prefers-reduced-motion:reduce)').matches){world.opening();sound.sfx('whale')}
  world.draw(.001);sound.sfx('wind')
 }
 if(!book.allowed)toast('当前进度仅在此页有效，记得在设置里导出行囊。',5500)
}
function standby(){
 if(world)return
 const map=$('#wmarks')
 map.style.backgroundImage='url("'+art[s.night?'moon':'cape']+'")'
 nearEl.innerHTML=btn('chart','展开舆图','map','solid goInside')+'<small>平面游览 · 从地名进入六艺</small>'
}
function back(){
 if(modal==='dye')refreshStory()
 cancelLesson?.();cancelLesson=null
 if(modal==='proof')proof=null
 if(modal==='confirm')importing=null
 if(modal==='tree')sheet.querySelector('textarea')?.blur()
 modal='';sheet.hidden=true;sheet.innerHTML=''
 stage.inert=title.inert=false
 if(mode==='world'){if(!world)standby();else canvas.focus({preventScroll:true})}
 else if(mode==='title')$('#start').focus({preventScroll:true})
}
function home(){
 display.leave()
 party.leave();quest.clear()
 sound.spatial?.(0,null)
 back()
 if(idle)resume()
 world?.stop();world?.save();save()
 mode='title';title.hidden=false;stage.hidden=true;showTitle()
 sound.scene('title')
}
function toggleVeil(){
 if(idle!=='ride'&&idle!=='rest')return
 const calm=pilot.classList.toggle('calm')
 canvas.focus({preventScroll:true})
 if(calm)toast('轻点画面或按 H 显示，Esc 返回。',1450)
 else{clearTimeout(toastId);callout.classList.remove('show')}
}
canvas.addEventListener('click',()=>{if(pilot.classList.contains('calm'))toggleVeil()})
const separateMaps=['front','rampart','mirror','course','abyss','titan','arena','nine','treeWood','mushroom']
function resume(){
 if(idle==='ride')refreshStory()
 tickIdle?.stop?.()
 if(idle==='mirror')world?.fieldKit.hero.setFace?.(s.modes.visage?.face)
 if(separateMaps.includes(idle))world?.setSize()
 if(mastery(s).rank>rank)notice('海上又多了一件故事。')
 sound.quiet?.('');idle='';tickIdle=null;world?.setIdle('')
 pilot.className='';$('#rest').innerHTML=''
 canvas.focus({preventScroll:true});worldMusic()
}
function useGear(){
 const item=s.attire?.item
 if(!world||!item||item==='none')return
 if(idle)resume()
 if(item==='flute')enter('music')
 else open(item==='letter'?'notes':'chart')
}
function rest(k,first){
 display.leave()
 if(s.road==='peace'&&['rampart','front'].includes(k))return
 if(sentinel.fallen)return
 if(k==='portrait'){clearTimeout(toastId);callout.classList.remove('show')}
 if((k==='choir'||k==='sky')&&book.allowed){clearTimeout(toastId);callout.classList.remove('show')}
 tickIdle?.stop?.()
 back()
 if(!world&&k!=='rest'&&k!=='choir'){open('chart');return}
 idle=k;pilot.className='atRest';world?.setIdle(idle)
 if(!world)canvas.style.backgroundImage='url("'+art[s.night?'moon':'cape']+'")'
 tickIdle=null
 worldMusic()
 if(idle==='treeWood'||idle==='mushroom'){
  clearTimeout(toastId);callout.classList.remove('show');sound.spatial?.(0,null)
  try{
   tickIdle=forest($('#rest'),s,idle==='treeWood'?'tree':'mushroom',{
    save,exit:resume,spatial:sound.spatial,sfx:sound.sfx,visit:id=>rest(id==='tree'?'treeWood':'mushroom'),
    music:night=>sound.scene(night?'night':'world')
   },world.fieldKit)
  }catch(error){console.error(error);resume();toast('林间雾浓，尝试轻盈画质后再来。')}
 }
 else if(idle==='front'){
  clearTimeout(toastId);callout.classList.remove('show')
  try{
   tickIdle=guardIsland($('#rest'),s,first,{save,fall:sentinel.fall,sfx:sound.sfx,exit(){resume();sentinel.fronts(first.id)}})
  }catch(e){console.error(e);resume();toast('未能打开战场，请检查三维加速设置。')}
 }
 else if(idle==='rampart'||idle==='abyss'||idle==='arena'||idle==='titan'||idle==='nine'||idle==='mirror'){
  clearTimeout(toastId);callout.classList.remove('show')
  const api={exit(){const fighting=idle==='rampart';resume();if(fighting)sentinel.leaveBattle()},
   get stage(){return sentinel.stage},get clues(){return sentinel.clues},get line(){return sentinel.line},win:sentinel.win,fall:sentinel.fall,look:world?.look,save,sfx:sound.sfx,toast,get muted(){return s.muted},toggleMute,read:id=>{resume();open('verse',id)}}
  try{
   tickIdle=idle==='arena'?party.battle($('#rest'),api,world.fieldKit):idle==='titan'?titan($('#rest'),s,api,world.fieldKit):idle==='rampart'?rampart($('#rest'),s,api):idle==='mirror'?mirror($('#rest'),s,api):idle==='abyss'?abyss($('#rest'),s,api):nine($('#rest'),s,api,first)
   if(!tickIdle.stop)tickIdle.stop=()=>tickIdle?.dispose?.()
  }catch(e){console.error(e);resume();toast('这处秘境未能打开。请试试轻盈画质。',3500)}
 }
 else if(idle==='portrait')tickIdle=portraits($('#rest'),s,world.glass,{save,toast,dusk,sound,resume,useGear},first)
 else if(idle==='sky')world.sky.show($('#rest'))
 else if(idle==='choir')tickIdle=sing($('#rest'),s,{toast,save,sound,ring:(n,k)=>world?.ring(n,k),feast:()=>{resume();enter('show')}})
 else tickIdle=pauseOverlay(idle,$('#rest'),s,{dusk,ambience:k=>{save();sound.quiet?.(k)}})
}
function lookSettings(root,look){
 const item=document.createElement('div');item.className='tiltControl'
 item.innerHTML='<div class="prefLine"><b>体感视角</b><div class="dock">'+btn('tilt','开启','compass')+btn('tiltCenter','校准','target')+'</div></div><p role="status"></p>'
 const level=[0,1,2].includes(s.lookBank)?s.lookBank:1
 item.innerHTML+='<div class="prefLine"><b>镜头倾斜</b><div class="dock">'+['关闭','轻柔','明显'].map((name,i)=>btn('lookBank/'+i,name,'',i===level?'solid':'pearl','','aria-pressed="'+(level===i)+'"')).join('')+'</div></div>'+(matchMedia('(prefers-reduced-motion: reduce)').matches?'<p>系统已开启减少动态效果，暂不倾斜。</p>':'')
 root.querySelector('.settinglist').prepend(item)
 return look.subscribe(current=>{
  const toggle=item.querySelector('[data-a=tilt]')
  toggle.innerHTML=icon('compass')+(current.enabled?'关闭体感':'开启体感')
  toggle.setAttribute('aria-pressed',String(current.enabled))
  item.querySelector('[data-a=tiltCenter]').disabled=!['gravity','orientation'].includes(current.status)
  item.querySelector('[role=status]').textContent=current.status==='off'?'手机轻轻倾转看四周，回到原来握姿停下。电脑用方向键看四周，WASD 移动。':current.message
 })
}
function open(k,id){
 display.leave()
 if(k==='audience'&&!canMeet(s,person(id))){toast('此岛已失守，等山海重开再来拜会。');return}
 sound.spatial?.(0,null)
 cancelLesson?.();cancelLesson=null
 clearTimeout(toastId);callout.classList.remove('show');world?.stop()
 if(idle)resume()
 if(k==='prefs'&&mode==='title')k='cover'
 const needsWarning=(k==='prefs'||k==='cover')&&!book.allowed&&!sheet.querySelector('.settinglist [role=alert]')
 const scroll=k===modal&&k!=='chart'&&!['academy','mentors','audience','ling'].includes(k)&&!needsWarning?$('.sheet-scroll')?.scrollTop:0
 modal=k;sheet.hidden=false;stage.inert=title.inert=true
 switch(k){
  case 'story':{
   const page=storyPage(s,im)
   sheet.innerHTML=page.html
   sheet.querySelector('.yunPageArt').style.backgroundImage='url("'+page.image+'")'
   break
  }
  case 'ling-book':sheet.innerHTML=lingBook(s);break
  case 'ling':cancelLesson=lingPanel(sheet,s,id,world.ling);break
  case 'mentors':sheet.innerHTML=directory(s,id);break
  case 'audience':{
   const q=person(id),stage=world?.defense.academy
   quest.clear()
   if(stage)world.visit(stage.meet(id))
   if(islandLetters(id)||q.place.region&&id!=='cloud')spot(q.place,false)
   recordVisit(s,q);save()
   cancelLesson=conversation(sheet,s,q,{stage,save,sfx:sound.sfx,renew:drawHud})
   break
  }
  case 'party':party.menu();break
  case 'vault':case 'market':cancelLesson=chestWindow.menu(k,id);break
  case 'verse':cancelLesson=verseRoom(sheet,s,id,{canTravel:!!world,save,unmute:toggleMute,sfx:sound.sfx});break
  case 'observatory':orbitTrial(sheet,s,{save,p:world?.p,sfx:sound.sfx,toast});break
  case 'treasury':cancelLesson=treasury(sheet,id,{sfx:sound.sfx});break
  case 'he':case 'jie':cancelLesson=garden(sheet,k,s,{sfx:sound.sfx,save,drawHud});break
  case 'discover':sheet.innerHTML=quest.menu();break
  case 'stable':sheet.innerHTML=quest.stable();break
  case 'forge':sheet.innerHTML=quest.fireMenu();break
  case 'smelt':sheet.innerHTML=quest.smelt();break
  case 'album':sheet.innerHTML=portfolio(s,world?.first);break
  case 'proof':sheet.innerHTML=proof.html;break
  case 'silk':cancelLesson=swordSilk(sheet,s,{save,sfx:sound.sfx,air:world?.trek?.mode==='sword',canFly:!!world});break
  case 'wings':cancelLesson=wingStudio(sheet,s,{save,sfx:sound.sfx,air:world?.trek.mode==='wing',apply(fly){
   world.equipWings();nearTag=''
   if(fly&&world.trek.mode!=='wing')motion('wing')
   else {back();sound.sfx('good')}
   toast(world.trek.wing.name+' · '+(world.trek.mode==='wing'?'长按上升，松开悬停':'已装备，双击起飞'),2200)
  }});break
  case 'roam':firstRoam=false;pilot.classList.remove('lxFirst');showRoam(sheet,s,world?.trek,world?.p);break
  case 'academy':cancelLesson=academy(sheet,s,id,{im,save,sound,finish(id,trial){const r=summary(s,id,trial);if(r.raised)notice('阅历提升');else drawHud();return r}});break
  case 'chart':chart(sheet,s,world?.p||origin,id,!world);break
  case 'learn':sheet.innerHTML=learn(s);break
  case 'notes':sheet.innerHTML=notes(s,!world);break
  case 'prefs':case 'cover':
   sheet.innerHTML=prefs(s,book.allowed,bad,book.conflict,book.unreadable)
   display.sync()
   if(world?.look&&k==='prefs')cancelLesson=lookSettings(sheet,world.look)
   break
  case 'meet':meet(sheet,s,id,im,{save,refreshStory,toast,sfx:sound.sfx,renew:()=>{drawHud();if(mastery(s).rank>rank)notice('一封新信')}});break
  case 'stars':stargaze(sheet,s,id,im,{save,sfx:sound.sfx,flat:!world,changed:()=>{rank=mastery(s).rank;drawHud()}});break
  case 'tree':
   cancelLesson=wishTree(sheet,s,{
    save,toast,close:back,sfx:sound.sfx,
    hold:at=>{if(world){world.grove.hold(at);world.draw(.001)}},
    put:()=>world?.grove.hold(),
    breeze:(type,at)=>world?.grove.breeze(type,at)
   },id)
   break
  case 'dye':coloring(sheet,s,(ink,show)=>{
    s.dyes=savedDyes(s);s.color=ink;s.dyes=savedDyes(s);found(s,'染','取山色入衣','把两种颜色绞在一起，让风也有了颜色。')
    save();back();sound.sfx('good');notice('新颜色已染上披风。')
    if(show)enter('show')
   });break
  case 'confirm':sheet.innerHTML=paper(k,`<p>载入后，现有的进度和作品将被替换，树洞的留言保留。可以先下载当前行囊。</p><div class="dock">${btn('export','导出现有行囊','save')}${btn('confirm','确认载入','check','solid')}</div>`,'载入行囊');break
 }
 if(k!=='meet')$('.sheet-scroll').scrollTop=scroll||0
 if(k==='roam'&&id==='poses'){
  const selected=sheet.querySelector('.poseRack .solid')
  selected?.focus({preventScroll:true})
  sheet.querySelector('.poseRack')?.scrollIntoView({block:'center'})
  return
 }
 if(k==='chart'&&id){
  // Pins sit below a long list on narrow phones. Keep the two sections
  // in a stable order and bring the title and travel buttons into view.
  const pane=sheet.querySelector('.sheet-scroll'),entry=sheet.querySelector('.chartFocus')
  pane.scrollTop=Math.max(0,entry.offsetTop+entry.offsetHeight+14-pane.clientHeight)
  const first=entry.querySelector('button')||sheet.querySelector('.islePin.on')
  if(first){first.focus({preventScroll:true});return}
 }
 sheet.querySelector('header .wh-round')?.focus({preventScroll:true})
}
function go(id,instant){
 quest.clear()
 if(world?.first)observe()
 back()
 if(!world){
  const a=field.find(n=>n.id===id)
  if(a?.tint){spot(a);open('meet',id)}
  else if(a?.sign)enter(id)
  else if(a){spot(a);open('notes')}
  else open('chart')
  return
 }
 if(consumed(s,id)){toast('此岛已陷落。击败天魔，重开山海。');return}
 world.go(id,instant)
 introAt=0
}
function lingAction(key,id){
 if(world?.first)observe()
 islandAction(key,id,s,{world,open,go,back,save,toast,sfx:sound.sfx,motion,refresh:drawHud})
}
function motion(k){
 if(world?.first)observe()
 back()
 if(!world)return
 world.stop()
 world.trek.action(k)
 canvas.focus({preventScroll:true})
}
function course(kind){
 if(!world)return
 back()
 if(consumed(s,kind)){toast('此地已被魔潮吞没。');return}
 world.stop();world.go(kind,true)
 // Leave the first gate clear. resume() announces any new rank after play.
 clearTimeout(toastId);callout.classList.remove('show')
 spot(region(kind),false)
 idle='course';pilot.className='atRest';world.setIdle(idle)
 tickIdle=world.course($('#rest'),kind,{save,spatial:sound.spatial,sfx:sound.sfx,exit:resume,
  complete(trial){const award=summary(s,'ward',trial);save();drawHud();return award}})
}
function enter(id,advanced=false){
 display.leave()
 if(sentinel.fallen)return
 clearTimeout(toastId);callout.classList.remove('show')
 const a=lookup[id],duel=id==='sword'||id==='mech'
 if(!a&&!duel)return
 if(mode==='title'){back();start()}
 if(mode!=='world')return
 back();world?.stop()
 if(!world&&id==='tower'){open('chart');return}
 if(!s.visited.includes(id)){s.visited.push(id);save()}
 if(duel&&world){world.go('sword',true);spot(region('sword'),false)}
 if(!duel&&world&&(!world.near||world.near.id!==id||world.trek.mode||world.trek.pose))world.go(id,true)
 if(id==='rest'||id==='tower'){
  rest(id==='tower'?'ride':'rest')
  if(id==='tower'&&s.trip.east?.n===0&&!s.trip.east?.done&&!s.air?.count)toast('点「御风行」选一条航线，飞完就能回信给闻川。',4200)
  return
 }
 if(a?.aux||id==='dye'||id==='tree'){open(id);return}
 sound.spatial?.(0,null)
 mode=id;mem=null;play.hidden=false;stage.hidden=true;$('#ocean').inert=true
 const host=document.createElement('div');host.style.cssText='position:absolute;inset:0';play.replaceChildren(host)
 world?.save()
 sound.scene(id==='show'||id==='music'?id:id==='archery'||id==='ward'||duel?'battle':'study')
 const api={
  id,get revealed(){return signsRevealed(s)},progress:s.modes[id]??={},get level(){return report(s,id).l},get seed(){return dateKey()%4999999+1},get calendarDay(){return dateKey()},images:im,color:s.color,
  get muted(){return s.muted},get hangArt(){return !!world},get reduced(){return matchMedia('(prefers-reduced-motion:reduce)').matches},save,exit,toast,toggleMute,sfx:sound.sfx,spatial:sound.spatial,icon,
  play:sound.play,stop:sound.stop,score:sound.status,
  complete(trial){const r=summary(s,id,trial);mem=r;save();return r},
  discover(key,t,desc){
   if(found(s,id+'/'+key,t,desc,id)){save();return true}
   return false
  }
 }
 try{
  if(advanced)dispose=curriculum(host,api)
  else if(id==='mech')dispose=mech(host,s,api,()=>{exit();enter('sword')})
  else if(duel)dispose=sword(host,{...api,modes:{visage:s.modes.visage},cape:s.cape,costume:s.costume,bareCape:s.bareCape,
   qualify(){s.modes.sword.qualified=true;found(s,'sword/first','剑印 · 凌云','试剑台出师，学会御剑飞行。');save()},
   exit(k){exit();if(k==='fly'&&world&&s.modes.sword.qualified)motion('sword');if(k==='titan'&&world)rest('titan');if(k==='mech')enter('mech')}
  })
  else if(id==='show')dispose=festival(host,s,im,api)
  else if(id==='music')dispose=music(host,api)
  else if(id==='archery')dispose=archery(host,api)
  else if(id==='ward')dispose=ward(host,api)
  else dispose=desk(id,host,api)
 }catch(e){
  console.error(e);exit();toast('当前场景未能启动，试试在设置中切换轻盈画质。')
 }
}
function exit(){
 if(mode==='world'||mode==='title')return
 const a=lookup[mode]
 const clean=dispose;dispose=null
 try{clean?.()}finally{
  mode='world';save();worldMusic()
  play.replaceChildren();play.hidden=true;stage.hidden=false;$('#ocean').inert=false
  canvas.focus({preventScroll:true})
  drawHud();if(mem)notice(a.sign+' · '+degrees[mem.level-1]+'　'+mem.award+'　阅历 +'+mem.xp)
  else if(mastery(s).rank>rank)notice('山海间有了新的发现')
  if(!world)open('chart')
 }
}

function artRoom(){
 modal='salon'
 const preview={
  status:sound.status,
  audition(key){
   if(key){
    sound.mute(false)
    if(!s.volume)sound.volume(.62)
    if(s.mix?.music===0)sound.mix({music:1})
   }
   sound.audition(key)
  }
 }
 const close=()=>{
  modal=''
  sound.mute(s.muted);sound.volume(s.volume);sound.mix(s.mix||{})
  sound.audition(null)
  $('#salon-open').focus({preventScroll:true})
 }
 openSalon({sound:preview,onExit:close,onTry(id){
  close()
  if(sentinel.fallen){toast('此生已尽，灵体巡游期间无法易容。');return}
  fitting(id)
 }})
}
$('#ocean').addEventListener('click',e=>{
 const el=e.target.closest('button[data-a]')
 if(!el||el.disabled||el.closest('.oakwrite,.tintBox'))return
 const [key,param]=el.dataset.a.split('/')
 if(s.road==='peace'&&['fronts','seal','rampart'].includes(key))return
 if(mode==='title'&&(key==='yunMode'||key==='yunCast')){beginIntro(key==='yunMode'?'mode':'cast');return}
 if(mode==='title'&&key==='salon'){artRoom();return}
 if(mode==='title'&&key==='codex'){inspectGuest('N04',sentinel.fallen?null:fitting);return}
 if(mode==='world'&&sentinel.fallen)return
 if(mode==='title'&&key==='mirror'&&!sentinel.fallen){fitting();return}
 if(mode==='title'&&sentinel.fallen&&['trips','mirror','rampart'].includes(key)){back();start();return}
 if(key.startsWith('party-')){party.act(key,param);return}
 if(mode==='title'&&!['party','vault','market','switch','host','join','depart','salute','start','sound','prefs','back','export','confirm','import','retrySave','home','quality','guide','rain'].includes(key)){
  back();start()
 }
 if(key.startsWith('ling-')){if(!sentinel.fallen)lingAction(key,param);return}
 switch(key){
  case 'start':start();break
  case 'party':open('party');break
  case 'vault':case 'market':open(key,param);break
  case 'switch':case 'host':case 'depart':case 'salute':case 'follow':party.act(key,param);break
  case 'treasury':if(cache(param)&&owned(s,param))open('treasury',param);break
  case 'chapters':if(school.some(a=>a.id===param)){if(world?.first)observe();enter(param,true)}break
  case 'discover':case 'stable':open(key);break
  case 'palace':case 'track':case 'untrack':case 'unseal':case 'forge':case 'steed':
  case 'smelt':case 'inspire':case 'strike':case 'undoBlow':case 'quench':
   if(world?.first&&['steed','forge'].includes(key))observe()
   quest.act(key,param);break
  case 'forest':if(world){if(world.first)observe();rest(param==='tree'?'treeWood':'mushroom')}break
  case 'fronts':if(world)sentinel.fronts();break
  case 'rampart':if(world)sentinel.battle();break
  case 'mirror':if(world){if(world.first)observe();rest('mirror')}break
  case 'mech':if(world?.first)observe();enter('mech');break
  case 'titan':if(world){if(world.first)observe();rest('titan')}break
  case 'abyss':if(world){go('forge',true);rest('abyss')}break
  case 'nine':if(world){if(world.first)observe();rest('nine',param)}break
  case 'verse':open('verse',param);break
  case 'observatory':if(world&&atHall(world.p))open('observatory');else go('cloud',true);break
  case 'dimension':
   if(!unlocked(s)||!world)break
   s.dimension=!beyond(s);back()
   if(!s.dimension)world.restoreSolid()
   save()
   toast(s.dimension?'高维空间已开启 · 行游中可关闭':'已恢复实体碰撞');break
  case 'trips':open('roam');break
  case 'album':open('album');break
  case 'observe':observe();break
  case 'seek':observe(param);break
  case 'shutter':takePhoto();break
  case 'chime':world?.chime();canvas.focus({preventScroll:true});break
  case 'recenter':world?.frameSubject(true);canvas.focus();break
  case 'keep':{
   if(!proof)break
   const a=document.createElement('a');a.href=proof.full;a.download='鲸海纪元·'+proof.caption+'.png'
   document.body.append(a);a.click();a.remove();break
  }
  case 'aurora':
   if(world?.first)observe()
   else back()
   if(!s.night)dusk()
   if(world){world.go('ski',true);world.p.view=2.17;world.p.pitch=.258;world.p.zoom=4.22}
   toast('霁云雪山 · 抬头看夜空');break
  case 'roam':if(world?.first)observe();open('roam',el.hasAttribute('data-poses')?'poses':'');break
  case 'academy':open('academy',param);break
  case 'motion':motion(param);break
  case 'course':course(param);break
  case 'sound':toggleMute();if(modal)open(modal)
   if(idle&&el.closest('#rest')){el.innerHTML=icon(s.muted?'mute':'sound');el.setAttribute('aria-label',s.muted?'开启声音':'静音')}
   break
  case 'prefs':case 'learn':case 'notes':case 'chart':open(key);break
  case 'back':back();break
  case 'home':home();break
  case 'night':dusk();canvas.focus();break
  case 'octave':if(!awake)break;if(s.muted)toast('已静音，打开声音可听八方合奏');world?.listenDial();break
  case 'meridian':if(world?.first)observe();back();quest.clear();world?.overview();break
  case 'pin':open('chart',param);break
  case 'pinCenter':{
   const pin=sheet.querySelector('.islePin.on')
   pin?.focus({preventScroll:true})
   pin?.scrollIntoView({block:'center',inline:'nearest'})
   break
  }
  case 'walk':case 'hop':go(param,key==='hop');break
  case 'mentors':case 'audience':if(world?.first)observe();open(key,param);break
  case 'seal':if(world)sentinel.speak(+param);break
  case 'story':if(s.road==='peace'){if(world?.first)observe();open('story')}break
  case 'storyVisit':{
   if(s.road!=='peace'||!islandLetters(param))break
   quest.clear()
   const q=person(param),academy=world?.defense.academy
   if(academy){
    world.visit(academy.meet(param));academy.leave()
    world.draw(.001)
   }
   spot(q.place,false);recordVisit(s,q);save()
   open('meet',param)
   break
  }
  case 'storyEnd':
   if(returnLamp(s)){
    quest.clear();world?.go('gate',true);world?.draw(.001)
    save();drawHud();open('story');sound.sfx('whale')
   }
   break
  case 'meet':open('meet',param);break
  case 'stars':open('stars',param);break
  case 'overhead':
   if(visions[param]&&s.found[starKey(param)]){
    s.constellation=+param;save()
    if(!world){open('notes');toast('已选中「'+visions[param].name+'」');break}
    if(!s.night)dusk()
    enter('rest')
    if(idle==='rest')$('#rest [data-a=breathe]')?.click()
   }
   break
  case 'tideSong':
   if(s.muted)toast('当前已静音，可点右上角声音再听。')
   else if(sound.tideSong())toast('山海行游　·　听潮阁五器合奏',2050)
   canvas.focus({preventScroll:true});break
  case 'listen':sound.play(melody(s));toast('海上来信 · 听见来自群岛的旋律');break
  case 'newLeaf':open('tree','new');break
  case 'direct':{
   if(world?.first)observe()
   enter(param)
   // Only the two named shortcuts should open a subroom. A saved painting
   // or finished puzzle may keep the usual footer hidden, so use 选关 then.
   const door=el.dataset.desk
   if(door&&mode===param){
    const target='[data-d="'+door+'"]'
    if(!play.querySelector(target))play.querySelector('[data-d=choose]')?.click()
    play.querySelector(target)?.click()
   }
   break
  }
  case 'stop':world?.stop();canvas.focus();break
  case 'boost':world?.boost();canvas.focus();break
  case 'fly':world?.fly();canvas.focus();break
  case 'reset':world?.reset();canvas.focus();break
  case 'sky':rest('sky');break
  case 'choir':rest('choir');break
  case 'portrait':rest('portrait');break
  case 'view':rest('view');break
  case 'resume':resume();break
  case 'veil':toggleVeil();break
  case 'silk':open('silk');break
  case 'wings':if(world)open('wings');break
  case 'lookBank':
   if(['0','1','2'].includes(param)){
    s.lookBank=Number(param);save()
    for(const option of sheet.querySelectorAll('[data-a^="lookBank/"]')){
     const on=option.dataset.a==='lookBank/'+param
     option.classList.toggle('solid',on);option.classList.toggle('pearl',!on)
     option.setAttribute('aria-pressed',String(on))
    }
   }
   break
  case 'tilt':if(world?.look){const look=world.look;if(look.enabled)look.disable();else look.enable()}break
  case 'tiltCenter':if(world?.look?.calibrate())toast('现在的握姿已设为正中。');break
  case 'guide':s.guide=!s.guide;save();open(modal);break
  case 'rain':s.rain=!s.rain;save();open(modal);break
  case 'quality':s.quality=param;world?.setSize();save();open(modal);break
  case 'retrySave':{
   const ok=save()
   open(modal)
   toast(ok?'本页进度已保存。':book.conflict?conflictMessage:'仍无法写入。请先导出本页行囊。',4200)
   break
  }
  case 'export':
   try{storeBook(s)}catch{toast('未能下载行囊，请允许下载后重试。')}
   break
  case 'import':$('#upload').click();break
  case 'confirm':
   if(!importing)break
   if(!book.replace(importing)){
    toast(book.conflict?conflictMessage:'无法写入存档，未替换当前进度。请保留原行囊，腾出空间或换浏览器重试。',5500)
    break
   }
   importing=null
   location.reload();break
 }
})
sheet.addEventListener('input',e=>{if(e.target.dataset.mix){
 const mix=s.mix??={};mix[e.target.dataset.mix]=e.target.value/100;sound.mix?.(mix);save()
 }else if(e.target.id==='volume'){s.volume=e.target.value/100;sound.volume(s.volume);save()}})
sheet.addEventListener('change',async e=>{
 if(e.target.id==='volume'&&!book.allowed&&!sheet.querySelector('.settinglist [role=alert]')){open(modal);return}
 if(e.target.id!=='upload')return
 const input=e.target,f=input.files[0];input.value=''
 if(!f)return
 importing=null
 try{
  if(f.size>maxBookBytes){toast('行囊超过 16 MB，未替换当前进度。');return}
  const data=await f.text()
  if(!input.isConnected)return
  importing=readBook(data);open('confirm')
 }catch{toast('行囊格式不符，原进度仍然保留。')}
})
window.addEventListener('keydown',e=>{
 if(modal==='salon'||modal==='intro'||mode!=='world'&&mode!=='title'||e.metaKey||e.ctrlKey||e.altKey)return
 const key=e.code
 if(modal){
  if(key==='Escape'&&!e.isComposing){e.preventDefault();back();return}
  if(key==='Tab'){
   const controls=$$('#sheet button:not(:disabled),#sheet input:not([hidden]),#sheet textarea,#sheet select:not(:disabled),#sheet summary').filter(el=>el.getClientRects().length)
   let i=controls.indexOf(document.activeElement)+(e.shiftKey?-1:1)
   if(i<0||i>=controls.length){e.preventDefault();controls[(i+controls.length)%controls.length].focus()}
  }
  if(e.target.matches('textarea,input,select'))return
  if(key==='KeyO'&&['vault','market'].includes(modal)){back();return}
  if(key==='KeyU'&&['mentors','audience'].includes(modal)){back();return}
  if(key==='KeyV'&&modal==='roam'){if(!e.repeat)back();return}
  if((key==='KeyM'&&modal==='chart')||(key==='KeyJ'&&modal==='learn'))back()
  return
 }
 if(e.repeat)return
 if(mode==='title'){if(key==='Enter'&&e.target.tagName!=='BUTTON')$('#start').click();return}
 if(['front','rampart','sky','mirror','abyss','titan','arena','nine','mushroom','treeWood'].includes(idle))return
 if(idle){
  if((idle==='ride'||idle==='rest')&&key==='KeyH'){
   toggleVeil();return
  }
  if(key==='Escape'||key==='KeyH'&&idle==='view')resume()
  return
 }
 if(key==='KeyK'&&world){lingAction('ling-book');return}
 if(key==='KeyO'){if(world?.first)observe();open('vault');return}
 if(key==='KeyU'){if(world?.first)observe();open('mentors');return}
 if(key==='KeyF'&&world&&quest.byHand()){quest.act('unseal');return}
 if(world?.first){
  if(key==='KeyZ'||key==='Escape')observe()
  if(key==='KeyP')takePhoto()
  if(key==='KeyR'&&world.submerged&&world.diveEye.z>=-11.5)world.chime()
  if(key==='KeyF')world.frameSubject(true)
  if(key==='KeyV'){observe();open('roam')}
  if(key==='KeyM'){observe();open('chart')}
  return
 }
 if(key==='KeyZ'&&world){observe();return}
 if(key==='KeyV')open('roam')
 if(key==='KeyB'&&world&&!world.trek.aboard)motion('whale')
 if(key==='KeyC'&&world)rest('portrait')
 if(key==='KeyR'&&world){if(world.trek.beast)motion('pulse');else world.reset()}
 if(key==='KeyG')useGear()
 if(key==='KeyM')open('chart')
 if(key==='KeyJ')open('learn')
 if(key==='Escape'){
  if(world?.trek.goal)motion('stop')
  else if(world?.trek.pose)motion('stand')
  else if(world?.p.way.length)world.stop()
  else open('prefs')
 }
 if(key==='KeyF'&&world&&atCourt(world.p)){if(atHall(world.p))open('observatory');else go('observatory');return}
 if(key==='KeyI'){open('verse');return}
 if(key==='KeyF'&&world?.near?.tint){open('meet',world.near.id);return}
 if(key==='KeyF'&&world?.near?.id==='forge'){quest.act('forge');return}
 if(key==='KeyF'&&world&&onIsle(world.p)){nearEl.querySelector('button[data-a^="ling-"]')?.click();return}
 if(key==='KeyF'&&world?.near?.region&&world.near.id!=='sword')course(world.near.id)
 else if(key==='KeyF'&&world?.near?.sign)enter(world.near.id)
 else if(key==='KeyF'&&world&&!world.trek.mode&&dist(world.p,origin)<6)go('plaza')
},true)
// Start the leap on contact so the same press can carry into a glide.
const bar=$('#stepbar')
let lift=null,lower=null,swimmer=null
bar.addEventListener('pointerdown',e=>{
 if(e.target.closest('[data-a=swim]')&&world?.submerged&&e.button===0&&swimmer===null){
  swimmer=e.pointerId;bar.setPointerCapture(swimmer);world.swim(true);canvas.focus({preventScroll:true});return
 }
 if(e.target.closest('[data-a=down]')&&(world?.trek.air||world?.submerged)&&e.button===0&&lower===null){
  lower=e.pointerId;bar.setPointerCapture(lower);world.descend(true);canvas.focus({preventScroll:true});return
 }
 const pad=e.target.closest('[data-a=fly]')
 if(!pad||!world||e.button!==0||lift!==null)return
 // The button is regenerated after a pickup. Capture on the persistent bar.
 lift=e.pointerId;bar.setPointerCapture(lift);pad.classList.add('lifting')
 world.fly();world.glide(true);canvas.focus({preventScroll:true})
})
function release(e){
 if(swimmer!==null&&(e.pointerId==null||e.pointerId===swimmer)){
  const id=swimmer;swimmer=null;world?.swim(false)
  if(bar.hasPointerCapture(id))bar.releasePointerCapture(id)
 }
 if(lower!==null&&(e.pointerId==null||e.pointerId===lower)){
  const id=lower;lower=null;world?.descend(false)
  if(bar.hasPointerCapture(id))bar.releasePointerCapture(id)
 }
 if(lift===null||e.pointerId!=null&&e.pointerId!==lift)return
 const id=lift
 lift=null;world?.glide(false)
 if(bar.hasPointerCapture(id))bar.releasePointerCapture(id)
 bar.querySelector('.lifting')?.classList.remove('lifting')
}
for(const k of ['pointerup','pointercancel','lostpointercapture'])bar.addEventListener(k,release)
bar.addEventListener('click',e=>{if(e.detail>0&&e.target.closest('[data-a=fly]'))e.stopPropagation()})
const stick=$('#stick')
let point=null
function onStick(e){
 if(point!==e.pointerId)return
 let r=stick.getBoundingClientRect()
 const x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2,d=Math.max(1,Math.hypot(x,y)),v=clamp((d/r.width-.07)/.36),radius=.292*r.width
 stick.classList.toggle('sprint',v>.96)
 stick.firstElementChild.style.transform=`translate(${x/d*v*radius}px,${y/d*v*radius}px)`
 world?.joy(v*x/d,-v*y/d)
}
stick.onpointerdown=e=>{if(point!==null)return;stick.setPointerCapture(e.pointerId);point=e.pointerId;onStick(e)}
stick.onpointermove=onStick
stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{
 if(point===null||point!==e.pointerId)return
 point=null;stick.classList.remove('sprint');world?.joy(0,0);stick.firstElementChild.style.transform=''
}
function clearPads(){
 release({})
 if(point===null)return
 const id=point
 stick.onpointerup({pointerId:id})
 if(stick.hasPointerCapture(id))stick.releasePointerCapture(id)
}
window.addEventListener('blur',clearPads)
window.addEventListener('resize',fit)
window.addEventListener('storage',e=>{
 if((e.key===null||e.key===player.key)&&book.checkOtherTab()&&notified!==conflictMessage){
  notified=conflictMessage;toast(conflictMessage,6200)
 }
})
window.addEventListener('pagehide',()=>{world?.save();save()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearPads();world?.stop();save()}lastFrame=0})
function loop(ts){
 requestAnimationFrame(loop)
 if(document.hidden)return
 let dt=lastFrame?clamp((ts-lastFrame)*.001,0,.12):.016
 if(mode!=='title'&&mode!=='studio')s.time+=lastFrame?clamp((ts-lastFrame)*.001,0,1):0
 sentinel.step(lastFrame&&!document.hidden?Math.max(0,(ts-lastFrame)*.001):0)
 lastFrame=ts
 if(mode==='title'&&!modal)runFx(ts*.001)
 if(mode==='studio')tickIdle?.(dt)
 if(mode==='world'&&(!modal||modal==='audience'||modal==='ling')&&!sentinel.lost){if(!separateMaps.includes(idle))world?.draw(dt);tickIdle?.(dt)}
 sentinel.after()
 display.refresh()
 const trek=world?.trek
 sound.adapt({mode,idle,modal,night:s.night,fallen:sentinel.fallen,lost:sentinel.lost,altar:sentinel.view().altar,
  flight:trek?.air,ride:trek?.mode,submerged:world?.submerged,court:world?.p&&atCourt(world.p)},dt)
}
if(qa||invitation())title.hidden=false
else beginIntro('intro')
fit();requestAnimationFrame(loop)
load.then(()=>{
 showTitle();today(s)
 if(invitation()&&mode==='title'&&!modal)open('party')
 const preheat=()=>{if(mode==='title'&&!world&&!bad&&!document.hidden&&!modal){build();world?.draw(0)}}
 setTimeout(()=>window.requestIdleCallback?requestIdleCallback(preheat,{timeout:1900}):preheat(),1250)
}).catch(e=>{console.error(e);$('#start').textContent='画卷载入失败，请刷新'})
if(location.hash==='#qa')window.lens={get score(){return sound.status()},s,book,player,party,quest,get siege(){return sentinel.status()},get mode(){return mode},get idle(){return idle},get modal(){return modal},get world(){return world},get course(){return tickIdle?.status?.()},open,back,enter,exit,go,mastery:()=>mastery(s),start,save,rest,resume}

