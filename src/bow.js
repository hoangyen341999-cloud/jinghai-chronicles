import * as T from 'three'
import {Batch,gate,tower,lantern,ink,gold,ruby,disposeTree} from './craft.js'
import {reefs} from './reef.js'
import {environment,mapTexture} from './land.js'
import {bowRig} from './bow-rig.js'
import {touchSight} from './bow-sight.js'
import {clamp,random,TAU,mix} from './atlas.js'
import {chapters,titles,createRound,updateUnit,fovTangent as f,loose,forecast,flightPoint,absorb,focus,tick,tally} from './bow-rules.js'
import {icon,esc} from './mark.js'
const {sin,cos,min,max,abs,PI}=Math
const name=i=>i===25?'自由试弓':i===24?'今日风阵':titles[i]
const circles=['#f4ce72','#aa3329','#183e51','#fdf2c3','#bc4132']
const depth=8
function shield(guard){
 const k=new Batch()
 for(let j=0;j<5;j++){
  let rad=1-j*.195
  k.rod([0,0,j*.01],[0,0,.065+j*.01],rad,rad,circles[4-j],80)
 }
 k.rod([0,0,.09],[0,0,.15],.091,.091,0xfffaab,32)
 k.rod([0,0,-.24],[0,0,-.027],1.03,1.03,0x5b2825,64)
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
 // Ambient lighting drops at dusk. Retain the lacquer and gold of the face.
 e.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\n totalEmissiveRadiance += .30 * diffuseColor.rgb;')
 }
 const q=new T.Mesh(new T.RingGeometry(1.053,1.106,80),new T.MeshBasicMaterial({color:0xffce70,transparent:true,opacity:.9,side:T.DoubleSide}))
 q.position.z=.11;e.add(q)
 return {e,q,guard}
}
function arena(canvas,images){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(360/PI*Math.atan(f),1,.045,390)
 const env=environment(scene,images),flags=reefs(scene,env,images)
 // A fixed sight sees a single panorama. Use the full height of the cloud
 // painting instead of stretching the narrow horizon of the free-look sky.
 const sky=env.dome.material
 sky.uniforms.rangeScale={value:1.58}
 sky.fragmentShader=`varying vec3 dir;
  uniform sampler2D day,night;
  uniform float twilight,rangeScale;
  void main(){
   vec2 sight=dir.xy/max(.01,-dir.z);
   vec2 uv=vec2(.5,.139)+sight*vec2(rangeScale/3.,rangeScale);
   vec3 cloud=mix(texture2D(day,uv).rgb,texture2D(night,uv).rgb,twilight);
   vec3 air=mix(vec3(.73,.86,.84),vec3(.04,.102,.21),twilight);
   gl_FragColor=vec4(mix(air,cloud,smoothstep(-.014,.025,sight.y)),1.);
   #include <colorspace_fragment>
  }`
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
 const bowModel=bowRig()
 cam.position.set(0,6,depth)
 cam.add(bowModel.e);scene.add(cam)
 const discs=[]
 function resize(w,h){
  const ratio=min(devicePixelRatio,2.5,max(1,Math.sqrt(3686400/w/h)));renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
  cam.aspect=w/h;cam.updateProjectionMatrix()
  sky.uniforms.rangeScale.value=min(1.61,1.49/(cam.aspect*f))
 }
 function paint(g,aim,power,t){
  env.step(cam,{x:0,y:3,z:0},t,g.chapter===3?.81:g.chapter===2?.45:.02)
  flags(t,g.drift||g.wind||0)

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
   q.material.opacity=u.guard&&u.attackAt-g.time<1?.94:.73;q.material.color.set(u.guard&&u.attackAt-g.time<1?0xff5626:0xfff1ac)
  }
  bowModel.pose(g,aim,power,cam.aspect)
  renderer.render(scene,cam)
 }
 return {paint,resize,launch:(g,aim,power)=>bowModel.pose(g,aim,power,cam.aspect),dispose(){disposeTree(scene);scene.traverse(q=>q.userData.extraMaps?.forEach(m=>m.dispose()));env.sun.shadow.dispose();renderer.dispose()}}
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
 let view,pointer=null,touch=false
 try{view=arena(el('.bw-scene'),ctx.images)}catch(e){el('.bw-scene').hidden=true}
 const controls=new AbortController(),on=(a,k,v)=>a.addEventListener(k,v,{signal:controls.signal})
 let w,h,g,paused=false,clock=0,held=-1,aim={x:0,y:.13},ring=[],text=[],prev=0,req=0,done=false,banner='',power=0,freeze=0,waitAttack=false
 function cancelDraw(){
  held=-1;touch=false
  if(pointer!==null&&screen.hasPointerCapture(pointer))screen.releasePointerCapture(pointer)
  pointer=null
 }
 function open(title,body){
  paused=true;cancelDraw()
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
  open('逐风台',`<p><b>瞄准</b>　点靶子即可射箭。按住再松开，箭会飞得更快、更直。初学关的金点是预计落点。触屏按住时，放大镜会显示指尖下的准星，拖动微调后松手。</p><p><b>预判</b>　留意箭下坠和风向。按 Q 凝神放慢时间。准星也能用方向键移动，空格蓄力并放箭。</p><p><b>迎击</b>　第十三关起，影卫会还手。击中可打断对方。看到红色气刃接近时，按 F 或点迎击反弹。自由试弓无时间和箭数限制。</p><div class="bw-row">${btn('close','明白了','check','bw-main')}${btn('map','选关','map')}</div>`)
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
  const line=g.free?'自由试弓 · 试试瞄在移动靶前方':g.chapter===0&&!g.shots?'点靶发箭，按住再松开可蓄力':g.level===0?'按住，等金点落在靶心再松手':waitAttack?'射出第一箭开始对决，红刃逼近时迎击':g.strikes.length?'红刃逼近 · 迎击或射中影卫':g.chapter>=2?'瞄准影卫的盾心 · 气刃近身前迎击':!g.wind?'靶在移动，瞄准它将要到达的地方':'风向会影响落点 · 试着射向靶子前方'
  if(b.textContent!==line)b.textContent=line
  let data=`<b>${g.free?'命中 '+g.defeated:g.defeated+' / '+g.total}</b> · ${g.points} 分${g.free?'':'　余箭 '+g.quiver}${g.chapter>1?'　<span>'+'◆'.repeat(g.life)+'</span>':''}`
  if(g.wind)data+='<span class="bw-wind">'+(g.drift<0?'← ':'')+'风 '+abs(g.drift).toFixed(1)+(g.drift>=0?' →':'')+'</span>'
  if(g.slow>0)data+='<span class="bw-focus">凝神 '+g.slow.toFixed(1)+'</span>'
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
   text.push({x,y,t:clock,hit:!parry,label:(parry?'反弹！':pts===10?'正中！':pts+' 环')+(combo>1?'　连中 '+combo:'')})
   ctx.sfx(parry?'clang':'impact',.84);if(pts===10)ctx.sfx('good');freeze=.042
  }else if(e.kind==='miss'){
   const a=e.fall
   let hint=a?(Math.abs(a.dx*g.aspect)>Math.abs(a.dy)?a.dx<0?'偏左了 · 往右一点':'偏右了 · 往左一点':a.dy<0?'偏低了 · 抬高一点':'偏高了 · 放低一点'):'瞄准亮起的靶心'
   text.push({x:0,y:-.39,t:clock,label:hint,fall:a})
  }
  else if(e.kind==='attack')ctx.sfx('whoosh',.64)
  else if(e.kind==='hurt')ctx.sfx('impact')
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
  for(let u of g.units){
   if(u.guard&&u.attackAt-g.time<1.34)circle(px(u.x),py(u.y),u.r*h*.53+10*max(0,u.attackAt-g.time),'#ff492d',3)
  }
  for(let a of g.arrows){
   const draw=d=>{
    const q=flightPoint(g,a,max(0,d))
    return [px(q.x),py(q.y)]
   }
   const [x,y]=draw(a.d),[tx,ty]=draw(a.d-2.6)
   const angle=Math.atan2(y-ty,x-tx)
   const size=max(.7,1.28-a.d*.036)*clamp(h/680,.78,1.3)
   line(...draw(a.d-4.3),x,y,'#ffe29796',2.4*size)
   c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
   line(-19,0,0,0,'#5d2e1e',4);line(-18,0,2,0,'#ffdf80',2)
   for(let side of [-1,1]){
    line(-15,0,-21,side*3,'#b43724',2.4)
    line(-4,side*2.5,2,0,'#fffcdd',2.5)
   }
   c.restore()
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
   const age=clock-a.t
   if(a.hit&&age<.33){
    const x=px(a.x),y=py(a.y),q=age/.33
    c.globalAlpha=1-q
    circle(x,y,7+q*min(46,h*.07),'#ffe57f',3)
    circle(x,y,4,'#4a2613');circle(x,y,2,'#ffffce')
    line(x-1,y+1,x-10,y+14,'#85411f',3)
    line(x-7,y+11,x-13,y+13,'#d74825',3)
    c.globalAlpha=1
   }
   if(a.fall){
    const x=px(a.fall.x),y=py(a.fall.y)
    circle(x,y,7,'#fff19a',2);circle(x,y,3,'#5a2e16')
   }
   label(clamp(px(a.x),74,w-74),max(h<500?69:121,py(a.y)-26-52*age),a.label,'#fff2a0',h<500?16:20);c.globalAlpha=1
  }
  if(g.done)return
  if(touch)touchSight(c,view?el('.bw-scene'):screen,mx,my,w,h)
  if(held>=0||aim.seen){
   const r=16-power*4
   circle(mx,my,r,'#16374a66',3);circle(mx,my,r,'#fffadb',1.45)
   for(let d of [-1,1]){line(mx+r*d,my,mx+(r+7)*d,my,'#fffadb');line(mx,my+r*d,mx,my+(r+7)*d,'#fffadb')}
   if(held>=0){
    c.beginPath();c.arc(mx,my,r+6,-PI/2,power*TAU-PI/2);c.strokeStyle='#ffba37';c.lineWidth=3;c.stroke()
    if(g.autoguide||g.slow)for(let u of g.units){
     let q=forecast(g,{x:aim.x*g.aspect,y:aim.y,v:41+power*24},u.depth)
     circle(px(q.x),py(q.y),4.5,'#482812');circle(px(q.x),py(q.y),3,'#ffda3e')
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
  const charge=max(.43,power)
  const origin=view?.launch(g,aim,charge)||{x:-.35,y:-.64}
  if(loose(g,aim.x,aim.y,charge,origin)){
   waitAttack=false;ctx.sfx('arrow',.66+.32*charge)
  }
  cancelDraw()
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
 on(screen,'pointerdown',e=>{
  if(paused||g.done||held>=0||e.button!==0||!e.isPrimary)return
  pointer=e.pointerId;touch=e.pointerType==='touch'
  screen.setPointerCapture(pointer);drawAim(e);held=clock;power=.43
 })
 on(screen,'pointermove',e=>{
  if(!paused&&(pointer===e.pointerId||pointer===null&&e.pointerType==='mouse'&&held<0))drawAim(e)
 })
 on(screen,'pointerup',e=>{if(pointer===e.pointerId){drawAim(e);shoot()}})
 for(const key of ['pointercancel','lostpointercapture'])on(screen,key,e=>{if(pointer===e.pointerId)cancelDraw()})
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
  if(e.code==='Space'){e.preventDefault();if(held<0&&!e.repeat){held=clock;power=.43}}
  if(e.key.startsWith('Arrow')){
   e.preventDefault()
   let n=e.shiftKey?.012:.043
   aim.x=clamp(aim.x+(e.key==='ArrowLeft'?-n:e.key==='ArrowRight'?n:0),-.96,.96)
   aim.y=clamp(aim.y+(e.key==='ArrowDown'?-n:e.key==='ArrowUp'?n:0),-.86,.86)
   aim.seen=true
  }
 })
 on(window,'keyup',e=>{if(e.code==='Space'&&pointer===null)shoot()})
 on(window,'resize',resize);on(window,'blur',pause)
 on(document,'visibilitychange',()=>{if(document.hidden)pause()})
 resize();start(p.selected);req=requestAnimationFrame(loop)
 return ()=>{done=true;cancelAnimationFrame(req);controls.abort();view?.dispose()}
}
