// Objects are authored in world space. Every brush, cup and flower is
// actual geometry. Opaque static parts are fused by finish before rendering.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {seeded} from './desk-rules.js'
import {grain,surface} from './desk-paper.js'

const PI=Math.PI,TAU=2*PI,{sin,cos}=Math
const V=(x,y,z)=>new T.Vector3(x,y,z)
export function materials(){
 const memo=new Map(),owned=new Set()
 function use(o){owned.add(o);return o}
 const cache=(id,fn)=>{if(!memo.has(id))memo.set(id,use(fn()));return memo.get(id)}
 const shiny=(color,kind='matte')=>cache(color+kind,()=>{
  const gloss=kind==='metal',jade=kind==='jade'
  if(kind==='emit')return new T.MeshBasicMaterial({color})
  return new T.MeshPhongMaterial({color,shininess:gloss?42:jade?32:6,specular:gloss?0xe7d5ad:jade?0x68696a:0x15100e,side:T.DoubleSide})
 })
 function texture(id,canvas){
  return cache('texture'+id,()=>{
   const t=new T.CanvasTexture(canvas)
   t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
  })
 }
 function map(id,canvas,lit=true){
  return cache('img'+id,()=>{
   const tex=texture(id,canvas())
   return lit?new T.MeshPhongMaterial({map:tex,shininess:14,specular:0x171312}):new T.MeshBasicMaterial({map:tex})
  })
 }
 function object(parent,g,m,x,y,z,shadow=true){
  const o=new T.Mesh(g,typeof m==='string'?shiny(m):m)
  use(g);o.position.set(x,y,z)
  o.castShadow=o.receiveShadow=shadow
  parent.add(o);return o
 }
 function release(o){
  if(o?.dispose){o.dispose();owned.delete(o)}
 }
 function dispose(){
  for(let o of owned)o.dispose()
  memo.clear();owned.clear()
 }
 function combine(root){
  root.updateMatrixWorld(true)
  const buckets=new Map(),inverse=root.matrixWorld.clone().invert()
  root.traverse(obj=>{
   if(!obj.isMesh||obj.material.transparent||obj.material.map)return
   const m=obj.material
   if(!buckets.has(m))buckets.set(m,[])
   buckets.get(m).push(obj)
  })
  for(let [m,list] of buckets){
   if(list.length<2)continue
   const parts=list.map(o=>{
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld))
    g.deleteAttribute('uv')
    o.removeFromParent();release(o.geometry)
    return g
   })
   object(root,mergeGeometries(parts,false),m,0,0,0)
   for(let g of parts)g.dispose()
  }
 }
 return {cache,shiny,texture,map,object,dispose,use,combine,release}
}

function pond(scene,t,id){
 const shade=new T.ShaderMaterial({
  uniforms:{time:{value:0},night:{value:id==='math'?1:id==='shu'?.38:0}},
  vertexShader:`varying vec2 p;
  void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`
  varying vec2 p;uniform float time;uniform float night;
  float lamp(vec2 delta){
   delta.y*=.68;
   float r=length(delta);
   float pulse=.87+.12*cos(r*22.-time*2.24+delta.y*4.);
   return pulse*pulse*exp(-r*1.93);
  }
  void main(){
   vec2 q=p+vec2(sin(p.y*1.4+.34*time)+sin(p.x*2.5+.42*time),sin(p.x*.8-.4*time)+cos(p.y*1.5+.6*time))*.18;
   float bands=sin(q.x*1.56-q.y+time*.17)*.5+sin(q.y*.89+q.x*.36)*.5;
   float a=0.58+.23*bands+.12*sin(q.x*.55+q.y*.38);
   vec3 clear=mix(vec3(.005,.054,.091),vec3(.041,.414,.362),a);
   vec3 dark=mix(vec3(.003,.012,.037),vec3(.014,.14,.23),a);
   vec3 c=mix(clear,dark,night);
   float l=sin(q.x*3.85+cos(q.y*4.2)+.83*time)+sin(q.y*6.4-.78*time)+sin(q.y*3.3+q.x*2.7+.8*time);
   float d=length(max(abs(p)-vec2(7.88,5.),vec2(0.)));
   c+=(.05+.085*sin(.54*time+p.x))*vec3(.4,1.,1.)*pow(abs(l)*.332,4.);
   c+=vec3(.45,.82,.81)*.2*pow(1.-abs(sin(l*.93)),9.);
   c*=smoothstep(0.,.85,d)*.72+.28;
   c+=vec3(.1,.66,.68)*(.33+.26*sin(.77*time))*.3*pow(max(0.,cos(d*10.-time*1.3)),18.)*exp(-d*.94);
   c+=(1.08*lamp(q-vec2(.173,7.06))+lamp(q+vec2(3.,6.84)))*vec3(1.,.55,.13);
   c*=clamp(1.48-.039*length(p),.22,1.);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 })
 t.use(shade)
 const sea=t.object(scene,new T.PlaneGeometry(138,138),shade,0,-1.11,0,false)
 sea.rotation.x=-PI/2
 return shade
}

export function garden(scene,t,id){
 const rnd=seeded(id==='math'?3537:1439)
 const group=(parent,x=0,y=0,z=0)=>{
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
 }
 const earth=group(scene),water=pond(scene,t,id)
 const {shiny:S,object:M}=t
 const bronze=S('#bf8743','metal'),gold=S('#e8c06d','metal'),brass=S('#967243','metal'),lacquer=S('#512917','jade')
 const white=S('#f8ebcf','jade'),celadon=S('#a9d5bd','jade'),blue=S('#2f6478','jade'),sapphire=S('#123348','jade')
 const ink=S('#111728','jade'),warm=S('#ffcf75','emit'),jade=S('#51ac96','jade'),verm=S('#b5422b','jade')
 const dark=id==='math'
 const sand=S('#eed9a7'),bark=S('#5f3925'),blossom=S(dark?'#dee7fc':'#ffbbbe'),petal=S(dark?'#acb4f5':'#ee7586')
 const moss=S('#194d3b'),leaf=S('#388763')
 function drum(g,x,y,z,rt,rb,h,mat,s=24){
  return M(g,new T.CylinderGeometry(rt,rb,h,s),mat,x,y,z)
 }
 function ell(g,x,y,z,a,b,c,mat,seg=12){
  const o=M(g,new T.SphereGeometry(1,seg,Math.ceil(seg*.62)),mat,x,y,z)
  o.scale.set(a,b,c);return o
 }
 function ring(g,x,y,z,r,w,mat,seg=32){
  const o=M(g,new T.TorusGeometry(r,w,6,seg),mat,x,y,z);o.rotation.x=PI/2;return o
 }
 function slab(g,x,y,z,a,h,d,mat,bevel=0){
  return M(g,bevel?new RoundedBoxGeometry(a,h,d,2,bevel):new T.BoxGeometry(a,h,d),mat,x,y,z)
 }
 function revolved(g,x,y,z,profile,material){
  return M(g,new T.LatheGeometry(profile.map(([u,v])=>new T.Vector2(u,v)),32),material,x,y,z)
 }
 function curve(g,pts,r,mat,count=12){
  return M(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),count,r,7,false),mat,0,0,0)
 }
 function rod(g,p,q,r,s,mat,sides=10){
  const a=V(...p),b=V(...q),o=drum(g,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,s,r,a.distanceTo(b),mat,sides)
  o.quaternion.setFromUnitVectors(V(0,1,0),b.sub(a).normalize());return o
 }
 const surfaceLight=(color,scale,x,y,z,parent=scene)=>{
  const mat=t.cache('glow'+color,()=>{
   const c=surface(128),a=c.createRadialGradient(64,64,0,64,64,64)
   a.addColorStop(0,'#ffffff');a.addColorStop(.24,'#ffffff89');a.addColorStop(1,'#ffffff00')
   c.fillStyle=a;c.fillRect(0,0,128,128)
   return new T.SpriteMaterial({map:t.texture('spot',c.canvas),color,transparent:true,blending:T.AdditiveBlending,opacity:.54,depthWrite:false})
  })
  const spr=new T.Sprite(mat);spr.scale.setScalar(scale);spr.position.set(x,y,z);parent.add(spr);return spr
 }
 // Deep lacquer table and inset removable board.
 slab(earth,0,-.86,0,16.1,.77,10.32,lacquer,.12)
 slab(earth,0,-.82,0,16.26,.08,10.46,bronze,.03)
 slab(earth,0,-.55,0,16.48,.27,10.64,lacquer,.12)
 slab(earth,0,-.449,0,16.45,.062,10.59,gold,.03)
 slab(earth,0,-.379,0,16.49,.142,10.62,t.map('table',()=>grain(dark?'ebony':'walnut',1024)),.06)
 slab(earth,0,-.25,0,9.64,.15,9.64,sapphire,.06)
 slab(earth,0,-.185,0,9.65,.05,9.65,bronze,.018)
 slab(earth,0,-.08,0,9.57,.176,9.57,lacquer,.08)
 for(let k=0;k<4;k++){
  const rail=group(earth);rail.rotation.y=k*PI/2
  slab(rail,0,.005,-4.693,9.462,.047,.092,bronze,.018)
  slab(rail,0,.02,-4.684,9.462,.025,.016,gold,.006)
  for(let sign of [-1,1]){
   slab(rail,sign*4.56,.015,-4.716,.336,.055,.075,gold,.016)
   ell(rail,sign*4.69,.034,-4.69,.059,.025,.059,warm)
  }
 }
 for(let u of [-1,1]){
  slab(earth,8.071*u,-.301,0,.031,.025,10.34,bronze)
  slab(earth,0,-.301,5.165*u,16.13,.025,.029,bronze)
  for(let z of [-1,1])for(let k=0;k<3;k++){
   const x=u*(7.94-k*.09),y=z*(5.025-k*.09)
   slab(earth,x,-.29,y-z*.34,.03,.02,.71,gold)
   slab(earth,x-u*.34,-.29,y,.71,.02,.03,gold)
  }
 }
 // A pouring pot, a tea tray and two translucent celadon cups.
 const tea=group(earth,-6.536,-.302,-1.95);tea.rotation.y=-.363
 slab(tea,0,.043,0,2.35,.094,3.29,ink,.04)
 for(let k=0;k<19;k++)slab(tea,0,.112,-1.51+k*.167,2.28,.072,.14,lacquer,.027)
 const pot=group(tea,0,.159,-.42)
 revolved(pot,0,0,0,[[0,0],[.48,0],[.48,.087],[.682,.23],[.752,.52],[.661,.79],[.43,.91],[.412,.96],[0,.94]],celadon)
 for(let [r,y] of [[.48,.08],[.74,.57],[.43,.93],[.41,1]])ring(pot,0,y,0,r,.024,brass)
 ell(pot,0,.978,0,.415,.103,.415,white,24)
 drum(pot,0,1.11,0,.128,.086,.12,bronze);ell(pot,0,1.182,0,.14,.053,.14,jade)
 curve(pot,[[-.56,.32,0],[-.915,.275,0],[-1.065,.67,0],[-.913,.948,0],[-.388,.743,0]],.091,blue)
 curve(pot,[[.56,.49,0],[.95,.647,0],[1.135,.956,0],[1.26,1.04,0]],.111,white)
 rod(pot,[.635,.51,0],[.935,.64,0],.229,.145,celadon)
 ell(pot,1.28,1.061,0,.086,.041,.1,sapphire)
 function cup(x,z){
  const g=group(tea,x,.15,z)
  revolved(g,0,0,0,[[0,.05],[.3,.05],[.434,.12],[.451,.1],[.32,0],[0,0]],sapphire)
  ring(g,0,.119,0,.441,.016,gold)
  revolved(g,0,.045,0,[[0,0],[.151,0],[.144,.044],[.252,.097],[.315,.27],[.328,.354],[.301,.35],[.266,.231],[.12,.09]],white)
  ring(g,0,.407,0,.32,.015,bronze);ring(g,0,.329,0,.305,.019,celadon)
  drum(g,0,.342,0,.293,.28,.023,S('#b55a17','jade'))
  for(let i=0;i<3;i++)ell(g,.123-.08*i,.357,-.076+.06*i,.024,.014,.061,moss,8).rotation.y=i
 }
 cup(-.55,1);cup(.532,.86)
 // Incense burner and astrolabe.
 const furnace=group(earth,6.41,-.29,-2.85)
 furnace.rotation.y=-.21
 drum(furnace,0,.082,0,.997,1.017,.16,lacquer,8)
 drum(furnace,0,.173,0,.973,.975,.025,gold,8)
 drum(furnace,0,.218,0,.946,.946,.086,blue,8)
 for(let j=0;j<3;j++){
  const leg=group(furnace);leg.rotation.y=j*TAU/3
  rod(leg,[.635,.24,0],[.474,.587,0],.076,.138,brass,8)
  ell(leg,.635,.245,0,.091,.046,.094,gold)
 }
 revolved(furnace,0,0,0,[[0,.485],[.443,.472],[.683,.516],[.812,.78],[.784,.935],[.63,1.065],[0,1.08]],sapphire)
 for(let [r,y] of [[.684,.523],[.782,.945],[.74,.99],[.65,1.074]])ring(furnace,0,y,0,r,.027,bronze)
 for(let k=0;k<18;k++){
  const t=TAU*k/18;ell(furnace,.808*cos(t),.76,.808*sin(t),.04,.067,.04,bronze,8)
 }
 for(let d of [-1,1])curve(furnace,[[d*.621,1.036,0],[d*.89,1.21,0],[d*1.042,1.114,0],[d*.859,.801,0],[d*.762,.807,0]],.044,bronze)
 let arm
 if(!dark){
  ell(furnace,0,1.065,0,.645,.208,.645,brass,18)
  for(let k=0;k<14;k++){
   const u=TAU*k/14
   ell(furnace,.456*cos(u),1.214,.456*sin(u),.048,.013,.048,ink,8)
  }
  drum(furnace,0,1.315,0,.132,.171,.111,gold)
  ell(furnace,0,1.45,0,.116,.139,.116,blue)
 }else{
  arm=group(scene,6.41,1.365,-2.85)
  for(let j=0;j<4;j++){
   let o=ring(arm,0,0,0,.73+j*.06,.032,j%2===0?gold:bronze)
   o.rotation.set(.5+j*.8,.6*j,.8*j)
  }
  ell(arm,0,0,0,.251,.251,.251,warm)
  surfaceLight('#ffc477',1.87,0,0,0,arm)
 }
 // Mounted scroll with silk end caps and brush.
 const scroll=group(earth,6.458,-.274,1.931);scroll.rotation.y=.135
 slab(scroll,0,0,0,2.19,.051,3.681,celadon,.028)
 slab(scroll,0,.029,0,2.044,.039,3.325,sand,.018)
 for(let end of [-1,1]){
  rod(scroll,[-1.14,.149,end*1.78],[1.14,.149,end*1.78],.18,.18,white,22)
  for(let sx of [-1,1]){
   rod(scroll,[sx*1.143,.149,end*1.78],[sx*1.36,.149,end*1.78],.121,.148,brass)
   rod(scroll,[sx*1.263,.149,end*1.78],[sx*1.375,.149,end*1.78],.165,.165,sapphire)
  }
 }
 const slip=t.map('note',()=>{
  const c=surface(450,740)
  c.drawImage(grain('shu',512),0,0,450,740)
  c.fillStyle='#4e321f'
  c.font='bold 39px "Kaiti SC","STKaiti","Songti SC",serif';c.textAlign='center'
  const verses={
   li:['松间一局','山色入怀','落子无声','彼此相邀'],
   shu:['一纸长风','半池烟雨','落笔成山','收笔成舟'],
   math:['数星如数塔','近山遮远山','转身再望','天地忽宽']
  }[id]
  for(let [j,line] of verses.entries()){
   for(let [i,v] of Array.from(line).entries())c.fillText(v,372-j*55,100+i*52+j*48)
  }
  return c.canvas
 })
 const paper=M(scroll,new T.PlaneGeometry(2.011,3.297),slip,0,.057,0);paper.rotation.x=-PI/2
 slab(scroll,.687,.064,1.16,.24,.025,.24,verm)
 const brush=group(scroll,-.512,.184,.255);brush.rotation.y=.259
 rod(brush,[0,0,-1.51],[0,0,1.496],.074,.061,lacquer)
 for(let y of [-1.48,-1.403,1.33,1.42])rod(brush,[0,0,y-.021],[0,0,y+.022],.082,.082,gold)
 rod(brush,[0,0,1.48],[0,0,1.703],.06,.107,sapphire);rod(brush,[0,0,1.69],[0,0,2.037],.108,.014,ink)
 slab(scroll,-.612,.126,-.69,.757,.159,.2,jade,.061)
 const seal=group(earth,-5.713,-.29,1.105);seal.rotation.y=.322
 slab(seal,0,.313,0,.622,.626,.615,verm,.043);slab(seal,0,.55,0,.626,.052,.62,gold,.025)
 ell(seal,0,.689,0,.167,.228,.22,verm)
 const bowl=group(earth,-6.606,-.287,3.164)
 revolved(bowl,0,0,0,[[0,0],[.62,0],[.919,.157],[1.068,.43],[1.065,.623],[.971,.77],[.873,.783],[.88,.64],[.8,.49],[0,.36]],sapphire)
 ring(bowl,0,.776,0,.947,.029,gold);ring(bowl,0,.704,0,1.006,.021,jade)
 if(id==='shu'){
  drum(bowl,0,.621,0,.907,.907,.045,ink)
  ring(bowl,.06,.653,-.11,.58,.009,blue)
 }else{
  for(let j=0;j<26;j++){
   const u=j*2.4,r=.16*Math.sqrt(j)
   ell(bowl,r*cos(u),.794-.22*r+.221*rnd(),r*sin(u),.184,.111,.18,dark?gold:(rnd()>.48?white:ink))
  }
 }
 // Lotuses and gilded lanterns float near the platform.
 function lily(x,z,scale,isOpen){
  const g=group(earth,x,-1.042+rnd()*.06,z)
  g.scale.setScalar(scale);g.rotation.y=rnd()*TAU
  const geo=new T.CircleGeometry(1,21,.21,TAU-.41)
  const p=M(g,geo,rnd()>.53?leaf:moss,0,0,0);p.rotation.x=-PI/2
  for(let j=0;j<7;j++){
   const a=.38+j*.91
   rod(g,[0,.014,0],[.77*cos(a),.018,.77*sin(a)],.012,.004,leaf,4)
  }
  if(isOpen){
   drum(g,0,.273,0,.147,.114,.137,gold,12)
   for(let j=0;j<14;j++){
    const a=j*2.37,u=group(g);u.rotation.y=a
    ell(u,.26,.192,0,.296,.082,.125,j<8?petal:blossom,8).rotation.z=j<8?.37:.921
   }
  }
 }
 for(let i=0;i<30;i++){
  let x=(i%2?1:-1)*(8.63+rnd()*5),z=-7+rnd()*14
  lily(x,z,.35+.79*rnd(),i%4<2)
 }
 for(let i=0;i<17;i++)lily(-8+rnd()*16,(i%2?1:-1)*(6.12+rnd()*4.8),.46+.5*rnd(),i%3===0)
 for(let [x,z] of [[-9.46,-1.3],[9.865,2.01],[.173,7.17],[-3,-6.844],[8.74,-5.07],[-8.98,4.584]]){
  const g=group(earth,x,-1.03,z)
  g.rotation.y=rnd()*3
  slab(g,0,.039,0,.849,.074,.849,bronze)
  slab(g,0,.449,0,.632,.793,.632,warm)
  for(let a of [-1,1])for(let b of [-1,1])slab(g,.313*a,.459,.313*b,.042,.848,.043,lacquer)
  slab(g,0,.837,0,.774,.053,.774,brass)
  slab(g,0,.852,0,.655,.045,.655,warm)
  surfaceLight('#ffb02d',dark?2.6:1.84,x,-.43,z)
 }
 // Plum branches extend over the water and cast soft silhouettes on the wood.
 function plum(x,y,z,spin,scale,clusters=3){
  const twig=group(earth,x,y,z)
  twig.rotation.y=spin;twig.scale.setScalar(scale)
  const base=(-1-y)/scale
  const stone=S(dark?'#384956':'#526457')
  curve(twig,[[1.8,.17,-1.68],[2.061,.204,-1.98],[2.53,.012,-2.12],[2.73,base,-2.17]],.141,bark)
  ell(twig,2.77,base,-2.16,.846,.516,.685,stone,7)
  ell(twig,3.12,base+.31,-2.45,.557,.258,.521,moss,7)
  ell(twig,2.22,base+.047,-2.57,.395,.289,.284,stone,7)
  curve(twig,[[1.83,.169,-1.71],[.173,.435,-.58],[-.71,.257,.469],[-2.415,.063,.65],[-3.31,-.157,.94]],.09,bark)
  for(let j=0;j<8;j++){
   const u=j*.392,d=j%2?1:-1
   const p=[-.129-u,.35-.092*u,.72-Math.max(0,.876-u)*1.34]
   const q=[p[0]-.536-rnd()*.312,p[1]+.043+rnd()*.39,p[2]+d*(.324+rnd()*.765)]
   rod(twig,p,q,.058,.02,bark,7)
   for(let i=0;i<clusters;i++){
    const bunch=group(twig,q[0]+rnd()*.319,q[1]+rnd()*.19,q[2]+rnd()*.376)
    bunch.rotation.x=rnd()*.889-.52
    ell(bunch,.155,-.031,.19,.224,.065,.105,leaf,7).rotation.y=-.822
    for(let k=0;k<5;k++){
     const angle=k*TAU/5
     ell(bunch,.126*cos(angle),0,.126*sin(angle),.131,.063,.102,i===2?petal:blossom,7).rotation.y=-angle
    }
    ell(bunch,0,.052,0,.072,.041,.072,gold,6)
   }
  }
 }
 for(const side of [1,-1])plum(side*8.7,1.07,side*4.3,side>0?0:PI,1)
 // Extend over the deeper water that a portrait camera can see.
 plum(5.31,.008,-9.91,.184,1.14,2)
 plum(-5.38,.055,9.148,PI+.013,1.012,2)
 t.combine(earth)
 // Stereoscopic motion cues. Petals drift in front of the board and glowing
 // incense unwinds from a single fixed point.
 const floating=[]
 for(let j=0;j<26;j++)floating.push(ell(scene,0,0,0,.091,.023,.057,j%3?blossom:petal,7))
 const incense=[]
 if(!dark){
  const m=t.use(new T.MeshBasicMaterial({color:0xfff4d5,transparent:true,opacity:.09,depthWrite:false}))
  const sphere=t.use(new T.SphereGeometry(1,8,4))
  for(let i=0;i<26;i++){
   const o=M(scene,sphere,m,0,0,0,false);o.scale.setScalar(.032+.0035*i);incense.push(o)
  }
 }
 const shoal=[]
 for(let k=0;k<8;k++){
  const g=group(scene)
  ell(g,0,0,0,.197,.098,.623,k%2?sand:verm)
  ell(g,0,.086,.121,.144,.035,.216,k%2?verm:sand)
  ell(g,0,.052,-.346,.116,.048,.143,k%2?verm:sand)
  for(let u of [-1,1]){
   ell(g,.177*u,0,.096,.11,.039,.183,verm,8).rotation.y=.54*u
   ell(g,.074*u,.015,-.637,.092,.036,.205,verm,8).rotation.y=-.47*u
   ell(g,.083*u,.043,.426,.027,.023,.04,ink,6)
  }
  if(k>=5)g.scale.setScalar(k===7?.66:.898)
  t.combine(g);shoal.push(g)
 }
 return time=>{
  water.uniforms.time.value=time
  if(arm){arm.rotation.y=time*.36;arm.rotation.z=.45*sin(time*.32)}
  for(let [j,o] of floating.entries()){
   const cycle=((time*.134+j*.829)%1),a=j*85
   let x=sin(a)*9.81-.7+cycle*1.873+sin(a+time)*.5,z=cos(a*1.76)*7.74+sin(time*.83+j)*.485
   if(Math.abs(x)<4.68&&Math.abs(z)<5)x+=Math.sign(x||1)*4.725
   o.position.set(x,3.68-cycle*4.361,z);o.rotation.set(time*a*.0013,j+cycle*4.278,time*.98+j)
  }
  for(let [j,o] of incense.entries()){
   const f=(j/26+time*.341)%1
   o.position.set(6.431+sin(8*f+time)*.31*f,1.124+1.738*f,-2.797+cos(8*f+time)*.183*f)
  }
  for(let [j,g] of shoal.entries()){
   const a=j*1.71+time*.168,side=j%2?-1:1
   if(j>=5){
    const b=a+(j===5?1.28:j===6?-.741:-1.853),r=j===7?1.39:1.821
    g.position.set(6.32*sin(b),-.996,side*(7.61+r*cos(b)))
    g.rotation.y=Math.atan2(6.32*cos(b),-side*r*sin(b))+.134*sin(b*15)
    continue
   }
   g.position.set(side*(10.161+.617*j+1.59*sin(a)),-.963,7.852*cos(a))
   g.rotation.y=Math.atan2(side*1.59*cos(a),-7.852*sin(a))+.134*sin(a*14)
  }
 }
}
