import {makeWorld} from './ward-world.js'
import {reviewHTML} from './ward-review.js'
import {STEP,boards,towers,enemies,marks,blessings,available,modes,priorities,sky,profile,start,
 snapshot,build,sell,refund,upgrade,price,tick,storm,sendWave,choose,wavePlan,result,radius,
 challenges,challengeWon,canShift,shift,twinWave,nextWeather,clearedWaves,keepBestWave} from './ward-model.js'

const seal={
 bow:'M3 17q2-13 15-15l-2 4q-8 1-10 9zm2-2 13 4-2-13M9 7l10 12m0-6v6h-6',
 frost:'M4 16h16l-2-4V9a6 6 0 0 0-12 0v3zM9 16a3 3 0 0 0 6 0M12 3V1m-4 9h8m-4-3v6M2 11Q1 6 4 3m18 8q1-5-2-8',
 fire:'M8 20c-8-6-1-10-1-14 2 1 2 3 2 3 2-1 4-5 4-8 8 7 10 16 3 19-1-4 0-4-4-8-1 5-4 4-4 8Zm-5 2h18',
 coin:'M12 2 3 11l9 11 9-11zM12 2l-4 9 4 11 4-11zM3 11h18',
 gate:'M2 6q10 3 20 0M1 3q11 3 22 0M6 4v16M18 4v16M5 11h14M3 21h5m8 0h5M12 1v3M9 9v5h6V9',
 shift:'M2 7h18l-5-5m7 15H4l5 5',
 storm:'M13 2 4 14h7l-1 8 10-13h-7z',
 down:'M5 9l7 7 7-7',
 sky:'M1 4q7 7 11-1 5 8 11 1M3 13q6 6 9 0 5 6 9 0M5 9v11h14V9M11 14v6m2-6v6',
 route:'M3 19 9 4l4 8 2-3 6 10ZM12 3h8m-3-2v5'
}
function towerArt(kind){
 const gold='#e9c477',pale='#fff1ba',brown='#915336',ink='#273c43'
 const base='<path d="m4 40 12-4h17l12 4v5L25 49 4 45Z" fill="#627676"/><path d="m4 40 20 4 21-4-14-3H16Z" fill="'+pale+'"/><path d="M11 40V24h27v16l-13 3Z" fill="'+brown+'"/><path d="M12 39V23l13 3v16Z" fill="#b95c39"/><path d="M26 42V26l11-2v15Z" fill="#734231"/><path d="m12 27 13 3 12-3m-24 9 12 3 12-3M17 29v8m16-9v9" stroke="'+gold+'" fill="none"/>'
 const arch='<path d="M5 23q11 4 20-9 8 13 19 9l-5 5-14 3-15-3Z" fill="#187276"/><path d="M7 25q16 5 35 0" stroke="'+gold+'" fill="none"/>'
 const body={
  bow:arch+'<path d="M5 12q20-15 39 0l-19 8ZM25 21V2m-4 5 4-6 4 6" fill="none" stroke="'+gold+'" stroke-width="2"/><path d="M6 11q18-8 37 0" fill="none" stroke="'+brown+'" stroke-width="3"/>',
  frost:'<path d="M9 26V11h30v15l-14 4Z" fill="#205e73"/><path d="M13 24v-9q10-12 19 0v9Z" fill="#71e3e9"/><path d="M13 24h20m-17-4h15" stroke="'+pale+'"/><path d="M24 3l-4 5h9Z" fill="'+gold+'"/><path d="M4 9q10 4 21-4 7 7 19 4l-6 6-14 2-15-2Z" fill="#327d9f"/>',
  fire:'<path d="M5 17q6 6 39 0l-7 12-12 2-14-2Z" fill="#b84c32"/><path d="M4 18q21 7 41 0" fill="none" stroke="'+gold+'" stroke-width="3"/><path d="M13 19Q9 11 18 6c-1 4 1 4 2 5Q24 8 24 0q7 6 9 10l3-4q5 10-2 14Z" fill="#ff813f"/><path d="M18 20q5-3 7-11 8 7 5 11Z" fill="#fff5b8"/>'
 }[kind]
 return `<svg viewBox="0 0 50 51" width="48" height="48" aria-hidden="true" stroke="${ink}" stroke-width=".86" stroke-linejoin="round">${base+body}</svg>`
}
function mapArt(board){
 const t=board.terrain
 const route=board.routes.map(r=>r.nodes.filter((p,i)=>i%5===0).map((p,i)=>(i?'L':'M')+p.x.toFixed(2)+' '+p.z.toFixed(2)).join('')).join('')
 return `<svg viewBox="-10 -5.4 20 10.8" aria-hidden="true"><rect x="-10" y="-5.4" rx="1.4" width="20" height="10.8" fill="${['#567f64','#875e44','#36596a'][t]}"/><path d="${route}" stroke="#ffe1a2" opacity=".86" stroke-width=".62" fill="none"/>${board.sites.map(p=>`<circle cx="${p.x}" cy="${p.z}" r=".46" fill="#123a42" stroke="#eee5ca" stroke-width=".09"/>`).join('')}<circle cx="${board.end.x}" cy="${board.end.z}" r=".84" stroke="#ffd782" fill="#ca5737" stroke-width=".26"/></svg>`
}
const starLine=n=>'<span role="img" aria-label="'+n+' 星，满星 3 星">'+[1,2,3].map(i=>`<span aria-hidden="true" class="${i<=n?'wd-lit':''}">${i<=n?'✦':'✧'}</span>`).join('')+'</span>'
const recordKey=(map,mode)=>map+'_'+mode

export function mount(host,ctx){
 let session=ctx.progress
 session.records??={};session.currents??={};session.unlocked??=[];session.totalClears??=0;session.challenges??={}
 let s=session.game?.version===1?session.game:start({seed:ctx.seed||369})
 s.events=[]
 let running=true,paused=s.phase==='run',modal='',speed=session.speed||1
 let i=-1,cast=false,miss=false,moving=false,confirmSale=false,raf=0,frameAt=0,acc=0,anim=0,saveAt=0
 let world=null,menuMap=s.map,menuMode=s.mode,menuBless=s.blessing,menuSeed=s.seed
 let tipID=0,runeTimer=0,focusBack=null
 const ctrl=new AbortController()
 const on=(el,type,handle,options={})=>el.addEventListener(type,handle,{...options,signal:ctrl.signal})
 const icon=name=>seal[name]?`<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.72" viewBox="0 0 24 24" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${seal[name]}"/></svg>`:ctx.icon(name)
 const btn=(a,t,cla='',label='',attr='')=>`<button type="button" data-wd="${a}" class="${cla}"${label?' title="'+label+'" aria-label="'+label+'"':''} ${attr}>${t}</button>`
 const circ=(a,k,t,cl='')=>btn(a,icon(k),'wd-round '+cl,t)
 const cost=n=>`<span class="wd-price ${s.gold<n?'wd-costly':''}">${icon('coin')}${n}</span>`
 const sound=(k,n=0)=>{if(!ctx.muted)ctx.sfx(k,n)}
 const root=document.createElement('section')
 root.className='wd-root'
 root.classList.toggle('wd-numbered',!!session.numbers)
 root.innerHTML=`<div class="wd-stage"></div><div class="wd-shade"></div>
 <header class="wd-top"><div class="wd-start">${circ('back','back','离开阵地并保存')}<div data-name="route"></div></div>
 <div class="wd-status" aria-label="战况"></div><div class="wd-end"></div></header>
 <div class="wd-toast" role="status" hidden></div>
 <div class="wd-bottom"></div><div class="wd-cover" hidden></div>`
 host.append(root)
 const q=x=>root.querySelector(x),all=x=>Array.from(root.querySelectorAll(x))
 const stage=q('.wd-stage'),bottom=q('.wd-bottom'),cover=q('.wd-cover'),toast=q('.wd-toast')
 function save(){
  keepBestWave(session,s)
  session.game=snapshot(s);session.speed=speed
  ctx.save()
 }
 function say(text,time=2100){
  clearTimeout(tipID)
  toast.textContent=text;toast.hidden=false
  tipID=setTimeout(()=>{toast.hidden=true},time)
 }
 function unlocked(k){
  if(!available(session,k))session.unlocked.push(k)
 }
 function discover(key,name,text){ctx.discover('ward-'+key,name,text)}
 function calm(){return paused||!!modal||i>=0}
 function close(){
  clearTimeout(runeTimer)
  modal='';cover.hidden=true;cover.innerHTML=''
  root.classList.remove('wd-covered')
  for(let item of [stage,bottom,q('.wd-top')])item.inert=false
  if(focusBack?.isConnected)focusBack.focus({preventScroll:true})
  focusBack=null
  world?.freeze(calm())
 }
 function dialog(name,title,content,wide=false,canClose=true){
  if(!modal)focusBack=document.activeElement
  modal=name
  root.classList.add('wd-covered');toast.hidden=true
  for(let item of [stage,bottom,q('.wd-top')])item.inert=true
  cover.hidden=false
  cover.innerHTML=`<section tabindex="-1" class="wd-modal ${wide?'wd-wide':''}" role="dialog" aria-label="${title}" aria-modal="true"><header><h2>${title}</h2>${canClose?circ('close','close','收起'):''}</header><div class="wd-body">${content}</div></section>`
  cover.firstChild.focus({preventScroll:true});world.freeze(true)
 }
 function paintHeader(){
  q('[data-name="route"]').innerHTML=btn('maps',`<b>御</b><span>${boards[s.map].name}</span>${icon('down')}`,'wd-route','换地图与难度')
  q('.wd-end').innerHTML=btn('speed',speed+'×','wd-round wd-speed','调整倍速')+circ('help','help','读阵谱')+circ('pause',paused?'play':'pause',paused?'继续守阵':'暂停与设置')
  status(true)
 }
 let oldStatus=''
 function status(force){
  const num=s.phase==='ready'?s.wave+1:s.wave
  const key=[num,s.hp,s.gold,s.phase,s.count,s.slain,s.lost].join('-')
  if(key===oldStatus&&!force)return
  oldStatus=key
  const fill=s.phase==='run'?(s.slain+s.lost)/s.count:0
  q('.wd-status').innerHTML=`<span class="wd-count" title="潮次">${icon('wave')}${num} / ${s.cap||'∞'}<i style="width:${fill*100}%"></i></span><span class="wd-hp ${s.hp<=3?'wd-danger':''}" title="山门耐久">${icon('gate')}${s.hp}</span><span title="灵砂，可建造和升级">${icon('coin')}${s.gold}</span>`
 }
 function sealText(p){
  const d=p.power+' 点'+(p.shots>1?' × '+p.shots:'')
  return `${d}　射程 ${p.r.toFixed(1)}　间隔 ${p.delay.toFixed(2)} 秒${p.haste?' · 共鸣加速':''}`
 }
 function building(){
  const t=s.towers[i]
  let heading='',stats='',choices='',foot=''
  if(!t){
   heading='阵位 '+(i+1)+' · 设置阵眼';stats=s.phase==='run'?'布阵时，潮灵会停下脚步。':'选一座塔，守护前方山门。'
   for(let [k,v] of Object.entries(towers)){
    choices+=btn('build-'+k,`${towerArt(k)}<div><strong>${v.name} ${cost(v.cost)}</strong><small>${v.tip}</small></div>`,'wd-buildcard',v.name+' · 消耗 '+v.cost+' 灵砂')
   }
  }else{
   const d=towers[t.kind],p=profile(s,i)
   heading=`${i+1} · ${d.name} · ${['','一','二','三'][t.tier]}阶 ${t.tier>=2?d.paths[t.branch][0]:''}`
   stats=sealText(p)
   if(t.tier<3){
    for(let j=0;j<2;j++)if(t.tier===1||t.branch===j){
     const v=d.paths[j]
     choices+=btn('raise-'+j,`<div><strong>${t.tier===1?v[0]:'升至三阶'} ${cost(price(t))}</strong><small>${v[t.tier]}</small></div>`,'wd-buildcard wd-branch',v[0]+'升级')
    }
   }else{
    choices=`<div class="wd-complete">${d.paths[t.branch][2]}　已击退 ${t.kills} 只潮灵</div>`
   }
   foot=(t.kind!=='frost'?btn('target',icon('target')+'优先 · '+priorities[t.priority],'wd-plan','切换瞄准优先级'):'')+
    btn('sell',icon('redo')+(confirmSale?'确认回收':'回收')+' +'+refund(s,t),'wd-plan '+(confirmSale?'wd-warn':''),'回收阵塔')+
    (canShift(s)?btn('move',icon('shift')+'移阵','wd-go wd-thin','每潮可移阵一次'):btn('deselect',icon('check')+'完成','wd-go wd-thin'))
  }
  bottom.innerHTML=`<div class="wd-toolbox"><div class="wd-cap"><strong>${heading}</strong><small>${stats}</small>${circ('deselect','close','取消选择')}</div>
   <div class="wd-cards">${choices}</div>${foot?'<div class="wd-foot">'+foot+'</div>':''}</div>`
 }
 function summary(){
  const script=s.phase==='ready'?wavePlan(s):s.script,counts={}
  for(let unit of script)counts[unit.kind]=(counts[unit.kind]||0)+1
  const key=Object.keys(counts).at(-1)
  const first=['dragon','crab','ray','eel','fish'].find(x=>counts[x])||key||'fish'
  return {counts,first}
 }
 function refresh(){
  status(true)
  bottom.classList.toggle('wd-building',i>=0)
  if(moving){
   const name=towers[s.towers[i].kind].name
   bottom.innerHTML=`<div class="wd-arrange"><div class="wd-brief">把${name}移到另一处。选空位，或与现有的塔换位。</div>${btn('deselect',icon('close')+'取消','wd-plan')}</div>`
   return
  }
  if(i>=0){building();return}
  const {first}=summary(),ready=s.phase==='ready'
  const a=s.towers.filter(Boolean)
  let tip=cast?'点阵地上的潮灵群，落雷会震住它们。':paused?'已暂停，继续后恢复':ready&&s.wave===0?'点阵位建塔，守住右侧山门。':ready?enemies[first].tip:'点阵位可暂停布阵'
  if(ready&&s.wave===0&&s.map>0)tip=boards[s.map].story
  if(ready&&s.wave===0&&a.length>=2)tip='守住山门，击退潮灵能获得灵砂。'
  if(!ready&&!s.cast&&!cast&&!paused)tip='点「引雷」再点潮灵，落雷能定住一群。'
  if(ready&&s.wave===0&&innerHeight>innerWidth&&a.length<2)tip='点阵位建塔，守住山门。'
  if(cast&&miss)tip='没打中，雷还在。直接点发光的潮灵重试。'
  if(canShift(s)&&!paused&&!cast)tip='需要支援时，点塔可移阵一次。'
  if(ready&&twinWave(s,s.wave+1))tip='两路各有一条蜃龙，守住交会处，留一次移阵补漏。'
  const intel=btn('intel',icon('book')+`<span>${ready?'将至':'来袭'} · ${enemies[first].name}</span>`,'wd-intel','查看潮灵与阵符')
  const command=paused?btn('pause',icon('play')+'继续','wd-go'):
   ready?btn('launch',icon('flag')+'迎第 '+(s.wave+1)+' 潮','wd-go','迎第 '+(s.wave+1)+' 潮'):
   btn('cast',icon('storm')+'<span>引雷</span>','wd-go wd-spell')
  bottom.innerHTML=`<div class="wd-bar">${intel}<div class="wd-brief">${tip}</div>${command}</div>`
  meter()
 }
 let oldSpell=''
 function meter(){
  const btn=bottom.querySelector('.wd-spell')
  if(!btn)return
  const val=cast?'取消落雷':s.charge>=1?'引雷':'蓄力 '+Math.ceil(s.charge*100)+'%'
  if(val!==oldSpell||btn.textContent!==val){
   btn.querySelector('span').textContent=val;oldSpell=val
   btn.classList.toggle('wd-charging',s.charge<1)
   btn.classList.toggle('wd-litspell',cast)
  }
 }
 function select(n){
  if(modal)return
  if(moving){
   moving=false
   root.classList.remove('wd-moving')
   if(n>=0&&shift(s,i,n)){
    world.sync();sound('wind')
    say('移阵完成，下潮可再调整。',1550)
    save()
   }
   n=-1
  }
  if(n>=0)toast.hidden=true
  i=n;cast=false;miss=false;confirmSale=false
  world.mark(i,false)
  world.freeze(calm());refresh()
 }
 function labels(){
  return btn('numbers',session.numbers?'隐藏阵位号':'显示阵位号','wd-plan')
 }
 function review(){
  dialog('analysis','潮痕复盘',reviewHTML(s,world.projection())+'<div class="wd-row">'+labels()+btn('close',icon('back')+'返回','wd-go')+'</div>',true)
 }
 function goal(j){
  return '<div class="wd-target"><b>'+(session.challenges[j]?'已达成':'自选')+' · '+challenges[j].name+'</b>　'+challenges[j].goal+'</div>'
 }
 function mapMenu(reset=true){
  if(reset){menuMap=s.map;menuMode=s.mode;menuBless=s.blessing;menuSeed=ctx.seed||s.seed}
  const options=boards.map((b,j)=>{
   const r=session.records[recordKey(j,menuMode)]
   return btn('map-'+j,`${mapArt(b)}<strong>${b.name}</strong><small>${r?'守住 '+r.best+' 潮':'尚未留印'}</small><div class="wd-stars">${starLine(r?.stars||0)}</div>`,'wd-map '+(menuMap===j?'wd-picked':''),b.name+(r?'，守住 '+r.best+' 潮，'+r.stars+' 星':'，尚未留印'))
  }).join('')
  const deck=modes.map((v,j)=>btn('mode-'+j,v+' · '+(['六潮','八潮','破纪录'][j]),'wd-choice '+(menuMode===j?'wd-picked':''),v)).join('')
  const gifts=blessings.map((b,j)=>{
   return btn('bless-'+j,`<strong>${b.name}</strong><small>${available(session,j)?b.desc:'待解 · '+b.ask}</small>`,'wd-sigil '+(menuBless===j?'wd-picked':'')+(!available(session,j)?' wd-locked':''),b.name)
  }).join('')
  const air=start({map:menuMap,mode:menuMode,seed:menuSeed}),peek=sky(air)
  const record=session.currents[recordKey(menuMap,menuMode)+'_'+air.weather]
  const high=record?'　'+peek[0]+'最佳 '+record.score+' 分。':''
  const note=menuMode?`<p>${peek[0]} · ${peek[1]}${menuMode===2?' 守完六潮后继续挑战。':''}${high}</p>${btn('shuffle',icon('reset')+'换潮势','wd-plan')}`:`<p>${boards[menuMap].story}</p>`
  dialog('maps','山海阵图',`<div class="wd-three">${options}</div>
    <div class="wd-deck">${deck}</div><div class="wd-trait">${note}</div>${goal(menuMap)}
    <h3>携一枚印，踏入新阵</h3>
    <div class="wd-gifts">${gifts}</div>
    <div class="wd-row">${btn('new',icon('flag')+'进入'+boards[menuMap].name,'wd-go')}${btn('cancelmap','留在原阵','wd-plan')}</div>`,true)
 }
 function info(){
  const {counts}=summary()
  const active=s.marks.map(n=>marks[n].name+' · '+marks[n].desc).join('　')
  dialog('intel','潮灵谱',`<div class="wd-roster">${Object.entries(counts).map(([k,n])=>`<article><strong>${enemies[k].name} × ${n}</strong><div>${enemies[k].tip}</div></article>`).join('')}</div>
  ${twinWave(s,s.wave+(s.phase==='ready'?1:0))?'<h3>双龙分流</h3><p>两条蜃龙前后抵达，分别走金、蓝两条路。每条能带走 6 点耐久。先集中火力拦住一条，再移阵追上另一条。</p>':''}
  <h3>此阵 · ${modes[s.mode]} · ${sky(s)[0]}</h3><p>${sky(s)[1]}</p>
  ${goal(s.map)}<h3>携印 · ${blessings[s.blessing].name}</h3><p>${blessings[s.blessing].desc}。${active||'每两潮可选一枚阵符。'}</p>
  <div class="wd-row">${s.wave?btn('review','潮痕复盘','wd-plan'):''}${labels()}${btn('help','查看守阵方法','wd-plan')}${btn('close',icon('check')+'知道了','wd-go')}</div>`)
 }
 function help(){
  dialog('help','御 · 归潮阵',`<h3>点阵位造塔，守住山门</h3><p>潮灵沿路游来。山门有 10 点耐久，普通潮灵消耗 1 点，玄甲消耗 2 点，蜃龙消耗 6 点。击退潮灵得灵砂。</p>
   <div class="wd-explain">${Object.entries(towers).map(([k,d])=>`<article>${towerArt(k)}<div><strong>${d.name}</strong><p>${d.tip}。</p></div></article>`).join('')}</div>
   <h3>引雷、升级与配合</h3><p>开战后点「引雷」，再点路上的潮灵，能让一群潮灵停止前进。空放不消耗。点已建的塔选择两条升级路线之一。霜钟先留印，弩箭和焰火的威力就会提高。</p>
   <h3>移阵救急</h3><p>第 4 潮起，交战中点一座塔，选「移阵」，再点别处的阵位，就能移到空地或与另一座塔交换。每潮一次，保留原本的冷却进度。</p>
   <p>第一潮前回收全额返还，之后返还八成。每守两潮，选一枚阵符。首次山门失守可重来本潮一次。</p>
   <h3>换一条路试试</h3><p>点左上角地名可换图、改难度、携带新印。守完整阵可拿一星，耐久至少 5 点可拿二星，全程无损三星。无尽模式守完 6、8、11 潮分别获得一、二、三星。</p>
   <p>${world.fallback?'当前为轻量画面。':'左右拖动地面转动镜头，上下拖动改变俯仰，双击空地复位。'}空格暂停，回车迎潮，R 对潮灵密集处引雷。键盘 1 至 9 及 0 选择阵位。</p>
   <div class="wd-row">${btn('close',icon('check')+'回阵','wd-go')}</div>`)
 }
 function pause(){
  if(modal)return
  if(paused){paused=false;paintHeader();refresh();world.freeze(calm());return}
  close();paused=true;paintHeader();refresh();pauseMenu()
 }
 function pauseMenu(){
  dialog('pause','松下小憩',`<p class="wd-center">${boards[s.map].name}　·　${modes[s.mode]}　·　守住 ${clearedWaves(s)} 潮</p>
  <div class="wd-choices">${btn('resume',icon('play')+'继续守阵','wd-go')}${btn('restart',icon('reset')+'本阵重来','wd-plan')}
   ${btn('maps',icon('map')+'切换地图','wd-plan')}${btn('center',icon('compass')+'镜头复位','wd-plan')}
   ${btn('mute',icon(ctx.muted?'mute':'sound')+(ctx.muted?'开启声音':'关闭声音'),'wd-plan')}${btn('back',icon('back')+'保存离开','wd-plan')}</div>`)
 }
 function offerRune(){
  clearTimeout(runeTimer)
  const cards=s.options.map((n,id)=>btn('rune-'+n,`<b>${icon(['bow','frost','fire','storm','coin','gate','spark','wind'][n])}</b><strong>${marks[n].name}</strong><p>${marks[n].desc}</p>`,'wd-rune',marks[n].name)).join('')
  dialog('offer',s.wave?'潮退 · 选一枚阵符':'知微 · 初选阵符',`<p class="wd-center">${s.wave?'守过 '+s.wave+' 潮，耐久剩余 '+s.hp+'。':''}所选效果本局持续生效。</p>
   <div class="wd-three">${cards}</div><div class="wd-row">${btn('back','保存离开','wd-plan')}</div>`,true,false)
  // A tap meant for the battlefield can otherwise pick the incoming card.
  const buttons=all('.wd-rune')
  for(let b of buttons)b.disabled=true
  runeTimer=setTimeout(()=>{for(let b of buttons)b.disabled=false},300)
 }
 function lastChance(){
  dialog('rewind','山门将暗',`<p class="wd-center">潮灵越过了最后一道防线。阵前留了一盏灯，可以回到本潮开始时。每局只有一次机会。</p>
   <p class="wd-center">${result(s).desc}</p>
   <div class="wd-row">${btn('echo',icon('reset')+'重整本潮','wd-go')}${btn('review','潮痕复盘','wd-plan')}${btn('accept','收阵结算','wd-plan')}</div>`,false,false)
 }
 function ending(){
  const r=result(s)
  if(!s.paid){
   const key=recordKey(s.map,s.mode),old=session.records[key]||{}
   const best=clearedWaves(s)
   keepBestWave(session,s)
   const route=key+'_'+s.weather,previous=session.currents[route]
   s.beforeScore=previous?.score??null
   s.newBest=best>(old.best||0)||!!previous&&r.score>previous.score
   if(!previous||r.score>previous.score)session.currents[route]={score:r.score,best,stars:r.stars,hp:s.hp}
   session.records[key]={best:Math.max(old.best||0,best),score:Math.max(old.score||0,r.score),stars:Math.max(old.stars||0,r.stars)}
   s.unsealed=[]
   const unlock=k=>{if(!available(session,k)){unlocked(k);s.unsealed.push(blessings[k].name)}}
   if(s.won){
    session.totalClears++;unlock(1)
    if(s.perfect&&new Set(s.towers.filter(Boolean).map(t=>t.kind)).size===3)unlock(3)
   }
   if(s.blast>=3)unlock(2)
   if(challengeWon(s)&&!session.challenges[s.map]){
    const challenge=challenges[s.map]
    session.challenges[s.map]=true
    discover('goal-'+s.map,challenge.name,challenge.note)
    s.medal=challenge.name
   }
   s.paid=true
   s.reward=ctx.complete(r)||{}
   if(s.won&&s.mode===1&&s.perfect)discover('still','潮去无痕','八潮试炼结束，山门下连一盏灯也没熄。')
   sound(s.won?'win':'fail')
   save()
  }
  const line=s.unsealed?.length?'点亮新印 · '+s.unsealed.join('、'):''
  const history=s.mode?(sky(s)[0]+' · '+(s.beforeScore==null?'首次记分':s.score===s.beforeScore?'追平此前最佳':(s.score>s.beforeScore?'超出':'距')+'此前最佳 '+Math.abs(s.score-s.beforeScore)+' 分')+'。'):''
  const xp=s.reward?.xp?'　修习 +'+s.reward.xp:''
  dialog('done',s.won?(s.mode===2?'归潮留印':'山门长明'):'听潮复盘',`<div class="wd-result"><div class="wd-stars">${starLine(r.stars)}</div><strong>${r.title}</strong><div class="wd-score">${s.newBest?'新纪录 · ':''}${s.score} 分${xp}</div><p>${history}${r.desc}</p>${line?'<em>'+line+'</em>':''}</div>
   ${s.medal?goal(s.map):''}<div class="wd-row">${btn('maps',icon('map')+'选阵携印','wd-go')}${btn('review','潮痕复盘','wd-plan')}${btn('retry',icon('reset')+'再试一次','wd-plan')}${btn('back','离开','wd-plan')}</div>`,false,false)
 }
 function loadRun(fresh){
  close()
  i=-1;paused=false;cast=false;miss=false;moving=false;confirmSale=false;acc=0
  root.classList.remove('wd-moving')
  world?.cleanup()
  s=fresh;s.events=[]
  world=makeWorld(stage,s,{cast:trigger,select,refit:()=>{if(modal==='analysis')review()},pause:()=>{if(!modal)pause()}})
  paintHeader();refresh();save()
  if(s.phase==='choose')offerRune()
  if(s.phase==='done'){if(s.rewind)lastChance();else ending()}
 }
 function restart(options){
  session.checkpoint=null
  loadRun(start(options))
  sound('wind')
 }
 function enterNew(){
  restart({map:menuMap,mode:menuMode,seed:menuSeed,blessing:menuBless})
 }
 function release(){
  if(i>=0)select(-1)
  if(paused)return
  session.checkpoint=snapshot(s)
  if(sendWave(s)){
   refresh();sound('wind')
   if(twinWave(s))say('双龙分流 · 金路先行，蓝路随后。',2800)
   if(s.wave===4)say('移阵开启 · 点一座塔，再选「移阵」，每潮一次。',3300)
   if(s.wave===1&&s.weather)say(sky(s)[0]+' · '+sky(s)[1],2750)
   save()
  }
 }
 function trigger(at){
  const hit=storm(s,at.x,at.z)
  if(hit===0){
   miss=true
   refresh()
   world.event({kind:'empty',x:at.x,z:at.z,r:radius(s)})
   say(s.foes.length?'这次没有消耗雷。点亮圈里的潮灵。':'等潮灵出现，直接点它重试。',2350)
   return
  }
  if(hit>0){
   if(s.blast>=3&&!s.stormFound){
    s.stormFound=true
    discover('storm','一霆三响','一道雷光，三只以上的潮灵同时化作星砂。')
    say('一霆三响 · 结算时可获雷鸣印')
   }
   sound('hit')
  }
  select(-1)
 }
 function keyStorm(){
  if(paused||i>=0||s.phase!=='run')return
  if(s.charge<1){say('雷光还在积蓄。');return}
  let best=null,high=0
  for(let e of s.foes){
   const count=s.foes.filter(v=>Math.hypot(v.x-e.x,v.z-e.z)<=radius(s)).length+(e.kind==='dragon'?1:0)
   if(count>high){best=e;high=count}
  }
  if(best)trigger(best)
  else say('等潮灵出现再引雷。',1550)
 }
 function runDecision(action){
  const [key,arg]=action.split('-')
  const t=s.towers[i],n=+arg
  if(key==='back'){save();ctx.exit();return}
  if(key==='close'||key==='cancelmap'){
   if(s.phase==='done'){if(s.rewind)lastChance();else ending();return}
   if(modal==='pause'){paused=false;paintHeader();refresh();close();return}
   if(paused){pauseMenu();return}
   close();return
  }
  if(key==='maps'){mapMenu();return}
  if(key==='map'||key==='mode'||key==='bless'||key==='shuffle'){
   if(key==='map')menuMap=n
   if(key==='mode')menuMode=n
   if(key==='bless'){
    if(!available(session,n)){say(blessings[n].ask+'后点亮');return}
    menuBless=n
   }
   if(key==='shuffle')menuSeed=nextWeather(menuSeed)
   const offset=q('.wd-body').scrollTop
   mapMenu(false);q('.wd-body').scrollTop=offset;return
  }
  if(key==='new'||key==='restart'){
   if(key==='restart'){menuMap=s.map;menuMode=s.mode;menuBless=s.blessing;menuSeed=s.seed}
   if(s.phase==='done'||s.wave===0&&s.towers.filter(Boolean).length===1){enterNew();return}
   dialog('replace','换一座阵？',`<p>离开当前阵地后，将在${boards[menuMap].name}重新开始。已获得的印记和记录会保留。</p><div class="wd-row">${btn('yes','重新布阵','wd-go')}${btn('close','保留本阵','wd-plan')}</div>`);return
  }
  if(key==='yes'){enterNew();return}
  if(key==='retry'){restart({map:s.map,mode:s.mode,seed:s.seed,blessing:s.blessing});return}
  if(key==='echo'){
   const old=session.checkpoint
   if(!old){ending();return}
   old.echoUsed=true;old.blast=Math.max(old.blast,s.blast)
   session.checkpoint=null
   loadRun(old);say('回到第 '+(s.wave+1)+' 潮前。可以重新调整阵塔。',2800);return
  }
  if(key==='accept'){s.rewind=false;ending();return}
  if(key==='pause'){pause();return}
  if(key==='resume'){paused=false;close();paintHeader();refresh();return}
  if(key==='help'){help();return}
  if(key==='review'){review();return}
  if(key==='numbers'){
   session.numbers=!session.numbers
   root.classList.toggle('wd-numbered',session.numbers)
   save()
   runDecision('close');return
  }
  if(key==='intel'){info();return}
  if(key==='center'){world.center();paused=false;close();paintHeader();refresh();return}
  if(key==='mute'){ctx.toggleMute();pauseMenu();return}
  if(key==='speed'){speed=speed===1?2:speed===2?3:1;paintHeader();save();return}
  if(key==='rune'){
   if(choose(s,n)){
    close();refresh();save();say(marks[n].name+' · '+marks[n].desc);sound('good')
   }
   return
  }
  if(key==='launch'){release();return}
  if(key==='cast'){
   if(s.charge<1){say('雷光还在积蓄。',1300);return}
   cast=!cast;miss=false;i=-1;world.mark(-1,cast);refresh();return
  }
  if(key==='deselect'){select(-1);return}
  if(key==='move'&&t&&canShift(s)){
   moving=true
   root.classList.add('wd-moving')
   refresh();return
  }
  if(key==='target'&&t){
   t.priority=(t.priority+1)%priorities.length;confirmSale=false;building();save();return
  }
  if(key==='sell'){
   if(!t)return
   if(!confirmSale){confirmSale=true;building();return}
   sell(s,i);world.sync();save();select(-1);return
  }
  if(key==='build'||key==='raise'){
   const ok=key==='build'?build(s,i,arg):upgrade(s,i,n)
   if(!ok){say('灵砂不足。击退潮灵或回收其他阵塔可以补充。');return}
   world.event({kind:'build',p:boards[s.map].sites[i],r:1})
   world.sync();sound('good');save();select(-1)
  }
 }
 on(root,'click',e=>{
  const pad=e.target.closest('[data-site]')
  if(pad){sound('tap');select(i===+pad.dataset.site?-1:+pad.dataset.site);return}
  const b=e.target.closest('[data-wd]')
  if(b){sound('tap');runDecision(b.dataset.wd)}
  else if(e.target===cover&&!['offer','done','rewind'].includes(modal))runDecision('close')
 })
 function preview(e){
  const b=e.target.closest('[data-wd^="build-"]')
  if(i>=0&&b)world.mark(i,false,b.dataset.wd.split('-')[1])
 }
 on(bottom,'pointerover',preview)
 on(bottom,'focusin',preview)
 on(window,'keydown',e=>{
  if(!running)return
  if(e.key==='Escape'){
   e.preventDefault();e.stopPropagation()
   if(modal){if(['done','offer','rewind'].includes(modal))runDecision('back');else runDecision('close')}
   else if(i>=0||cast)select(-1)
   else runDecision('back')
   return
  }
  if(e.key==='Tab'&&modal){
   const bs=Array.from(cover.querySelectorAll('button'))
   if(bs.length){
    e.preventDefault()
    let j=bs.indexOf(document.activeElement)
    bs[(j<0?(e.shiftKey?bs.length-1:0):(j+(e.shiftKey?-1:1)+bs.length)%bs.length)].focus()
   }
   return
  }
  if(e.target?.closest('button')&&e.code==='Enter')return
  if(e.code==='Space'&&modal==='pause'){e.preventDefault();runDecision('resume');return}
  if(modal||e.repeat)return
  if(e.code==='Space'){e.preventDefault();pause();return}
  if(e.code==='Enter'&&s.phase==='ready'){release();return}
  if(e.code==='KeyR'){keyStorm();return}
  if(e.key==='?'){help();return}
  if(/^\d$/.test(e.key)){const j=(Number(e.key)+9)%10;select(i===j?-1:j);return}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();world.changeAngle(e.key==='ArrowLeft'?-.15:.15)}
 },{capture:true})
 on(document,'visibilitychange',()=>{
  if(document.hidden){
   if(!modal&&!paused&&s.phase==='run')pause()
   save()
  }else frameAt=0
 })
 on(window,'pagehide',save)
 function evaluate(){
  const list=s.events.splice(0)
  for(let v of list){
   if(v.kind==='settle'){
    cast=false;miss=false;world.mark(-1)
    if(s.phase==='choose'){offerRune();sound('good')}
    if(s.phase==='done'){
     if(!s.won&&!s.echoUsed&&session.checkpoint){s.rewind=true;lastChance()}
     else ending()
    }
    if(s.phase==='ready'){say('第 '+s.wave+' 潮守住了' +(!s.lost?' · 山门无损':''));sound('good')}
    refresh();save();return
   }
   if(v.kind==='rescue'){
    discover('rescue','一步回澜','留意潮灵越过前线的时机。把刚空闲的塔移到山门前，便能截住冲过防线的潮灵。')
    say('一步回澜 · 调来的阵塔拦住了潮灵！',2150)
    sound('good');continue
   }
   if(v.kind==='leak'){sound('fail');say('山门受损 · '+enemies[v.e.kind].tip,2100)}
   if(v.kind==='drop'&&s.kills%7===1)sound('note',3+s.kills%5)
   if(v.linked&&!s.comboShown){
    s.comboShown=true;discover('combo','冰火合鸣','寒印遇见焰火，山路上的轮廓被照亮了。')
    say('冰火合鸣 · 焰塔击中寒印，伤害提高 68%')
   }
   world.event(v)
  }
 }
 function frame(now){
  if(!running)return
  const dt=frameAt?Math.min(.136,Math.max(0,(now-frameAt)/1000)):0
  frameAt=now
  if(!document.hidden){
   if(!calm()&&s.phase==='run'){
    acc+=dt*speed*(cast?.21:1)
    while(acc>=STEP&&s.phase==='run'){tick(s);acc-=STEP}
    evaluate()
    if(now-saveAt>=2200){save();saveAt=now}
    meter();status(false)
   }
   const step=calm()?0:dt
   anim+=step;world.render(step,anim)
  }
  raf=requestAnimationFrame(frame)
 }
 const wasPaused=paused
 loadRun(s)
 if(wasPaused){paused=true;paintHeader();refresh();pauseMenu()}
 frame(performance.now())
 return ()=>{
  if(!running)return
  running=false;save();ctrl.abort();clearTimeout(tipID);clearTimeout(runeTimer);cancelAnimationFrame(raf)
  world.cleanup();root.remove()
 }
}

