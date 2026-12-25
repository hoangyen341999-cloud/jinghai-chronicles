import * as T from 'three'
import {Batch,gate,tower,lantern,ink,gold,ruby,cream,disposeTree} from './craft.js'
import {reefs} from './reef.js'
import {environment,mapTexture} from './land.js'
import {drifting} from './nature.js'
import {clamp,random,TAU,mix} from './atlas.js'
import {chapters,titles,createRound,updateUnit,fovTangent as f,loose,forecast,absorb,focus,tick,tally} from './bow-rules.js'
import {icon,esc} from './mark.js'
const {sin,cos,pos,min,max,abs,PI,hypot}=Math
const name=i=>i===25?'自由试弓':i===24?'今日风阵':titles[i]
const circles=['#f4ce72','#aa3329','#183e51','#fdf2c3','#bc4132']
const depth=8
function shield(guard){
 const k=new Batch()
 for(let j=0;j<5;j++){
  let rad=1-j*.195
  k.rod([0,0,j*.01],[0,0,.065+j*.01],rad,rad,circles[4-j],48)
 }
 k.rod([0,0,.09],[0,0,.15],.091,.091,0xfffaab,18)
 k.rod([0,0,-.24],[0,0,-.027],1.03,1.03,0x5b2825,32)
 for(let j=0;j<18;j++){
  let t=j*TAU/18
  k.ball(.924*sin(t),.924*cos(t),.07,.042,.042,.039,gold,6,4)
 }
 for(let d of [-1,1]){
  k.pole(.75*d,-1.38,-.085,.82,.054,ruby,.04,6)
  k.ball(.75*d,-1.03,-.073,.09,.109,.118,gold)
 }
 if(guard){
  k.ball(0,1.1,-.36,.48,.47,.46,ink,12,8)
  k.pole(0,1.13,-.34,.43,.74,0x24364e,.14,12)
  k.pole(0,1.51,-.34,.39,.088,gold,.009,6)
  for(let d of [-1,1]){
   k.ball(.17*d,1.063,.092,.12,.044,.054,0xff9657)
   k.rod([.336*d,1.33,-.1],[.86*d,1.92,-.15],.115,.004,gold,7)
   k.ball(1.04*d,.15,-.28,.359,.4,.39,0x283e5a)
   k.rod([1.03*d,.17,-.28],[1.38*d,-.42,0],.23,.131,0x713a36)
   k.ball(1.38*d,-.43,0,.159,.169,.149,gold)
   k.rod([1.3*d,-.02,-.29],[1.65*d,1.05,-.35],.087,.045,ink)
   k.rod([1.65*d,1.05,-.35],[1.82*d,1.5,-.35],.15,.006,gold)
  }
  k.pole(0,-1.35,-.45,.68,.782,0x244c5a,.55,10)
  k.pole(0,-1.35,-.45,.082,.792,gold,.77,10)
 }
 let e=k.mesh(undefined,false,true)
 const q=new T.Mesh(new T.RingGeometry(1.08,1.145,48),new T.MeshBasicMaterial({color:0xffce70,transparent:true,opacity:.9,side:T.DoubleSide}))
 q.position.z=.11;e.add(q)
 return {e,q,guard}
}
function bow(){
 const b=new Batch()
 for(let s of [-1,1]){
  let list=[[0,0,0],[.02,s*.15,-.033],[.062,s*.28,-.031],[.1,s*.58,.14],[.097,s*.72,.12],[.116,s*.821,.09]]
  for(let i=1;i<list.length;i++)b.rod(list[i-1],list[i],.044-i*.0055,.041-i*.006,i===2||i===5?gold:0x722e1e,10)
  for(let k=0;k<3;k++){
   const u=.18+k*.256
   const at=v=>[mix(.062,.1,v),s*mix(.28,.58,v),mix(-.031,.14,v)]
   b.rod(at(u),at(u+.019),.032-u*.008,.032-u*.008,gold,9)
   b.rod(at(u+.047),at(u+.058),.032-u*.008,.032-u*.008,cream,9)
  }
  b.ball(.12,s*.82,.092,.022,.023,.024,0x54b0a8)
  for(let j=0;j<5;j++)b.pole(.007,j*.032*s,-.023,.009,.04,0xcea251,.04)
 }
 b.rod([-.48,-.32,.58],[0,-.025,0],.108,.066,0x133f51,12)
 b.rod([-.225,-.168,.27],[0,0,0],.089,.07,0x733520,10)
 b.rod([-.079,-.062,.11],[-.061,-.043,.07],.088,.084,gold,10)
 for(let j=0;j<3;j++){
  const p=u=>[-.225+.146*u,-.168+.106*u,.27-.16*u],u=j*.157
  b.rod(p(u),p(u+.037),.091-u*.018,.09-u*.018,gold,10)
 }
 b.ball(-.089,-.108,.198,.044,.039,.028,0x4f928f,10,6)
 b.ball(0,0,0,.081,.105,.087,0x82472c)
 for(let j=0;j<3;j++)b.ball(.048,j*.037-.025,.026,.041,.015,.048,0xb57643)
 let e=b.mesh()
 let strings=[]
 for(let i of [-1,1]){
  let q=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(.116,.821*i,.09),new T.Vector3(.044,.057,.51)]),new T.LineBasicMaterial({color:0xeacdaf}))
  e.add(q);q.frustumCulled=false;strings.push(q)
 }
 const stick=new Batch()
 stick.rod([0,0,.41],[0,0,-.48],.009,.008,0xb0793c)
 stick.rod([0,0,-.46],[0,0,-.57],.023,.001,0xffe8a2,5)
 for(let s of [-1,1])stick.tile([0,0,-.438],[s*.046,0,-.441],[0,.006,-.57],[0,-.012,-.504],s<0?0xc48532:0xffd684)
 for(let j=0;j<5;j++)stick.rod([0,0,-.387-.012*j],[0,0,-.395-.012*j],.011,.012,j%2?gold:ruby,9)
 let dart=stick.mesh();e.add(dart);dart.position.set(.052,.071,0)
 return {e,step:x=>{for(let q of strings){let p=q.geometry.attributes.position;p.setZ(1,.23+x*.61);p.needsUpdate=true}dart.position.z=x*.58-.4}}
}
function arena(canvas,images){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(360/PI*Math.atan(f),1,.045,390)
 const env=environment(scene,images),flags=reefs(scene,env,images)
 scene.fog.density=.0085
 const b=new Batch(),branches=new Batch(),rnd=random(38)
 for(let s of [-1,1]){
  b.pivot(s*19,-1,-24,-s*.16)
  b.pole(0,-.6,0,2,10,0x697c74,7,8);tower(b,3,.94)
  b.pivot(s*8,1,-10)
  b.pole(0,-2,0,10.5,.145,ruby,.125,10)
  b.pole(0,8,0,.42,.181,gold,.01,8)
  b.rod([-.98,7,0],[.98,7,0],.044,.044,ink)
  for(let j=0;j<2;j++)lantern(b,(-.76+j*1.52),6.19,0,1.21)
  b.pivot(s*13,.03,-16);b.pole(0,-.13,0,.48,2.55,0x57736f,2.1,7)
  b.pole(0,.32,0,6.07,.35,0x433434,.21,9)
  branches.pivot(s*13,.03,-16)
  for(let j=0;j<14;j++){
   const a=j*2.4,len=2.5-j*.085,x=sin(a)*len,y=4.56+j*.28,z=cos(a)*len
   b.rod([0,y-2,0],[x*.64,y-.87,z*.64],.18,.11,0x49312c)
   b.rod([x*.64,y-.87,z*.64],[x,y,z],.11,.038,0x4b322c)
   const sx=s===-1?.5:0,sy=s===1?.5:0
   for(let i=0;i<6;i++){
    const phi=i*1.05+j,h=2+rnd()*1.6,w=h*.51
    const pt=(t,u)=>[x+t*w*cos(phi),y-.65+u*h,z+t*w*sin(phi)+u*.6]
    branches.tile(pt(-1,0),pt(1,0),pt(1,1),pt(-1,1),0xffffff,[sx+.01,sy+.01,sx+.49,sy+.49])
   }
  }
 }
 b.pivot(0,-.3,-40)
 b.pole(0,-1,0,2.29,8,0x738452,7);b.pivot(0,1.4,-40);gate(b,3.5)
 b.pivot(0,0,0)
 b.cub(0,3.8,9,22,.29,7,0x8e4930)
 b.cub(0,4.72,5.6,22,.09,.14,ruby)
 for(let i=-7;i<=7;i++)b.pole(i*1.4,3.8,5.6,1.17,.061,ruby,.061,8)
 scene.add(b.mesh(undefined,false),branches.mesh(new T.MeshLambertMaterial({map:mapTexture(images.bough,false),side:T.DoubleSide,alphaTest:.4}),false,false))
 const bowModel=bow()
 cam.position.set(0,6,depth)
 cam.add(bowModel.e);scene.add(cam)
 const discs=[],clouds=drifting(scene)
 function resize(w,h){
  const ratio=min(devicePixelRatio,1.8,Math.sqrt(2080000/w/h));renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
  cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 function paint(g,aim,power,t){
  env.step(cam,{x:0,y:3,z:0},t,g.chapter===3?.81:g.chapter===2?.45:.02)
  flags(t,g.drift||g.wind||0)
  clouds(t,{x:0,y:5,z:0},.22,renderer.getPixelRatio())
  for(let q of discs)q.e.visible=false
  for(let u of g.units){
   let obj=discs.find(e=>!e.e.visible&&e.guard===u.guard)
   if(!obj){obj=shield(u.guard);scene.add(obj.e);discs.push(obj)}
   let {e,q}=obj
   // Leave the flight distance in the simulation. Compress render depth so
   // even the furthest guard passes in front of both signal posts.
   const drawDepth=u.depth*.532
   e.position.set(u.x*cam.aspect*f*drawDepth,6+u.y*f*drawDepth,depth-drawDepth);e.visible=true
   e.scale.setScalar(f*drawDepth*u.r*clamp(1-u.fade*2.9,.12,1))
   e.rotation.y=sin(t*1.97+u.id)*.083;e.rotation.z=.06*sin(t*2+u.phase)
   q.material.opacity=u.guard&&u.attackAt-g.time<1?.94:.37;q.material.color.set(u.guard&&u.attackAt-g.time<1?0xff5626:0xfff1ac)
  }
  let w=bowModel.e
  const small=clamp((1.25-cam.aspect)*1.35)
  const lowBow=g.count>1
  w.scale.setScalar(lowBow?.46-.07*small:.86-.29*small)
  w.position.set(-.398*min(1.49,cam.aspect)+aim.x*.047*min(cam.aspect,1),lowBow?-.518+power*.031+aim.y*.017:-.348+power*.105+aim.y*.052-.049*small,-1.18)
  w.rotation.y=-.31-aim.x*.16;w.rotation.x=.17+aim.y*.15;w.rotation.z=-.22+.18*small+power*.094
  bowModel.step(power)
  renderer.render(scene,cam)
 }
 return {paint,resize,dispose(){disposeTree(scene);scene.traverse(q=>q.userData.extraMaps?.forEach(m=>m.dispose()));env.sun.shadow.dispose();renderer.dispose()}}
}
const btn=(k,label,ic='',sel='')=>`<button type="button" data-bow="${k}" class="${sel}">${ic?icon(ic):''}${label}</button>`
export function mount(host,ctx){
 const p=ctx.progress
 p.bests??={};p.selected??=0;p.oath??=0;p.badges??={}
 const oaths=['随心','满弦','连珠','听刃']
 function ambition(){
  if(!g||!p.oath||g.free||p.oath===3&&g.chapter<2)return null
  return [null,['正中靶心',g.perfect,Math.max(2,Math.ceil(g.total*.42))],['连续命中',g.chain,Math.min(8,g.total)],['反弹气刃',g.parries,3]][p.oath]
 }
 host.innerHTML=`<section class="cy-bow">
  <canvas class="bw-scene"></canvas><canvas class="bw-shot" aria-label="在靶子前方瞄准，按住蓄力，松开发箭" tabindex="0"></canvas>
  <div class="bw-head"><div>${btn('exit','离开','back')}${btn('map','关卡','map')}</div><strong></strong><div>${btn('help','','help')}${btn('pause','','pause')}</div></div>
  <div class="bw-score"></div><div class="bw-bottom"></div>
  <div class="bw-over" hidden></div>
 </section>`
 const root=host.firstElementChild,el=k=>root.querySelector(k),screen=el('.bw-shot'),c=screen.getContext('2d')
 const modal=el('.bw-over')
 for(let [k,t] of [['help','射术说明'],['pause','歇一会']])el('[data-bow="'+k+'"]').setAttribute('aria-label',t)
 let view
 try{view=arena(el('.bw-scene'),ctx.images)}catch(e){el('.bw-scene').hidden=true}
 const controls=new AbortController(),on=(a,k,v)=>a.addEventListener(k,v,{signal:controls.signal})
 let w,h,g,paused=false,clock=0,held=-1,aim={x:0,y:.13},age=0,ring=[],text=[],prev=0,req=0,done=false,banner='',power=0,freeze=0,waitAttack=false
 function open(title,body){
  paused=true;held=-1
  for(const e of root.children)if(e!==modal)e.inert=true
  modal.hidden=false
  modal.innerHTML=`<div class="bw-paper" role="dialog" aria-modal="true" aria-label="${title}"><h3>${title}</h3>${body}</div>`
  const focus=modal.querySelector('button.bw-main')||modal.querySelector('button')
  focus?.focus({preventScroll:true})
 }
 function close(){for(const e of root.children)e.inert=false;modal.hidden=true;paused=false;held=-1;screen.focus({preventScroll:true})}
 function start(i){
  if(i===24&&p.day!==ctx.seed){p.day=ctx.seed;delete p.bests[24]}
  p.selected=i;ctx.save()
  g=createRound(i,ctx.seed,w/h);g.day=ctx.calendarDay;ring=[];text=[];close();held=-1;power=0
  aim={x:g.units[0].x,y:g.units[0].y}
  waitAttack=g.chapter>=2
  if(waitAttack){for(const unit of g.units)unit.fade=0;tick(g,0)}
  el('.bw-head strong').textContent='射 · '+name(i)
  el('.bw-bottom').innerHTML=`<div class="bw-line"></div><div>${btn('focus','凝神','eye')}${g.chapter>1?btn('guard','迎击','spark','bw-main'):''}</div>`
  update()
 }
 function pause(){
  if(paused||g.done)return
  open('弓暂歇',`<div class="bw-row">${btn('close','继续','play','bw-main')}${btn('sound',ctx.muted?'开启声音':'静音',ctx.muted?'mute':'sound')}${btn('again','重试','redo')}${btn('map','换一关','map')}${btn('exit','回书院','back')}</div>`)
 }
 function help(){
  open('逐风台',`<p><b>瞄准</b>　点靶子即可射箭。按住再松开，箭会飞得更快、更直。初学关的金点是预计落点。触屏按住后，向上滑出手指下方的准星。</p><p><b>预判</b>　留意箭下坠和风向。按 Q 凝神放慢时间。准星也能用方向键移动，空格蓄力并放箭。</p><p><b>迎击</b>　第十三关起，影卫会还手。击中可打断对方。看到红色气刃接近时，按 F 或点迎击反弹。自由试弓无时间和箭数限制。</p><div class="bw-row">${btn('close','明白了','check','bw-main')}${btn('map','选关','map')}</div>`)
 }
 function map(){
  let page=chapters.map(([title,desc],a)=>`<h4>${title}<small>${desc}</small></h4><div class="bw-grid">${Array.from({length:6},(_,k)=>{
   let i=6*a+k
   return btn('stage'+i,`${i+1} · ${name(i)}<small>${p.bests[i]?.stars?'◆'.repeat(p.bests[i].stars):'◇'}</small>`,'',p.selected===i?'bw-main':'')
  }).join('')}</div>`).join('')
  open('逐风台 · 自由选关',`<div class="bw-oaths"><b>自选挑战</b>${oaths.map((name,i)=>btn('oath'+i,name,'',p.oath===i?'bw-main':'')).join('')}</div><p>${['只按原规则过关，所有关卡都可直接进入。','在过关时让超过四成的箭落在靶心。','在过关时连中八箭。短关要全程连中。','第十三关起，过关时至少反弹三道气刃。'][p.oath]} 已留 ${Object.keys(p.badges).length} 枚印。</p>`+page+`<div class="bw-row">${btn('stage24','今日风阵','sun')}${btn('stage25','自由试弓','target')}${btn(g.done?'again':'close',g.done?'重试':'返回','back')}</div>`)
 }
 function update(){
  let a=el('.bw-score'),b=el('.bw-line')
  const line=g.chapter===0&&!g.shots?'点靶发箭，按住再松开可蓄力':g.level===0?'按住，等金点落在靶心再松手':waitAttack?'射出第一箭开始对决，红刃逼近时迎击':g.free?'自由试弓 · 放松手腕，试试不同的提前量':g.strikes.length?'红刃逼近 · 迎击或射中影卫':g.chapter>=2?'瞄准影卫的盾心 · 气刃近身前迎击':!g.wind?'靶在移动，瞄准它将要到达的地方':'风向会影响落点 · 试着射向靶子前方'
  if(b.textContent!==line)b.textContent=line
  let data=`<b>${g.free?'命中 '+g.defeated:g.defeated+' / '+g.total}</b> · ${g.points} 分${g.free?'':'　余箭 '+g.quiver}${g.chapter>1?'　<span>'+'◆'.repeat(g.life)+'</span>':''}`
  let target=ambition()
  if(target)data+='<small class="bw-pact">'+oaths[p.oath]+' · '+target[0]+' '+Math.min(target[1],target[2])+' / '+target[2]+'</small>'
  if(data!==banner){banner=data;a.innerHTML=data}
  const fc=el('[data-bow="focus"]')
  fc.disabled=g.focus<.5||g.slow>0;fc.dataset.num=g.slow>0?'慢':g.focus>=1?'2':g.focus>=.5?'1':'0'
  const shield=el('[data-bow="guard"]')
  if(shield)shield.disabled=g.cool>0
 }
 function event(e){
  if(e.kind==='hit'){
   let {x,y,pts,combo,parry}=e
   for(let j=0;j<24;j++){
    let a=TAU*j/24
    ring.push({x,y,dx:cos(a)*(.2+Math.random()*.44),dy:sin(a)*(.2+Math.random()*.5),time:clock})
   }
   text.push({x,y,t:clock,label:(parry?'反弹！':pts===10?'正中！':pts+' 环')+(combo>1?'　连中 '+combo:'')})
   ctx.sfx(pts===10?'good':'hit');freeze=.042
  }else if(e.kind==='miss'){
   const a=e.fall
   let hint=a?(Math.abs(a.dx*g.aspect)>Math.abs(a.dy)?a.dx<0?'偏左了 · 往右一点':'偏右了 · 往左一点':a.dy<0?'偏低了 · 抬高一点':'偏高了 · 放低一点'):'瞄准亮起的靶心'
   text.push({x:0,y:-.39,t:clock,label:hint,fall:a})
  }
  else if(e.kind==='attack')ctx.sfx('wind')
  else if(e.kind==='hurt')ctx.sfx('fail')
  else if(e.kind==='end'){
   let s=tally(g)
   if(g.daily)s.day=g.day
   if(g.won){
    let past=p.bests[g.index]||{}
    p.bests[g.index]={stars:max(s.stars,past.stars||0),score:max(s.score,past.score||0)}
    if(g.chain>=8)ctx.discover('bow8','八响连珠','八次开弓，箭不虚发。')
    if(g.parries>=3)ctx.discover('guard3','借力还招','三次看准气刃迎击。')
   }
   const task=ambition()
   if(task){
    let ok=g.won&&task[1]>=task[2]
    let msg=task[0]+' '+task[1]+' / '+task[2]+(ok?'，获得「'+oaths[p.oath]+'」印。':'。')
    s.desc+=msg
    if(ok){
     const k=p.oath+'-'+g.index
     if(!p.badges[k]){
      p.badges[k]=true
      ctx.discover('seal-'+p.oath,'逐风 · '+oaths[p.oath],msg)
     }
    }
   }
   let result=ctx.complete(s)||{}
   ctx.sfx(g.won?'win':'fail');ctx.save()
   let i=g.index
   open(g.won?'破关 · '+name(i):'再试一局',`<h2>${g.won?'◆'.repeat(s.stars):''}　${s.score} 分</h2><p>${esc(s.desc)}</p><p>${g.won?g.parries>=1?'有 '+g.parries+' 次迎击化作了反击，下一局试试看能不能抓住两道连刃之间的空隙。':g.perfect===g.total&&g.shots===g.total?(g.level===0?'三箭都落在靶心。下一关，试着追一追移动的靶。':'每一箭都正中靶心。把这一局记在游记里了。'):g.shots===g.total?'箭无虚发。下一局，试着再多打一个十环。':'试试用更少的箭，打出更高的连中。':g.life?g.level===0?'第一关是静靶。按住，金点对准靶心再松手。':'按住蓄力，试着瞄在移动方向稍靠前的位置。':'先看气刃飞来的时间。等它接近，立刻迎击。'}</p><p>射艺 +${result.xp||0}　${result.up?'突破至第 '+result.level+' 阶':''}</p><div class="bw-row">${g.won&&i<23?btn('stage'+(i+1),'下一关','arrow','bw-main'):''}${btn('again','再试','redo')}${btn('map','选关','map')}${btn('exit','回书院','back')}</div>`)
  }
 }
 const px=x=>(x+1)*w/2,py=y=>(1-y)*h/2
 function fallback(){
  const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#6ab2c5');bg.addColorStop(.52,'#ffeaba');bg.addColorStop(.55,'#208988');bg.addColorStop(1,'#0b4059')
  c.fillStyle=bg;c.fillRect(0,0,w,h)
  for(let u of g.units)circles.slice().reverse().forEach((k,i)=>circle(px(u.x),py(u.y),u.r*h*.5*(1-i*.19),k))
 }
 function circle(x,y,r,k,line=0){
  c.beginPath();c.arc(x,y,r,0,TAU)
  if(line){c.lineWidth=line;c.strokeStyle=k;c.stroke()}else{c.fillStyle=k;c.fill()}
 }
 function line(x0,y0,x1,y1,k,width=2){
  c.strokeStyle=k;c.lineWidth=width;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()
 }
 function label(x,y,s,color='#fff6bf',size=16){
  c.save();c.font='bold '+size+'px sans-serif';c.textAlign='center';c.shadowColor='#122e39';c.shadowBlur=4;c.shadowOffsetY=1.5;c.fillStyle=color;c.fillText(s,x,y);c.restore()
 }
 function paint(){
  c.clearRect(0,0,w,h)
  if(view)view.paint(g,aim,power,clock);else fallback()
  const mx=px(aim.x),my=py(aim.y)
  if(g.wind)label(w/2,h<480?91:125,(g.drift<0?'← ':'')+'横风 '+abs(g.drift).toFixed(1)+(g.drift>=0?' →':''),'#fff4c1',14)
  if(g.slow>0)label(w/2,h*.25,'凝神　'+g.slow.toFixed(1),'#adfcff',14)
  for(let u of g.units){
   if(u.guard&&u.attackAt-g.time<1.34)circle(px(u.x),py(u.y),u.r*h*.53+10*max(0,u.attackAt-g.time),'#ff492d',3)
  }
  for(let a of g.arrows){
   const stop=min(a.d/max(1,18),1)
   const goal=forecast(g,a,max(1,a.d))
   const draw=u=>[mix(w*.42,px(goal.x),u),mix(h*.86,py(goal.y),u)-sin(u*PI)*18]
   const [x,y]=draw(stop)
   line(...draw(max(0,stop-.29)),x,y,'#fff892',3);circle(x,y,4,'white')
  }
  for(let s of g.strikes){
   let r=clamp((g.time-s.start)/s.duration)
   let x=mix(px(s.x),w*.5,r),y=mix(py(s.y),h*.52,r)
   c.save();c.shadowColor='#fd391b';c.shadowBlur=16
   circle(x,y,9+22*r,'#ea3a22c9');circle(x,y,3+12*r,'#ffcf86')
   label(x,y-34,r>.56?'迎击！':'气刃','#fff9bb',17)
   c.restore()
  }
  if(g.inv>.15||g.shield>0){
   c.strokeStyle=g.shield>0?'#aaeff7aa':'#f4574299';c.lineWidth=26;c.strokeRect(0,0,w,h)
   if(g.shield>0)circle(w*.5,h*.5,h*(.25+.42*g.shield),'#beffff',6)
  }
  for(let i=0;i<ring.length;i++){
   let a=ring[i],dt=clock-a.time
   if(dt<.73)circle(px(a.x)+a.dx*h*dt*.55,py(a.y)+h*(a.dy*dt+dt*dt)*.42,3*(1-dt/.73),i%3?'#ffeebb':'#ff984e')
  }
  ring=ring.filter(a=>clock-a.time<.73)
  text=text.filter(a=>clock-a.t<1.26)
  for(let a of text){
   c.globalAlpha=clamp(1.6-(clock-a.t)*1.35)
   if(a.fall){
    const x=px(a.fall.x),y=py(a.fall.y)
    circle(x,y,7,'#fff19a',2);circle(x,y,3,'#5a2e16')
   }
   label(px(a.x),py(a.y)-26-52*(clock-a.t),a.label,'#fff2a0',20);c.globalAlpha=1
  }
  if(g.done)return
  if(held>=0||aim.seen){
   const r=16-power*4
   circle(mx,my,r,'#16374a66',3);circle(mx,my,r,'#fffadb',1.45)
   for(let d of [-1,1]){line(mx+r*d,my,mx+(r+7)*d,my,'#fffadb');line(mx,my+r*d,mx,my+(r+7)*d,'#fffadb')}
   if(held>=0){
    c.beginPath();c.arc(mx,my,r+6,-PI/2,power*TAU-PI/2);c.strokeStyle='#ffba37';c.lineWidth=3;c.stroke()
    if(g.autoguide||g.slow)for(let u of g.units){
     let q=forecast(g,{x:aim.x*g.aspect,y:aim.y,v:41+power*24},u.depth)
     circle(px(q.x),py(q.y),3,'#ffd729')
    }
   }
  }
 }
 function loop(t){
  if(done)return
  let dt=min(.06,(t-prev)*.001)||.01;prev=t
  if(!paused&&!document.hidden){
   clock+=dt
   if(held>=0)power=clamp(.43+(clock-held)*1.3);else power*=Math.exp(-dt*10)
   if(freeze>0)freeze-=dt
   else if(!waitAttack)tick(g,dt)
   for(let e of g.events.splice(0))event(e)
   paint();update()
  }
  req=requestAnimationFrame(loop)
 }
 function resize(){
  w=innerWidth;h=innerHeight;let ratio=min(2,devicePixelRatio)
  screen.width=w*ratio;screen.height=h*ratio;c.setTransform(ratio,0,0,ratio,0,0)
  view?.resize(w,h)
  if(g){g.aspect=clamp(w/h,.5,2.2);for(let u of g.units)updateUnit(g,u);paint()}
 }
 const drawAim=e=>{aim={x:clamp(e.clientX*2/w-1,-1,1),y:clamp(1-e.clientY*2/h,-1,1),seen:true}}
 function shoot(){
  if(paused||g.done||held<0)return
  waitAttack=false
  if(loose(g,aim.x,aim.y,max(.43,power)))ctx.sfx('wind')
  held=-1
 }
 function action(k){
  if(k==='exit')return ctx.exit()
  if(k==='sound'){ctx.toggleMute();paused=false;pause();return}
  if(k==='close')close()
  if(k==='pause')pause()
  if(k==='again')start(g.index)
  if(k==='map')map()
  if(k.startsWith('oath')){p.oath=+k.slice(4);ctx.save();map()}
  if(k==='help')help()
  if(k.startsWith('stage'))start(+k.slice(5))
  if(k==='focus'&&focus(g))ctx.sfx('note',6)
  if(k==='guard'&&absorb(g))ctx.sfx('good')
 }
 on(screen,'pointerdown',e=>{if(paused)return;screen.setPointerCapture(e.pointerId);drawAim(e);held=clock;power=.43})
 on(screen,'pointermove',e=>{if(!paused)drawAim(e)})
 on(screen,'pointerup',e=>{drawAim(e);shoot()})
 on(screen,'pointercancel',()=>held=-1)
 on(root,'click',e=>{let a=e.target.closest('[data-bow]');if(a){a.blur();action(a.dataset.bow)}})
 on(window,'keydown',e=>{
  if(e.key==='Tab'&&paused){
   const all=[...modal.querySelectorAll('button:not(:disabled)')]
   let i=all.indexOf(document.activeElement)+(e.shiftKey?-1:1)
   e.preventDefault();all[(i+all.length)%all.length]?.focus();return
  }
  if(e.key==='Escape'){if(g.done)ctx.exit();else if(paused)close();else pause();return}
  if(paused||e.target.tagName==='BUTTON')return
  if(e.code==='KeyQ')action('focus')
  if(e.code==='KeyF')action('guard')
  if(e.code==='Space'){e.preventDefault();if(held<0)held=clock}
  if(e.key.startsWith('Arrow')){
   e.preventDefault()
   let n=e.shiftKey?.012:.043
   aim.x=clamp(aim.x+(e.key==='ArrowLeft'?-n:e.key==='ArrowRight'?n:0),-.96,.96)
   aim.y=clamp(aim.y+(e.key==='ArrowDown'?-n:e.key==='ArrowUp'?n:0),-.86,.86)
   aim.seen=true
  }
 })
 on(window,'keyup',e=>{if(e.code==='Space')shoot()})
 on(window,'resize',resize);on(window,'blur',pause)
 on(document,'visibilitychange',()=>{if(document.hidden)pause()})
 resize();start(p.selected);req=requestAnimationFrame(loop)
 return ()=>{done=true;cancelAnimationFrame(req);controls.abort();view?.dispose()}
}
