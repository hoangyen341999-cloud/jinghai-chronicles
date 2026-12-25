import * as T from 'three'
import {FlatView} from './ward-flat.js'
import {canopy,wash} from './ward-paint.js'
import {boards,clamp,profile,radius,towers,twinWave} from './ward-model.js'
import {landscape,palette,arsenal,creature} from './ward-geometry.js'

const {sin,cos,PI,min,max,abs,exp,hypot}=Math,TAU=PI*2
const oceanFS=`
uniform vec3 deep;
uniform vec3 shallow;
uniform float clock;
varying vec2 here;
float hit(vec2 p){
 vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hit(i),hit(i+vec2(1,0)),f.x),mix(hit(i+vec2(0,1)),hit(i+1.),f.x),f.y);
}
void main(){
 float t=clock*.275;
 vec2 p=here;
 float nearshore=clamp(1.-(max(abs(p.x)*.92,abs(p.y)*1.65)-8.6)*.256,0.,1.);
 float strata=.52*noise(p*.34)+.36*noise(p*.622)+.12*noise(p*1.76);
 float small=noise(p*vec2(2.,9.)+vec2(t,t*.5));
 float surf=noise(p*vec2(.62,3.)-vec2(t*.6,-t*.05)+.4*strata);
 float wake=smoothstep(.68,.94,small+surf*.44-.1);
 float foam=smoothstep(.71,.834,small*.65+surf*.4);
 float ring=smoothstep(.72,.87,sin((1.-nearshore+strata*.73)*48.+.52*small+t*4.));
 float f=clamp(.55*strata+.35*nearshore+.17*surf+.22*wake,0.,1.);
 vec3 col=mix(deep,shallow,f*f);
 col*=.89+.14*small+.1*noise(vec2(2.,6.)*p+surf*.5);
 col+=vec3(.61,.81,.87)*(.41*foam+.135*ring*nearshore*.79);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}
`
function sea(p){
 const m=new T.ShaderMaterial({
  uniforms:{deep:{value:new T.Color(p.sea1)},shallow:{value:new T.Color(p.sea2)},clock:{value:0}},
  vertexShader:`varying vec2 here;
  void main(){vec4 v=modelMatrix*vec4(position,1.);here=v.xz;
  gl_Position=projectionMatrix*viewMatrix*v;}`,fragmentShader:oceanFS
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(180,180),m)
 mesh.rotation.x=-PI/2;mesh.position.y=-1.23
 return mesh
}
// Projection is also used for hit testing, DOM selection controls and damage overlays.
function framing(board,w,h,spin,zoom,tilt){
 const mobile=w<565||h>w*1.12,portrait=h>w*1.073
 const theta=(portrait?-1.69:-.195)+spin
 const phi=clamp((portrait?.949:h<510?.875:.846)-.07*abs(spin)+tilt,.56,1.24)
 const co=cos(theta),si=sin(theta),ct=cos(phi),st=sin(phi)
 const a=w*.5,upper=h<490?54:h<620?63:mobile?88:82,lower=h<490?58:h<620?78:mobile?128:106
 const b=(h+upper-lower)*.5
 const spanX=[],spanY=[]
 const mark=(x,z,y,rx=.47)=>{
  let u=x*co-z*si,v=y*ct-(x*si+z*co)*st
  spanX.push(u-rx,u+rx);spanY.push(v-rx,v+rx)
 }
 for(let r of board.routes){for(let e of r.nodes)mark(e.x,e.z,.22,.57);const p=r.nodes[0];mark(p.x,p.z,1.82,.78)}
 for(let p of board.sites){mark(p.x,p.z,0,.69);mark(p.x,p.z,1.55,.55)}
 mark(board.end.x,board.end.z,3.76,.5);mark(board.end.x,board.end.z,1,1.53)
 const x=(min(...spanX)+max(...spanX))*.5,y=(min(...spanY)+max(...spanY))*.5
 const scale=zoom*min((w-(mobile?14:50))/(max(...spanX)-min(...spanX)),(h-upper-lower)/(max(...spanY)-min(...spanY)))
 const screen=(X,Y,Z)=>[a+scale*(X*co-Z*si-x), b-scale*(Y*ct-(X*si+Z*co)*st-y)]
 const ground=(u,v,h=0)=>{
  const dx=(u-a)/scale+x,dz=(h*ct-y+(v-b)/scale)/st
  return {x:dx*co+dz*si,z:-dx*si+dz*co}
 }
 const eye=[si*ct*42,st*42,co*ct*42]
 return {screen,ground,eye,scale,ct,st,theta,left:x-a/scale,right:x+(w-a)/scale,top:y+b/scale,bottom:y-(h-b)/scale}
}
function makeRenderer(canvas){
 try{
  return new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 }catch{return null}
}
const hues={bow:'#fff3a5',frost:'#b8feff',fire:'#ffc372',storm:'#beefff',empty:'#ffd585',shift:'#96ffdf',leak:'#ff836f',drop:'#ffee94',heal:'#9bffe3'}
const soft=matchMedia('(prefers-reduced-motion: reduce)').matches
export function makeWorld(host,s,actions){
 const base=document.createElement('canvas'),top=document.createElement('canvas'),tokens=document.createElement('div')
 base.className='wd-scene';top.className='wd-fx';tokens.className='wd-pads'
 base.setAttribute('aria-label','山门阵地，按住空白区域左右拖动可转动镜头')
 top.setAttribute('aria-hidden','true')
 host.append(base,top,tokens)
 const c=top.getContext('2d'),board=boards[s.map],p=palette(s.map)
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-10,10,6,-6,.1,96)
 const renderer=makeRenderer(base),geo=new Map(),staticMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),baseMat=staticMat.clone()
 const bank=landscape(board),surface=staticMat.clone(),stage=new T.Mesh(bank.geometry,surface)
 surface.map=wash(bank,board)
 const trees=canopy(bank,s.map);scene.add(trees.mesh)
 stage.castShadow=true;stage.receiveShadow=true
 const water=sea(p)
 const hemi=new T.HemisphereLight(s.map===1?0xffede5:s.map===2?0xd6dcff:0xfffdf8,s.map===2?0x7384d8:0x99c4bc,s.map===2?1.4:1.71)
 const sun=new T.DirectionalLight(s.map===1?0xffdfaa:s.map===2?0xc2ddff:0xfff1d4,s.map===2?1.9:2.28)
 sun.position.set(-7,11,3.6)
 sun.castShadow=true;sun.shadow.bias=-.00023;sun.shadow.normalBias=.026
 sun.shadow.mapSize.set(1536,1536)
 Object.assign(sun.shadow.camera,{near:.1,far:36,top:11,bottom:-11,left:-12,right:12})
 sun.shadow.camera.updateProjectionMatrix()
 const bounce=new T.DirectionalLight(s.map===2?0x74acff:0x9fdefb,.41)
 bounce.position.set(4,3,-9)
 scene.add(water,sun,bounce,hemi,stage)
 scene.background=new T.Color(p.sea1)
 let fallback=null
 if(renderer){
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 }else{
  fallback=new FlatView(host,p,bank,base,trees.texture.image)
 }
 function model(id,create){
  if(!geo.has(id))geo.set(id,create())
  return geo.get(id)
 }
 const enemyMap=new Map(),towerMap=[],fx=[],pending=new Set()
 let w,h,dpr,view,t=0,spin=0,zoom=1,tilt=0,lastFrame=-99,shake=0,aim=false,selected=-1,hover=-1,aimPoint=null,drag=null,disposed=false,paused=false
 const pads=board.sites.map((site,i)=>{
  const pad=document.createElement('button')
  pad.className='wd-slot'
  pad.dataset.site=i
  pad.innerHTML='<i></i><b></b><em>'+(i+1)+'</em>'
  tokens.append(pad)
  return pad
 })
 const screen=(...v)=>view.screen(...v)
 function placeButtons(force=false){
  const dim=clamp(view.scale*1.19,34,57)
  host.style.setProperty('--slot-size',dim+'px')
  for(let [i,pad] of pads.entries()){
   let b=s.towers[i],site=board.sites[i]
   const [x,y]=screen(site.x,b ? .88 : .232,site.z)
   pad.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-50%)'
   if(force){
    pad.setAttribute('aria-label','阵位 '+(i+1)+(b?' '+towers[b.kind].name+' '+b.tier+'阶':' 空地'))
    pad.classList.toggle('wd-on',!!b)
    pad.classList.toggle('wd-picked',i===selected)
    pad.querySelector('b').textContent=b?['','Ⅰ','Ⅱ','Ⅲ'][b.tier]:''
   }
  }
 }
 function fit(){
  view=framing(board,w,h,spin,zoom,tilt)
  cam.position.set(...view.eye);cam.lookAt(0,0,0)
  Object.assign(cam,{left:view.left,right:view.right,top:view.top,bottom:view.bottom})
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  placeButtons()
  if(fallback)fallback.invalidate()
  lastFrame=-99
 }
 function resize(){
  w=max(220,host.clientWidth||innerWidth);h=max(280,host.clientHeight||innerHeight)
  dpr=min(devicePixelRatio||1,1.75,Math.sqrt(1900000/w/h))
  if(renderer){renderer.setPixelRatio(dpr);renderer.setSize(w,h,false)}
  if(fallback)fallback.size(w,h,dpr)
  top.width=w*dpr;top.height=h*dpr;c.setTransform(dpr,0,0,dpr,0,0)
  fit();actions.refit?.()
 }
 function sync(){
  for(let [i,site] of board.sites.entries()){
   const b=s.towers[i],stamp=b?b.kind+b.tier+'-'+b.branch:''
   let old=towerMap[i]
   if(old?.stamp===stamp||!old&&!stamp)continue
   if(old)scene.remove(old.base,old.head)
   if(b){
    const [fixed,moving]=model(stamp,()=>arsenal(b.kind,b.tier,b.branch))
    const base=new T.Mesh(fixed,staticMat),head=new T.Mesh(moving,baseMat)
    base.position.set(site.x,.23,site.z);head.position.copy(base.position)
    base.castShadow=true;base.receiveShadow=true
    scene.add(base,head);towerMap[i]={base,head,stamp,anim:0}
   }else towerMap[i]=null
   if(renderer)renderer.shadowMap.needsUpdate=true
   if(fallback)fallback.invalidate()
  }
  placeButtons(true)
  lastFrame=-99
 }
 function mark(i,casting=false,preview=null){
  selected=i;aim=casting;hover=-1;aimPoint=null;lastFrame=-99
  if(preview)hover=preview
  tokens.classList.toggle('wd-aim',aim);base.classList.toggle('wd-aim',aim)
  placeButtons(true)
 }
 function event(a){
  if(a.kind==='settle')return
  if(a.kind==='leak')shake=soft?0:1
  if(a.kind==='bow'&&towerMap[a.i])towerMap[a.i].anim=.14
  if(soft&&a.kind==='spawn')return
  const seed=a.e?.id||0
  fx.push({...a,seed,life:0,limit:({bow:.17,frost:.51,fire:.46,drop:.65,leak:.84,heal:.55,spawn:.5,storm:.71,empty:.57,shift:.77,build:.64})[a.kind]||.5})
  if(fx.length>84)fx.splice(0,fx.length-84)
  lastFrame=-99
 }
 function setEnemies(){
  pending.clear()
  for(const e of s.foes)if(e.hp>0){
   pending.add(e.id)
   let obj=enemyMap.get(e.id)
   if(!obj){
    const g=new T.Group(),m=baseMat.clone()
    g.name=e.kind
    const pieces=model(e.kind,()=>creature(e.kind)).map(shape=>shape?new T.Mesh(shape,m):null)
    for(let o of pieces)if(o)g.add(o)
    if(pieces[3])pieces[3].position.z=e.kind==='dragon'?-.08:-.26
    obj={g,m,pieces}
    enemyMap.set(e.id,obj);scene.add(g)
   }
   const {g,m,pieces}=obj,h=e.kind==='dragon'?1.43:e.kind==='ray'?1.12:1
   const beat=soft?0:t*(e.kind==='dragon'?4:8)+e.id
   g.position.set(e.x,(e.kind==='crab'?.3:e.kind==='dragon'?.63:.405)+.055*sin(beat),e.z)
   g.rotation.set(.052*cos(beat),e.dir,soft?0:.095*sin(beat*.5),'YXZ')
   g.scale.setScalar(h)
   pieces[1].rotation.z=sin(beat)*.396;pieces[2].rotation.z=-sin(beat)*.396
   if(pieces[3])pieces[3].rotation.y=.367*cos(beat)
   m.emissive.setHex(e.glint>0?0xa14d2a:e.burn>0?0x95350f:e.chill>0?0x117e99:0x0d0b13)
  }
  for(let [id,v] of enemyMap)if(!pending.has(id)){scene.remove(v.g);v.m.dispose();enemyMap.delete(id)}
 }
 function glow(x,y,r,color,a=1){
  if(r<=0||a<=0)return
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(.42,color+'66');g.addColorStop(1,color+'00')
  const alpha=c.globalAlpha;c.globalAlpha=alpha*min(a,1)
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=alpha
 }
 function oval(x,y,r,color,fill=false,weight=1){
  if(r<=0)return
  c.beginPath();c.ellipse(x,y,r,r*view.st,0,0,TAU)
  if(fill){c.fillStyle=color;c.fill()}
  else{c.strokeStyle=color;c.lineWidth=weight;c.stroke()}
 }
 function line(pts,col,r){
  c.beginPath();c.moveTo(...pts[0]);for(let j=1;j<pts.length;j++)c.lineTo(...pts[j])
  c.strokeStyle=col;c.lineWidth=r;c.stroke()
 }
 function hint(x,y,r,color){
  oval(x,y,r,color+'21',true);oval(x,y,r,color,false,1.6)
  c.setLineDash([8,6]);c.lineDashOffset=soft?0:t*14
  oval(x,y,r-4,color+'b3');c.setLineDash([])
 }
 function info(x,y,txt,ink,scale=13){
  c.font='700 '+scale+'px system-ui,sans-serif';c.textAlign='center'
  c.lineWidth=2.66;c.strokeStyle='#18252fd9';c.strokeText(txt,x,y)
  c.fillStyle=ink;c.fillText(txt,x,y)
 }
 function rings(){
  const k=view.scale
  if(selected>=0){
   const p=board.sites[selected],b=s.towers[selected]
   if(p){
    const a=b||{kind:hover===-1?'bow':hover,tier:1,branch:-1}
    const r=profile(s,selected,a).r
    hint(...screen(p.x,.12,p.z),r*k,hues[a.kind]||'#ffd780')
   }
  }
  if(aim){
   const target=aimPoint?view.ground(...aimPoint,.36):null
   let covered=false
   for(const e of s.foes)if(e.hp>0){
    const onTarget=target&&hypot(e.x-target.x,e.z-target.z)<=radius(s)
    if(onTarget)covered=true
    const xy=screen(e.x,.32,e.z)
    const pulse=soft?0:.06*sin(t*4)
    const r=max(12,k*((e.kind==='dragon'?.85:.56)+pulse))
    const color=onTarget?'#fff1a1':'#a9fbff'
    oval(...xy,r,'#08273a8c',false,4)
    oval(...xy,r,color,false,2)
    glow(...xy,r*.94,color,onTarget?.57:.27)
   }
   if(aimPoint)hint(...aimPoint,radius(s)*k,covered?'#c8f7ff':'#ffc877')
  }
 }
 function rails(){
  const k=view.scale
  const dual=twinWave(s,s.wave+(s.phase==='ready'?1:0))
  for(let [lane,path] of board.routes.entries()){
   const ink=lane?'#a5f6ff':'#ffdb73'
   if(dual){
    const pts=path.nodes.filter((p,i)=>i%3===0&&p.d>3.4&&p.d<path.length-2.61).map(p=>screen(p.x,.083,p.z))
    line(pts,lane?'#0f85b583':'#94571788',max(3,k*.22))
    line(pts,ink+'c2',max(1.5,k*.087))
    if(s.phase==='ready'){
     const p=path.point(7.91),[x,y]=screen(p.x,.55,p.z)
     info(x,y,lane?'后至':'先行',ink,k>30?15:12)
    }
   }
   const start=soft?1:t*1.16%3.6
   for(let i=start;i<path.length-.2;i+=3.6){
    const p=path.point(i),a=p.dir
    const pt=(d,e)=>screen(p.x+sin(a)*d+cos(a)*e,.088,p.z+cos(a)*d-sin(a)*e)
    const pts=[pt(-.108,-.116),pt(.086,0),pt(-.108,.116)]
    line(pts,'#62362458',max(2,k*.097));line(pts,dual?ink:'#fff9d6d9',max(1,k*.046))
   }
  }
  for(let {x,y,z} of bank.lights){
   const [u,v]=screen(x,y,z)
   glow(u,v,k*(s.map===2?.67:.366),'#ffd680',(s.map===2?.79:.49)+.13*sin(t*2+x))
  }
  let {x,z}=board.end
  for(let side of [-1,1])for(let j=0;j<3;j++){
   let size=1.18-j*.33,door=screen(x+side*size*.58,.841+j*.95,z+size*.58)
   glow(...door,k*(s.map===2?.51:.3),'#ffd571',s.map===2?.82:.38)
  }
  glow(...screen(x,3.95,z),k*.45,'#ffe593',.85)
  for(let [i,b] of s.towers.entries())if(b){
   const loc=board.sites[i],h=b.kind==='frost'?2.0:b.kind==='fire'?1.475:1.35
   if(b.kind!=='bow')glow(...screen(loc.x,h+.14*(b.tier-1),loc.z),k*.49,hues[b.kind],.72)
   const linked=profile(s,i)?.haste
   if(linked)oval(...screen(loc.x,.27,loc.z),k*.754,'#8afff4ac',false,1.63)
  }
 }
 function bars(){
  const k=view.scale
  for(let e of s.foes)if(e.hp>0){
   const boss=e.kind==='dragon',r=clamp(k*(boss?1.27:.62),boss?32:17,boss?68:36)
   const [x,y]=screen(e.x,boss?1.51:.9,e.z)
   const [u,v]=screen(e.x,.067,e.z)
   oval(u,v,k*(boss?.59:.301),'#082d4140',true)
   if(e.chill>0)oval(u,v,k*.419,'#8be7ffee',false,1.68)
   if(e.stun>0)glow(x+2,y-3,10,'#fffda5',.7)
   c.fillStyle='#1b2839da';c.fillRect(x-r*.5-1,y-1,r+2,boss?7:5)
   c.fillStyle=boss?twinWave(s)&&e.route?'#8ce8ff':'#ffd965':e.chill>0?'#8efffa':'#fd8265';c.fillRect(x-r*.5,y,r*e.hp/e.max,boss?5:3)
  }
 }
 function effects(dt){
  const k=view.scale
  for(let j=fx.length-1;j>=0;j--){
   const f=fx[j],u=(f.life+=dt)/f.limit,kind=f.kind
   if(u>=1){fx.splice(j,1);continue}
   const color=hues[kind]||'#fff7b8',z=1-u
   c.globalAlpha=z**.56
   const e=f.e||f.p||f,[x,y]=screen(e.x,.5,e.z)
   if(kind==='bow'||kind==='fire'){
    const [a,b]=screen(f.p.x,1.5,f.p.z)
    let v=kind==='bow'?u:min(1,u*2.7),px=a+(x-a)*v,py=b+(y-b)*v-4*v*(1-v)*k*(kind==='fire'?.96:.205)
    line([[a,b],[px,py]],color+'88',1.19)
    line([[a*.23+px*.77,b*.23+py*.77],[px,py]],color,kind==='fire'?4.5:2.6)
    glow(px,py,kind==='fire'?15:8,color)
    if(kind==='bow'||v<1)continue
   }
   if(kind==='shift'&&!soft){
    const [a,b]=screen(f.p.x,.64,f.p.z)
    const arc=v=>[a+(x-a)*v,b+(y-b)*v-6*v*(1-v)*k]
    for(let j=0;j<6;j++){
     const v=clamp(u*1.37-j*.04,0,1)
     line([arc(v),arc(max(0,v-.04))],color+'cc',3.4-j*.41)
    }
    glow(...arc(min(1,u*1.37)),k*.5,color)
   }
   if(kind==='storm'){
    let points=[[x-33,y-k*4]]
    for(let j=7;j>0;j--)points.push([x+sin(j*2.47+Math.floor(u*12))*(j+7),y-j*k*.49])
    points.push([x,y])
    if(u<.63){line(points,'#72baff63',13);line(points,'#d6ffffed',3.5)}
   }
   if(kind==='empty'){
    info(x,y-8-16*u,'未命中',color)
    oval(x,y,k*f.r*(.46+.52*u),color,false,2)
    continue
   }
   if(kind==='drop'||kind==='leak'){
    if(!soft&&(!fx[j+1]||kind==='leak'||fx[j+1].kind!=='drop'))info(x,y-12-22*u,kind==='drop'?'+'+f.gold:'−'+({crab:2,dragon:6}[f.e.kind]||1),color,kind==='drop'?12:17)
   }
   if(kind==='heal'){info(x,y-11-19*u,'愈',color);continue}
   const r=(f.r||.61)*k*(1-z**3)
   oval(x,y+r*.09,r,color,false,2.3*z)
   if(f.linked)oval(x,y+r*.09,r*.76,'#d8ffff',false,2.9*z)
   glow(x,y,min(k*.91,r*1.4),color,.73*z)
   if(soft||kind==='spawn')continue
   for(let i=0;i<13;i++){
    let angle=TAU*i/13+f.seed,d=r*(.58+.36*sin(i*38)),vx=cos(angle),vy=sin(angle)
    let xx=x+d*vx,yy=y+d*vy*view.st-1.5*k*u*z
    line([[xx,yy],[xx+(1-u)*vx*6,yy+(1-u)*vy*6]],i%2?color:'#ffffff',1.5)
   }
  }
  c.globalAlpha=1
 }
 function air(){
  if(soft)return
  const m=s.map
  // Flurries of blossoms, drifting maple leaves and moonlit fireflies.
  if(m===2)for(let i=0;i<30;i++){
   let x=w*((i*.334716+t*.012)%1),y=.07*h+h*((i*.75106+.071)%1)*.8
   glow(x+6*sin(i+t),y+9*cos(i+t),4.1+1.65*cos(i+t*1.4),'#c0fdff',.49+.28*sin(i*2+t))
  }
  c.fillStyle=s.map===0?'#ffd8ddbb':s.map===1?'#ffc575af':'#cbfdffcc'
  for(let i=0;i<48;i++){
   let x=((i*.4829+t*.017)%1)*w,y=((i*.2287+t*.05)%1)*h
   c.beginPath();c.ellipse(x+21*sin(t*.59+i),y,1.95,1.08,t+i,0,TAU);c.fill()
  }
 }
 function render(dt,now=t){
  if(disposed)return
  t+=dt
  water.material.uniforms.clock.value=soft?0:t
  trees.mesh.material.uniforms.sway.value=soft?0:t*1.26
  const needsDraw=s.phase==='run'&&!paused||now-lastFrame>.052||drag||shake>.05&&!paused
  if(!needsDraw)return
  const dtEffect=lastFrame<0?dt:min(.16,max(dt,now-lastFrame))
  lastFrame=now
  for(let [i,b] of towerMap.entries())if(b){
   const v=s.towers[i],obj=b.head
   b.anim=max(0,b.anim-dt)
   obj.rotation.y=v.kind==='bow'?v.facing:v.kind==='fire'?t*1.4:0
   if(!soft){
    if(v.kind==='fire')obj.position.y=.22+sin(t*6.77+i)*.038
    if(v.kind==='frost')obj.position.y=.225+sin(t*3+i)*.044
    if(v.kind==='bow')obj.position.y=.23+sin(b.anim*22)*.075
   }
  }
  setEnemies()
  if(renderer)renderer.render(scene,cam)
  else fallback.render(view,towerMap,enemyMap)
  c.clearRect(0,0,w,h);c.lineJoin='round';c.lineCap='round'
  rails();rings();bars();effects(dtEffect);air()
  if(shake>0){
   const r=shake*4.2
   host.style.transform='translate('+cos(t*71)*r+'px,'+sin(t*49)*r+'px)'
   shake=max(0,shake-dt*3.1)
   if(!shake)host.style.transform=''
  }
 }
 const pos=e=>{let rect=host.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top]}
 base.onpointerdown=e=>{
  if(paused){if(selected>=0)actions.select(-1);return}
  const [x,y]=pos(e)
  drag={x,y,spin,tilt,moved:false}
  if(aim)aimPoint=[x,y]
  base.setPointerCapture(e.pointerId)
 }
 base.onpointermove=e=>{
  const [x,y]=pos(e)
  if(aim){aimPoint=[x,y];return}
  if(!drag)return
  if((drag.moved||hypot(x-drag.x,y-drag.y)>6)&&!fallback){
   drag.moved=true
   spin=clamp(drag.spin+(x-drag.x)*.004,-.77,.77)
   tilt=clamp(drag.tilt+(y-drag.y)*.003,-.35,.38)
   fit()
  }
 }
 base.onpointerup=e=>{
  if(!drag)return
  if(!drag.moved&&!paused){
   const [x,y]=pos(e)
   if(aim)actions.cast(view.ground(x,y,.36))
   else actions.select(-1)
  }
  drag=null
 }
 base.onpointercancel=()=>{drag=null}
 base.ondblclick=()=>{if(!aim){spin=0;zoom=1;tilt=0;fit()}}
 base.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!disposed)actions.pause?.()})
 base.addEventListener('webglcontextrestored',()=>{if(renderer)renderer.shadowMap.needsUpdate=true})
 const observer=new ResizeObserver(resize)
 resize();sync();observer.observe(host)
 return {
  render,mark,sync,event,projection(){return {theta:view.theta,st:view.st}},aimAt(p){aimPoint=screen(p.x,.3,p.z)},locate:(p,h=0)=>screen(p.x,h,p.z),
  changeAngle(dx){spin=clamp(spin+dx,-.71,.71);fit()},
  center(){spin=0;zoom=1;tilt=0;fit()},freeze(b){paused=b;lastFrame=-99;if(b){shake=0;drag=null;host.style.transform=''}},
  fallback:!!fallback,
  cleanup(){
   disposed=true;observer.disconnect()
   for(let [,v] of enemyMap)v.m.dispose()
   for(let m of geo.values())for(let g of m)g?.dispose()
   trees.dispose();surface.map.dispose();surface.dispose();bank.geometry.dispose();water.geometry.dispose();water.material.dispose();baseMat.dispose();staticMat.dispose()
   sun.shadow.dispose();renderer?.dispose();renderer?.forceContextLoss()
   host.style.transform='';host.replaceChildren()
  }
 }
}

