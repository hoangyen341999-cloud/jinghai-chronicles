import {forestCoffer} from './treasury-field.js'
import * as T from 'three'
import {Batch} from './craft.js'
import {region,islandHeight} from './regions.js'
import {TAU,random} from './atlas.js'
import {caches,owned,made} from './relics.js'
const {sin,cos,abs,hypot,PI}=Math
const jade=0x1c474b,gold=0xe3a251,bronze=0x865033,iron=0x2b2330,red=0xc63b18
const shine=()=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const hammered=()=>new T.MeshStandardMaterial({vertexColors:true,metalness:.24,roughness:.46,side:T.DoubleSide})
const circle=(b,x,y,z,r,w,k,n=56,arc=TAU)=>b.path(Array.from({length:n+1},(_,i)=>[x+r*cos(i*arc/n),y+r*sin(i*arc/n),z]),w,k,7)
function haze(group,halo,x,y,z,r,k,opacity=.66){
 const m=new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity,color:k})
 const v=new T.Sprite(m);v.scale.setScalar(r);group.add(v);v.position.set(x,y,z);return v
}
function sparks(root,halo,count){
 const g=new T.BufferGeometry(),rand=random(708),positions=[]
 for(let i=0;i<count;i++)positions.push(rand()*TAU,rand(),rand())
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 const t={value:0},mat=new T.PointsMaterial({color:0xffb75e,map:halo,size:.21,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 mat.onBeforeCompile=s=>{
  s.uniforms.emberClock=t
  s.vertexShader='uniform float emberClock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    float a=position.x;
    float e=fract(position.y+emberClock*(.17+.27*position.z));
    float r=.14+.92*position.z+e*.33;
    float d=a+e+.3*sin(7.*e+position.x);
    vec3 transformed=vec3(cos(d)*r,1.6+e*e*4.5,-2.9+sin(d)*r);
    if(position.y<.54)transformed=vec3(cos(d)*r*6.+2.*e,1.5+e*10.,-9.+sin(d)*r*6.);
    `).replace('gl_PointSize = size;', 'gl_PointSize = size*(1.-e)*(.72+position.z);')
 }
 const points=new T.Points(g,mat)
 points.frustumCulled=false;root.add(points)
 return t
}
function caldera(scene,halo,blocks){
 const site=region('forge'),root=new T.Group(),b=new Batch(),lit=new Batch(),rand=random(602)
 root.position.set(site.x,site.y,site.z);scene.add(root)
 const ground=(x,z)=>islandHeight(x+site.x,z+site.z,site)-site.y
 const obstacle=(x,z,r,h)=>blocks.push({x:site.x+x,z:site.z+z,h:site.y+h,r})
 const black=[0x362e3b,0x584042,0x6d4645,0x211f30,0x422c30]
 // Broken hexagonal columns around the lip, with copper inclusions.
 for(let i=0;i<279;i++){
  const a=rand()*TAU,r=i<138?6+rand()*1.84:12+rand()*10
  const u=cos(a)*r,v=sin(a)*r-(i<138?9:0),y=ground(u,v)
  if(abs(u)<4.25&&v> -6||abs(u-6)<2&&abs(v-1)<2||y< -14.6)continue
  const w=.31+rand()*.79,h=.58+rand()**2*(i<138?5.9:3.14),k=black[i%black.length]
  b.pole(u,y-2.4,v,h+2.4,w*1.24,k,w,6)
  if(i%5===0){
   const tip=[u+.21,y+h+.93,v+.04]
   lit.rod([u,y+h-.2,v],tip,w*.2,0,0xff772e,5)
  }
 }
 for(let i=0;i<90;i++){
  const a=rand()*TAU,r=6+rand()*10,u=cos(a)*r,v=sin(a)*r
  if(abs(u)<3||abs(u-6)<2&&abs(v-1)<2)continue
  b.ball(u,ground(u,v)-.22,v,.4,.34+rand()*.5,.35,black[i%5],6,4)
 }
 // A sun wheel suspended behind a cast bronze tripod.
 const Z=-4.4,Y=3.15
 for(const [r,w,k] of [[3.08,.103,bronze],[2.97,.035,gold],[2.78,.027,0xff8a23],[2.31,.078,gold],[2.24,.012,0xfff2a3]])
  circle(w<.04?lit:b,0,Y,Z,r,w,k,86)
 for(let i=0;i<60;i++){
  const a=i*TAU/60,pt=r=>[r*cos(a),Y+r*sin(a),Z]
  lit.rod(pt(i%5?2.61:2.38),pt(2.74),.019,.029,i%5?0xffab39:0xfff2bd,5)
  if(i%5===0){
   b.rod(pt(3.02),pt(3.47),.18,.01,gold,4)
   lit.ball(...pt(2.89),.062,.062,.086,0xffc83d)
  }
 }
 for(let s of [-1,1]){
  const x=s*3.94,z=-2.88
  obstacle(x,z,.66,5.4)
  b.pole(x,-.85,z,5.82,.46,iron,.27,8)
  for(const [y,r,h] of [[.17,.68,.56],[.8,.46,.12],[3.62,.37,.1],[4.02,.42,.17],[4.28,.52,.61],[4.94,.44,.11]])b.pole(x,y,z,h,r,bronze,r,8)
  for(const y of [.13,.88,3.81,4.13,4.3,4.89,5.02])lit.pole(x,y,z,.045,y<.3?.7:y<4?.44:.53,0xff923f,.48,8)
  b.path([[x,4.65,z],[x+1*s,4.69,z],[x+1.82*s,4.97,z],[x+2.17*s,5.42,z]],.086,gold,7)
  for(let j=0;j<9;j++){
   const u=x+(1+j*.11)*s,d=.11*s,h=1.5+.56*sin(j*PI/8)
   b.tile([u,4.7,z],[u+d,4.7,z],[u+d,4.7-h,z+.22],[u,4.7-h,z+.22],j%8===0?gold:red)
  }
  b.ball(x,5.16,z,.32,.26,.32,gold)
  lit.pole(x,5.23,z,1.38,.21,0xffb42c,0,5)
  haze(root,halo,x,5.5,z,2.9,0xff7929)
 }
 const z=-2.82
 obstacle(0,z,1.19,2)
 for(const [y,r,h,k,q] of [[-.5,1.96,.67,iron,1.88],[.17,1.77,.09,gold,1.64],[.26,1.64,.08,iron,1.57],[.7,.54,.18,bronze,1.1],[.88,1.1,.34,jade,1.25],[1.22,1.25,.24,bronze,1.2],[1.45,1.2,.26,jade,1.11],[1.71,1.21,.09,gold,1.21]]){
  b.pole(0,y,z,h,r,k,q,36)
 }
 for(let i=0;i<3;i++){
  const a=TAU*i/3
  b.rod([.97*sin(a),.28,z+.97*cos(a)],[.79*sin(a),1,z+.79*cos(a)],.109,.22,gold)
 }
 for(let i=0;i<32;i++){
  let t=i*TAU/32
  lit.ball(1.24*sin(t),1.34,z+1.24*cos(t),.052,.069,.052,0xffba50)
  b.rod([1.08*sin(t),.88,z+1.08*cos(t)],[1.23*sin(t),1.21,z+1.23*cos(t)],.029,.054,gold)
 }
 for(const s of [-1,1])b.path([[s*.86,1.63,z],[s*1.15,2.17,z],[s*1.48,2.17,z],[s*1.48,1.72,z],[s*1.23,1.36,z]],.085,gold)
 lit.pole(0,1.799,z,.028,1.1,0xff7418,1.1,42)
 const blade=new Batch()
 for(let side of [-1,1]){
  blade.tile([0,-1.2,.025],[side*.19,.52,0],[side*.17,.74,0],[0,.74,.087],side===1?0xfed885:0xff8132)
  blade.path([[0,.74,0],[.31*side,.74,0],[.56*side,.84,0],[.64*side,.98,0]],.071,gold,6)
 }
 blade.pole(0,.78,0,.76,.061,iron);blade.ball(0,1.57,0,.12,.13,.12,0xffcc56)
 for(let i=0;i<6;i++)blade.pole(0,.82+i*.11,0,.025,.071,gold)
 const sword=blade.mesh(shine(),false,false)
 root.add(sword,b.mesh(hammered()),lit.mesh(shine(),false,false))
 const fire=haze(root,halo,0,1.92,z+.28,6.48,0xff680b,.83)
 const smoke=[]
 for(let i=0;i<14;i++){
  let v=haze(root,halo,0,0,0,9,0x39283b)
  v.material.blending=T.NormalBlending;smoke.push(v)
 }
 const glow=haze(root,halo,0,3.02,-6,15.4,0xff651e,.43)
 const t=sparks(root,halo,594)
 return (p,clock)=>{
  root.visible=hypot(p.x-site.x,p.z-site.z)<161
  if(!root.visible)return
  t.value=clock
  fire.material.opacity=.82+.12*sin(clock*7.7)+.05*sin(clock*16.)
  glow.material.opacity=.37+.06*sin(clock*4)
  sword.position.set(0,3.32+.18*sin(clock*2),z);sword.rotation.y=.57*sin(clock*.84)
  smoke.forEach((v,i)=>{
   const a=(clock*.071+i/14)%1
   v.position.set(10*a*a+2*cos(i),3+a*26,-10+sin(i)*3)
   v.scale.setScalar(11+17*a);v.material.opacity=.4*sin(a*PI)
  })
 }
}

function coffer(scene,c,halo){
 const group=new T.Group(),b=new Batch()
 group.position.set(c.x,c.y,c.z);scene.add(group)
 b.pole(0,-.68,0,.74,1.02,iron,.92,8);b.pole(0,.06,0,.044,.94,bronze,.89,8)
 b.pole(0,.097,0,.024,.81,gold,.8,16)
 for(let j=0;j<12;j++){
  const a=j*PI/6
  b.cub(.815*sin(a),.11,.815*cos(a),.058,.024,.112,0xffd788,a)
 }
 group.add(b.mesh(hammered()))
 const box=forestCoffer(group,{kind:c.id,y:.122})
 const glitter=haze(group,halo,0,1.12,0,2.75,0xffc135)
 const kite=new T.Group(),seal=new Batch()
 for(const r of [.15,.23])for(let l of [-1,1])seal.path([[0,r*1.36,0],[r*l,0,0],[0,-r*1.36,0]],.024,0xffeb91)
 seal.ball(0,0,0,.066,.097,.066,0xc6ffee)
 kite.add(seal.mesh(shine(),false,false));group.add(kite)
 const pillar=new T.Mesh(new T.CylinderGeometry(.029,.086,1,9),new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.54,blending:T.AdditiveBlending,color:0xffc453}))
 group.add(pillar)
 const fireflies=new T.BufferGeometry(),position=new T.Float32BufferAttribute(new Float32Array(36*3),3)
 fireflies.setAttribute('position',position)
 const motes=new T.Points(fireflies,new T.PointsMaterial({size:.174,map:halo,color:0xffdd73,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 motes.frustumCulled=false;group.add(motes)
 let since=null,previous=null
 return (p,t,state)=>{
  const d=hypot(p.x-c.x,p.z-c.z),seen=owned(state,c.id)
  group.visible=d<84
  if(!group.visible)return
  if(seen&&previous===false&&t)since=t
  previous=seen
  const progress=since==null?1:Math.min(1,(t-since)/1.4)
  box.step(t,seen)
  motes.visible=progress<1
  if(motes.visible){
   motes.material.opacity=1-progress**2
   for(let j=0;j<36;j++){
    const th=TAU*j/36,t=progress,r=(1+.6*sin(j*13))*(.15+t*.88)
    position.setXYZ(j,cos(th)*r,.74+t*(4.3+.9*sin(17*j))-t*t*3.2,sin(th)*r)
   }
   position.needsUpdate=true
  }
  kite.visible=pillar.visible=!seen
  kite.position.y=1.79+.135*sin(t*2);kite.rotation.y=t*1.3
  const power=owned(state,'cave')
  pillar.scale.y=d<4?.02:Math.min(power?14:5,(d-4)*.59)
  pillar.position.y=1+pillar.scale.y*.5
  glitter.material.opacity=seen?.13+1.42*(1-progress):(.81+.14*sin(t*3))*Math.min(1,.36+d*.082)
 }
}
export function marvels(scene,halo,state,blocks){
 const crags=caldera(scene,halo,blocks)
 const chests=caches.filter(c=>!c.sub).map(c=>coffer(scene,c,halo))
 const wisps=[0xff9a30,0x6dfffc].map(col=>{
  const g=new T.Group(),b=new Batch()
  b.ball(0,0,0,.069,.094,.069,col);g.add(b.mesh(shine(),false,false))
  haze(g,halo,0,0,0,.97,col)
  scene.add(g);return g
 })
 return (p,t,hidden)=>{
  crags(p,t)
  for(const draw of chests)draw(p,t,state)
  for(let [i,v] of wisps.entries()){
   v.visible=!hidden&&(i?!!state.found['party/forge']:made(state,'lamp'))
   const a=t*1.94+PI*i
   v.position.set(p.x+cos(a)*.92,p.y+1.51+.32*sin(2*a),p.z+.92*sin(a))
  }
 }
}
