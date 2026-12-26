import {octants,minerals,quarters} from './compass.js'
import {region,bay} from './regions.js'
import {dial,bud} from './sundial.js'
import {arts,chapters,courseProgress,records,revealHint,signsRevealed} from './curriculum-rules.js'
import {shores as regions} from './regions.js'
import {school,sites,field,lookup,islands,pigment,poems,paths,dateKey,random,terrain,floor,clamp,dist} from './atlas.js'
import {dye,report,mastery,available,today,titles,degrees,rewards} from './memory.js'
import {starCount,starKey,visions} from './asterisms.js'
import {letters} from './letters.js'
import {btn,icon,round,esc} from './mark.js'
const detail=(n)=>n?Math.floor(n/10000)+' 年 '+Math.floor(n%10000/100)+' 月 '+(n%100)+' 日':''
const meter=(val)=>`<i class="inkline"><b style="width:${Math.round(val*100)}%"></b></i>`
const pages=[['chart','舆图'],['learn','六艺谱'],['notes','游记'],['prefs','设置']]
export function paper(key,content,title='',opts='',canReturn=false){
 let header=pages.some(p=>p[0]===key)?pages.map(([k,s])=>btn(k,s,'',key===k?'on':'')).join(''):`<h2>${title}</h2>`
 if(canReturn)header+=btn('hop/gate','返航<span>书院</span>','home','returnGate','返航书院，回到山门')
 return `<div class="sheet-in ${opts||key}" role="dialog" aria-modal="true" aria-label="${title||pages.find(a=>a[0]===key)?.[1]}"><header>${header}${round('back','close','合上')}</header><div class="sheet-scroll">${content}</div></div>`
}
const guo=['先问一步之后，对方还能走哪。','找一句喜欢的旋律，把末尾换成自己的回答。','看一眼风旗，试着预判下一次移动。','比较两个弯道，哪个能让塔多打一次。','给另一条笔路留出空间。','绕到塔的背后，哪座塔藏住了它的邻居。']
export function creative(s,id,flat=false){
 const entry=s.modes[id]||{}
 const works=id==='music'?entry.saved:id==='shu'?entry.works:null
 const wave=entry.topWave||0
 const stage=entry.game
 if(works?.length){
  let small=works.length+(id==='music'?' 首乐曲':' 幅墨迹')
  if(id==='shu'&&!flat){
   const action=works.some(w=>w?.flying)?(works.length>1?'换':'收'):'放'
   small=works.length+'幅 · '+action+'纸鸢'
  }
  return {small,full:'最近收藏《'+esc(works[0].name||'无题')+'》'}
 }
 if(id==='ward'&&(stage||wave))return {small:wave?'最多守过 '+wave+' 潮':'保留了阵图',full:stage?'上次在'+['松风渡','枫桥关','星沉浦'][stage.map]+' · 第 '+Math.max(1,stage.wave+(stage.phase==='ready'?1:0))+' 潮':'回阵地试试新摆法。'}
 if(id==='archery'&&entry.selected!==undefined)return {small:entry.selected<24?'上次第 '+(entry.selected+1)+' 关':entry.selected===24?'今日风阵':'试弓中',full:'看风旗，微调下次的落点。'}
 if(id==='tower'&&s.air?.count)return {small:'已飞 '+s.air.count+' 趟',full:'回到鲸背，换一条路飞。'}
 const boards=id==='li'?Object.values(entry.pine?.slots||{}).filter(slot=>slot?.moves?.length).length:0
 const n=boards+Object.keys(entry.drafts||{}).filter(k=>k!=='today'||entry.day===dateKey()%4999999+1).length
 if(n)return {small:n+' 局未完',full:'随时可以接着上次的思路继续。'}
 return null
}
const mapX=x=>(x+141)/282*100
const mapY=z=>(z+182)/302*100
// The school is set out as an enlarged inset, with fine leaders to the actual
// shores. Do not distort the location of the live player in the open ocean.
const placements={tower:[50,26],dye:[18,43],tree:[15,77],show:[52,93],rest:[85,76],
 ling:[20,91],west:[11,58],north:[34,25],star:[73,23],east:[89,59],forge:[71,89],horse:[86,39],sword:[14,28],ski:[51,11],south:[35,92],bay:[29,11]}
for(const q of octants)placements[q.id]=[50+155*Math.sin(q.angle)/7.1,mapY(0)-155*Math.cos(q.angle)/7.42]
const pinPoint=a=>placements[a.id]||[mapX(a.x),mapY(a.z)]
const point=([x,y])=>`left:${x}%;top:${y}%`
const seaGate={...bay,sign:'龙',name:'龙宫',color:'#83f1ee',info:'鲸落湾底，游过月门就是龙宫。三只宝匣分别藏在珊瑚庭、东廊与正殿。'}
const colorOf=(a,shown)=>shown?minerals[a.element||quarters[a.id]]||a.color:a.color
const isMajor=a=>a?.gua&&!a.aux
const chartImgs=[]
function drawMap(shown,count){
 const c=document.createElement('canvas');c.width=710;c.height=742
 const g=c.getContext('2d'),r=random(2245)
 const bg=g.createRadialGradient(358,352,45,358,352,517)
 bg.addColorStop(0,'#196070');bg.addColorStop(1,'#091f35')
 g.fillStyle=bg;g.fillRect(0,0,710,742)
 g.save();g.scale(710/282,742/302);g.translate(141,182)
 const f=region('forge'),horse=region('horse')
 for(let z=-182;z<120;z+=.67)for(let x=-141;x<141;x+=.67){
  const h=terrain(x,z)
  if(h< -4&&r()<.984)continue
  g.fillStyle=h< -4?'#275971':h<-2?'#1c6673':h<0?'#56ac9c':h<1?'#e5c388':h<5?'#6ba789':h<10?'#548770':h<13?'#9ba675':h<20?'#d4bf8e':h<32?'#75a5b0':'#c8e4e2'
  if(h>0&&Math.hypot(x-f.x,z-f.z)<27)g.fillStyle=h<9?'#a7674e':h<15?'#dc8053':'#fad488'
  if(h>0&&Math.hypot(x-horse.x,z-horse.z)<35)g.fillStyle=h<3?'#e9b373':h<5?'#9d5b3f':'#bb8051'
  g.globalAlpha=.79+.2*r();g.fillRect(x,z,.82,.82)
 }
 g.globalAlpha=1;g.strokeStyle='#fee1a5b3';g.lineWidth=.62;g.beginPath()
 for(let {a,b} of paths){g.moveTo(a.x,a.z);g.lineTo(b.x,b.z)}
 g.stroke()
 g.strokeStyle='#fde4aa41';g.lineWidth=.24;g.beginPath()
 for(let i=20;i<205;i+=20){g.moveTo(i,0);g.arc(0,0,i,0,Math.PI*2)}
 for(let i=-160;i<=160;i+=20){g.moveTo(i,-182);g.lineTo(i,120);g.moveTo(-141,i);g.lineTo(141,i)}
 g.stroke();g.restore()
 g.save();g.translate(355,7.42*mapY(0))
 if(shown){
 for(const radius of [159,164]){
  g.beginPath();g.arc(0,0,radius,0,2*Math.PI);g.strokeStyle='#ffe2a27a';g.lineWidth=2;g.stroke()
 }
 g.beginPath()
 for(const a of octants)g.lineTo(Math.sin(a.angle)*155,-Math.cos(a.angle)*155)
 g.closePath();g.fillStyle='#0e2f3ee3';g.fill();g.strokeStyle='#f6dba2';g.lineWidth=3;g.stroke()
 for(const a of octants){
  g.save();g.rotate(a.angle);g.beginPath();g.moveTo(0,-86);g.lineTo(0,-154);g.strokeStyle=minerals[a.element];g.lineWidth=3;g.stroke();g.restore()
 }
 dial(g,0,0,99)
 }else bud(g,0,0,85,count)
 g.restore()
 g.fillStyle='#f9e5b6';g.textAlign='center';g.font='600 24px serif';g.fillText('北',58,58)
 g.beginPath();g.moveTo(58,67);g.lineTo(46,120);g.lineTo(58,109);g.lineTo(70,120);g.closePath();g.fill()
 g.font='bold 26px "Songti SC",serif';g.fillText('鲸 海',611,61);g.fillText('舆 图',611,96)
 g.strokeStyle='#f4cd857a';g.lineWidth=2;g.strokeRect(557,28,106,85)
 return c
}
export function chart(host,s,p,id,flat=false){
 const d=today(s),shown=signsRevealed(s),count=courseProgress(s).cleared
 const openSites=sites.filter(a=>!flat||a.id!=='tower'),visible=openSites.concat(islands,flat?[]:[...regions,seaGate])
 const q=visible.find(a=>a.id===id)
 const at=visible.find(a=>dist(a,p)<(a.r||5)+1.35)
 const pins=visible.map(a=>{
  const mark=shown&&a.gua?'<span>'+a.gua+'</span>'+a.sign:a.sign||'◇'
  return btn('pin/'+a.id,mark,'','islePin'+(a.id===id?' on':'')+(a.tint?' shore':'')+(shown&&a.gua?' dialPin':''),(shown&&a.gua?a.gua+a.sign+'　':'')+a.name,`style="${point(pinPoint(a))};--sign:${colorOf(a,shown)}"`)
 }).join('')
 const list=openSites.map(a=>{
  const extra=creative(s,a.id,flat)
  const sub=shown&&a.gua?a.dir+' · '+a.polarity+a.element:a.action
  const label=shown&&a.gua?a.gua+a.sign:a.sign
  return btn('direct/'+a.id,`<b style="--sign:${colorOf(a,shown)}" class="${shown&&a.gua?'twoChars':''}">${label}</b><span>${a.name}<small>${sub}${d.arts.includes(a.id)?d.done[a.id]?' · 成':' · 荐':s.found['garden/'+a.id]?' ✓':''}</small>${extra?'<em>'+extra.small+'</em>':''}</span>`+icon('arrow'),'','islandEntry'+(q?.id===a.id?' on':''),a.name+' · '+a.action)
 }).join('')
 const direction=!shown?(q?.dir||''):q?.gua?`${q.dir} · ${q.polarity}${q.element} · ${q.aux?'辅卦':'主卦'}`:q&&quarters[q.id]?quarters[q.id]+' · 距太极台 '+Math.round(Math.hypot(q.x,q.z))+' m':''
 const actions=q===seaGate?btn('seek/bay','潜入鲸落湾','wave')+btn('palace','入龙宫','spark','solid'):q?
 (flat?(q.sign?'':btn('hop/'+q.id,'访岛','sail')):btn('walk/'+q.id,q.region?'飞往':'循路','compass')+btn('hop/'+q.id,'直达','wing'))+
 (q.sign?btn(q.route||'direct/'+q.id,q.region||q.gua?q.action:'进入','play',isMajor(q)?'pearl':'solid'):s.found[q.id]?btn('meet/'+q.id,'读信','book','solid'):'')+
 (isMajor(q)?btn('chapters/'+q.id,'十关 · '+courseProgress(s,q.id).cleared+'/10','book','solid'):''):''
 const selected=q?`<div class="chartFocus"><div class="chartPlace">${btn('pinCenter','重选地点','compass','choosePin')}<strong>${shown&&q.gua?q.gua+q.sign+'　':''}${q.name}</strong> <small>${direction}</small></div><p>${q.tint&&!s.found[q.id]?'海上有人在等你。走到岛心，便能收到来信。':q.info}</p><div class="dock">${actions}</div></div>`:
 !shown?`<div class="chartFocus"><strong>${icon('compass')} 沧澜书院　·　${at?'此刻在'+at.name:'点印记前往'}</strong><p>${revealHint(s)}</p></div>`:
 `<div class="chartFocus"><strong>${icon('compass')} 八方书院　·　${at?'此刻在'+at.name:'点印记前往'}</strong><p>乾礼、震射、坎数为阳。坤乐、巽御、离书为阴。东北艮主节，正西兑主和。${flat?'':'点图心俯瞰太极台。'}</p></div>`
 host.innerHTML=paper('chart',`${flat?'<p class="flatNote">平面游览　选地名进入六艺，点菱形访岛读信。三维漫游与御风行需要 WebGL 2。</p>':''}<div class="navigation"><div><div class="seaChart"><canvas width="710" height="742"></canvas>${pins}${flat?'':btn('meridian','','','mapCenter',shown?'俯瞰太极台':'俯瞰照花台')}<i class="${at?'atPin':''}" style="${point(at?pinPoint(at):[mapX(p.x),mapY(p.z)])}"></i></div>${selected}</div><div class="listings">${btn('learn','六艺十关 · '+courseProgress(s).cleared+'/60','book','islandEntry courseMenu')}${btn('roam','行游 · 玩法直达','wing','islandEntry')}${flat?'':btn('forest/tree','巨木之森','sprout','islandEntry')+btn('forest/mushroom','蘑菇世界','bloom','islandEntry')}${btn('verse','小学诗词 · 吟风台','book','islandEntry')}${flat?'':btn('walk/cloud','云上宫阙 · 观星阁','wing','islandEntry')}${list}${btn('academy','唐宋游学','book','islandEntry')}</div></div>`,'','',!flat)
 const nav=host.querySelector('.navigation')
 nav.prepend(host.querySelector('.listings'))
 const ctx=host.querySelector('canvas').getContext('2d')
 const index=Number(shown)
 if(!chartImgs[index])chartImgs[index]=drawMap(shown,0)
 ctx.drawImage(chartImgs[index],0,0)
 if(!shown)bud(ctx,355,7.42*mapY(0),85,count)
 for(const a of visible){
  if(a.gua)continue
  const [x,y]=pinPoint(a)
  ctx.beginPath();ctx.moveTo(7.1*x,7.42*y);ctx.lineTo(7.1*mapX(a.x),7.42*mapY(a.z))
  ctx.strokeStyle='#f7dea5bd';ctx.lineWidth=2.4;ctx.stroke()
 }
 for(const a of [...pigment,...poems]){
  if(!s.found[a.id]&&dist(a,p)>27)continue
  if(Math.hypot(a.x,a.z)<40)continue
  ctx.beginPath();ctx.arc(7.1*mapX(a.x),7.42*mapY(a.z),6,0,Math.PI*2)
  ctx.fillStyle=a.color||'#ffecb7';ctx.fill()
 }
}
function volumes(s){
 const t=courseProgress(s),shown=signsRevealed(s)
 return `<div class="volumeHeading"><h3>六艺六十关　<small>已过 ${t.cleared} / 60</small></h3><small>✦　${t.stars} / 180</small></div>
 <div class="studyVolumes">${school.map(a=>{
  const p=courseProgress(s,a.id),n=p.next
  return btn('chapters/'+a.id,`<div><b>${shown?a.gua:''}${a.sign}</b><span>${arts[a.id][2]}</span><em>${p.cleared}/10</em></div><small>${p.cleared===10?'重游':'第'+n+'关'} · ${chapters[a.id][n-1]}　›</small><div class="tenSteps">${records(s.modes[a.id]).map(v=>'<i class="'+(v.stars?'won':v.step?'underway':'')+'"></i>').join('')}</div>`,'','volume','打开'+a.sign+'艺十关','style="--ore:'+colorOf(a,shown)+'"')
 }).join('')}</div>`
}
export function learn(s){
 const m=mastery(s),d=today(s)
 return paper('learn',`<div class="honor"><h3>${titles[m.rank-1]} <small>· 第 ${m.rank} 阶</small></h3>
 <span>${m.next?'再获 '+(m.next-m.merit)+' 点见闻，解锁「'+rewards[m.rank][1]+'」':'星海已明'}</span>${meter(m.ratio)}
 <p>首次过关各艺加 1 点，每次升境加 3 点。前 21 项新发现各加 1 点。</p></div>
 ${volumes(s)}<p class="volumeNote">${signsRevealed(s)?'每过一关，太极台上便亮一盏灯。点舆图中央，再点「听八方」，听听新添的声部。':revealHint(s)}</p>
 <div class="dock newStudy">${btn('academy','唐宋游学 · 十二课','book','solid')}${btn('roam','骑乘与试剑','blade')}</div>
 <h3>自在研习</h3><div class="studylist">${school.map(a=>{
 const b=report(s,a.id),craft=creative(s,a.id)
 return btn('direct/'+a.id,`<b style="color:${a.color}">${a.sign}</b><div><h4>${a.name} · ${degrees[b.l-1]} ${d.arts.includes(a.id)?'<em>'+(d.done[a.id]?'今日已成':'今日荐')+'</em>':''}</h4><small>${b.medals?b.medals+' 项已破　':''}${craft?craft.small+'　':''}阅历 ${b.xp} ${b.next?'/ '+b.next:''}</small>${meter(b.ratio)}<p>${craft?.full||guo[a.i]}</p></div>`+icon('arrow'),'','studyrow')
 }).join('')}</div>
 ${s.air?.count?'<h3>乘鲸行记 · '+s.air.count+' 趟</h3><div class="ribbons">'+Object.values(s.air.bests).slice(-6).map(x=>'<span class="lit"><b>'+esc(x.title)+'</b>正中 '+x.perfect+' 道 · '+x.points+' 分</span>').join('')+'</div>':''}
 <h3>沿途所得</h3>
 <div class="ribbons">${rewards.map(([i,t,v])=>`<span class="${i<=m.rank?'lit':''}"><b>${i}　${t}</b>${v}</span>`).join('')}</div>
 <p>每天有三门推荐，首次取胜各多得 18 阅历。错过也不会退步。</p>`)
}
function starPortal(s,flat){
 const lit=starCount(s)
 const ready=visions.filter((v,j)=>s.found[v.poem.id]&&!s.found[starKey(j)]).length
 if(!lit&&!ready)return ''
 const hint=ready?ready+' 幅可转':lit===visions.length?'星图已集齐':'再拾诗笺，可转新图'
 const launch=btn('stars/first','诗中星图 · 已点亮 '+lit+' / '+visions.length,'spark','solid')
 const first='<div class="dock starPortal">'+launch+'<small>'+hint+'</small></div>'
 if(!lit)return first
 const options=visions.map((v,j)=>{
  if(!s.found[starKey(j)])return ''
  const active=s.constellation===j
  return btn('overhead/'+j,v.name,active?'check':'spark',active?'solid':'pearl',(flat?'选作星图':'挂上夜空')+' · '+v.name,'aria-pressed="'+active+'"')
 }).join('')
 return first+'<div class="dock starList"><small>'+(lit>1?'换星图':flat?'选作星图':'挂上夜空')+'</small>'+options+'</div>'
}
export function notes(s,flat=false){
 let inks=poems.filter(a=>s.found[a.id]),colors=available(s),moored=islands.filter(a=>s.found[a.id])
 const row=a=>`<div class="memoryEntry"><small>${esc(detail(a.day))}　${esc(lookup[a.id]?.name||'远游')}　${esc(a.flag)}</small><h4>${esc(a.title)}</h4><p>${esc(a.desc)}</p></div>`
 return paper('notes',`<div class="shelf"><div>${starPortal(s,flat)}${letters(s)}<h3>离岛 · ${moored.length} / 5</h3><p>走向海面时，书院会借你一条船。</p>
 <div class="dock">${islands.map((a,i)=>btn('walk/'+a.id,s.found[a.id]?a.name:['东海','南渡','西岭','北岫','星滩'][i],s.found[a.id]?'check':'sail')).join('')}</div>
 <h3>山海之色 · ${colors.length-3} / 15</h3><div class="dock">${colors.map(a=>`<i class="tone" style="background:${a.color}" title="${a.name}"></i>`).join('')}${btn('direct/dye','调色','bloom')}</div>
 ${flat?'<h3>平面采风</h3><div class="dock">'+[...pigment,...poems].map(a=>btn('hop/'+a.id,a.name,s.found[a.id]?'check':'leaf')).join('')+'</div>':''}
 <div class="dock">${btn('verse','小学诗词 · 吟风台','book','solid')}</div><h3>散佚诗笺 · ${inks.length} / 7</h3>
 <p>转动诗里的星星，找出藏在深处的图案。已点亮 ${starCount(s)} / 7 幅。</p>
 <div class="dock starList">${visions.map((v,j)=>s.found[v.poem.id]?btn('stars/'+j,s.found[starKey(j)]?v.name:v.poem.name+' · 星图',s.found[starKey(j)]?'check':'spark',s.constellation===j?'solid':'pearl'):'').join('')}</div>
 ${poems.map((a,i)=>s.found[a.id]?`<p><b>${a.name}</b>　${a.info}</p>`:`<p class="pending">◇　${['过桥时，往右手边看。','棋台下的松枝曾沾雨。','听雨石旁，风还穿过树叶。','星垣东南，屋檐上挂着月。','逐风台南有一条鹿径。','上阁前，记得抬头。','听潮阁向灯会去的路上。'][i]}</p>`).join('')}</div>
 <div><h3>行记 <small>${Math.floor(s.time/60)} 分钟 · ${Object.keys(s.found).length} 次发现</small></h3>
 ${s.journal.length?s.journal.slice(0,60).map(row).join(''):'<p>当你找到第一张诗笺，或走进第一处院落，足迹就会留在这里。</p>'}</div></div>`)
}
export function prefs(s,allowed,flat=false,conflict=false,unreadable=false){
 const backup=`<h3>这一趟的脚印</h3>
 ${allowed?'':'<p role="alert"><b>'+(unreadable?'无法读取现有存档，原记录已保留。可载入备份，确认替换前会在本机另存原记录。':conflict?'另一页已更新存档。本页没有覆盖它，请先导出本页行囊，再刷新。':'本页尚未保存。请先导出行囊，再腾出空间重试，或换浏览器载入。')+'</b></p>'}
 <p>${allowed?'自动保存在这个浏览器。换浏览器或移动单文件前，可以导出行囊，保留进度、墨册与乐曲。':''}树洞留言不会写进导出的文件。</p>
 <div class="dock">${btn('export','导出行囊','save')}${conflict?'':btn('import','载入行囊','bag')}${allowed||conflict||unreadable?'':btn('retrySave','重试保存','reset')}<input id="upload" type="file" accept=".json" hidden></div>`
 return paper('prefs',`<div class="settinglist">${allowed?'':backup}<h3>游山</h3><p>${signsRevealed(s)?'舆图中心通往太极台。俯瞰时点卦纹就能循路，点阴阳鱼可以听曲。':revealHint(s)}六艺谱收录六十关，原来的对弈、合奏、守塔等在「自在研习」。</p>
 <p>行游里可召来神兽。骑乘时点技能名或按 R。去奇遇追踪宝匣，得宝后点藏品赏玩、重看箱内。</p><p>点击地面前往，拖拽看四周，滚轮或双指缩放。手机左侧摇杆行走。靠近发光的色石、诗笺和离岛就能收集。海图随时可去想去的地方。</p>
 <p>WASD 行走，方向键转向、抬头或低头，按住 Shift 奔跑。空格起跳，双按持续飞行，长按上升，X 下降，B 落鲸背。V 打开行游，可战巨魔、斗机偶、试飞翼具，也可游学、交易或约好友同游。Z 第一人称取景，P 拍照，F 对准线索。Q / E 转向，R 回正或发动神兽技能，C 同行换装，G 使用随身道具，F 进入，M 舆图，J 六艺谱，H 隐藏界面，Esc 返回。</p>
 <div class="prefLine"><b>声音</b><div class="dock">${btn('sound',s.muted?'静音':'已开',s.muted?'mute':'sound')}<input aria-label="音量" id="volume" type="range" min="0" max="100" value="${s.volume*100}"></div></div>
 ${[['music','音乐'],['effects','动作音效'],['ambience','环境声']].map(([id,label])=>'<div class="prefLine"><b>'+label+'</b><input type="range" aria-label="'+label+'" data-mix="'+id+'" value="'+((s.mix?.[id]??1)*100)+'" min="0" max="100"></div>').join('')}
 <div class="prefLine displayPrefs"><b>画面</b><div class="dock">
 <button type="button" class="pearl" data-screen-option="full"><span>全屏</span><kbd>Alt ↵</kbd></button>
 <button type="button" class="pearl" data-screen-option="clean"><span>净屏</span><kbd>H</kbd></button></div></div>
 <div class="prefLine"><b>天候</b><div class="dock">${btn('rain',s.rain?'微雨 · 切回晴天':'晴朗 · 下场雨','dew')}</div></div>
 <div class="prefLine"><b>画质</b><div class="dock">${['lite','auto','high'].map((v,i)=>btn('quality/'+v,['轻盈','均衡','高清'][i],'',v===s.quality?'solid':'pearl')).join('')}</div></div>
 <div class="prefLine"><b>游览</b><div class="dock">${flat?'':btn('guide',s.guide?'路标开':'路标关','flag')}${btn('home','回封面','home')}</div></div>
 ${allowed?backup:''}
 </div>`)
}

