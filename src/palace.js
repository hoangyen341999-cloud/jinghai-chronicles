import {forestCoffer} from './treasury-field.js'
import {dragon} from './palace-dragon.js'
import {retinue} from './palace-guard.js'
import * as T from 'three'
import {Batch} from './craft.js'
import {random,clamp,TAU} from './atlas.js'
const {abs,sin,cos,hypot,PI,max,min}=Math

export const palaceChests=[
 {id:'coral',name:'珊瑚匣',x:-5,y:1.55,z:-20},
 {id:'tide',name:'定潮匣',x:6,y:1.65,z:-28},
 {id:'dragon',name:'龙珠匣',x:0,y:2.65,z:-35}
]
const sea=0x0c4860,night=0x103047,lapis=0x166084,tile=0x208d96,jade=0x51d9c6,
 copper=0xbd652a,gold=0xffc066,silk=0xffefbf,red=0xc83d31,pearl=0xbafff6
const sides=[-1,1]
const line=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const ring=(b,x,y,z,r,w,k,n=48)=>b.path(line(n,a=>[x+r*cos(a*TAU),y+r*sin(a*TAU),z]),w,k,6)
const vertex={vertexColors:true,side:T.DoubleSide}
const lacquer=()=>new T.MeshStandardMaterial({...vertex,roughness:.38,metalness:.14,emissive:0x041224})
const gleam=()=>new T.MeshBasicMaterial(vertex)

// A concave hipped roof, with separate gold rafters and upturned corner ridges.
function canopy(b,g,x,y,z,w,d,h,n=14){
 b.pivot(x,y,z);g.pivot(x,y,z)
 const point=(side,u,v,s)=> {
  const l=side?w:d,r=side?d:w,a=u*(l-v*d*.91),c=s*(r-v*d*.91)
  const rise=h*(v*v+.11*v+.43*abs(u)**4*(1-v)**3)
  return side?[a,rise,c]:[c,rise,a]
 }
 for(let side of [0,1])for(let s of sides){
  const at=(u,v)=>point(side,u,v,s)
  for(let i=-n;i<n;i++){
   const a=i/n,c=(i+1)/n
   for(let j=0;j<5;j++)b.tile(at(a,j/5),at(c,j/5),at(c,(j+1)/5),at(a,(j+1)/5),[sea,lapis,tile,lapis,sea][j],undefined,i%2?.88:1)
   b.path(line(6,t=>at(a,t)),.022,i%5===0?gold:jade,4)
   const p=at(a,0);b.ball(...p,.052,.052,.052,gold,4,3)
  }
  const edge=line(n*2,t=>at(2*t-1,0))
  b.path(edge,.075,copper)
  g.path(edge.map(([a,y,c])=>[a,y+.06,c]),.026,gold)
  if(side)for(let sign of sides){
   const ridge=line(8,t=>at(sign,t))
   b.path(ridge,.109,gold)
   const [a,y,c]=ridge[0]
   b.path([[a,y,c],[a*1.05,y+.1,c*1.05],[a*1.1,y+.45,c*1.1],[a*1.09,y+.59,c*1.09]],.067,gold)
   g.ball(a*1.09,y+.63,c*1.09,.096,.096,.096,silk)
  }
 }
 b.cub(0,h*1.1,0,(w-d*.91)*2+.56,.19,.22,gold)
 for(let s of sides){
  const a=s*(w-d*.91+.19)
  b.rod([a,h*1.09,0],[a+s*.23,h*1.11+.38,0],.14,.026,gold)
 }
}
function hall(b,g,x,z,base,w,d,h,blocking){
 b.pivot(x,base,z);g.pivot(x,base,z)
 for(let j=0;j<4;j++)b.cub(0,h-.14+j*.11,0,w*2+j*.27,.16,d*2+j*.25,[gold,night,copper,tile][j])
 for(let s of sides)for(let i of [-1,1]){
  const a=i*(w-.24),c=s*(d-.21)
  for(let u of [a,a*.53]){
   b.pole(u,0,c,h,.167,red,.147,12)
   for(let y of [.04,.25,.36,h-.7,h-.41,h-.27])b.pole(u,y,c,.079,.187,gold,.193,12)
   b.cub(u,h-.41,c,.5,.17,.51,sea)
   b.cub(u,h-.25,c,.7,.1,.68,gold)
   if(abs(u)===abs(a))blocking.push([u+x,c+z,base+h,.19])
  }
  b.rod([a,h-.99,c],[a-i*.76,h-.15,c],.07,.1,gold)
  b.cub(a*.78,h-.53,c,w*.44,.7,.069,night)
  for(let j=-3;j<=3;j++)b.cub(a*.78+.056*w*j,h-.53,c,.046,.66,.13,gold)
  // Paired cutwork screens leave an open centre all the way to the pearl.
  for(let j=0;j<=10;j++){
   const f=j/10
   const v=a*(.545+.448*f)
   b.pole(v,.17,c,h-.83,.027,gold)
   if(j<10)g.cub(v+w*.021,h*.45,c,w*.034,h*.72,.026,j%3?0xb24924:0xf49437)
  }
  for(let j=0;j<3;j++)b.cub(a*.77,h*(.21+.16*j),c,w*.45,.04,.105,copper)
 }
 canopy(b,g,x,base+h+.17,z,w+.97,d+.97,w*.31)
}
function lantern(b,g,x,y,z,r=.19){
 b.pole(x,y-.29,z,.72,.019,gold)
 b.pole(x,y-.51,z,.23,.023,red,.049)
 for(let s of sides)b.pole(x,y+s*r*1.08-.033,z,.062,r*.72,gold)
 g.ball(x,y,z,r,1.36*r,r,0xffaf46,12,7)
 for(let i=0;i<6;i++){
  const a=i*TAU/6
  b.path(line(7,t=>[x+1.02*r*cos(a)*sin(t*PI),y+r*1.33*cos(t*PI),z+1.02*r*sin(a)*sin(t*PI)]),.011,copper,4)
 }
}
function temple(b,g,blocking,light){
 hall(b,g,0,-33.7,1.17,5.6,3.9,4,blocking)
 hall(b,g,0,-33.7,6.71,3.54,2.12,1.2,blocking)
 b.pivot();g.pivot()
 b.pole(0,9.1,-33.7,.76,.18,gold,.01)
 for(let [i,k] of [night,tile,night,gold,sea].entries())b.cub(0,.19+.226*i,-33.7,12.92-i*.2,.25,9.66-i*.17,k)
 // Broad avenue to the hall. The gold lines indicate the route by night.
 for(let j=0;j<21;j++){
  const z=-7.5-1.09*j
  for(let i=-1;i<=1;i++)b.cub(i*1.11,.218,z,1.09,.16,1.07,i===0?lapis:sea)
  for(let s of sides)b.cub(s*1.43,.31,z,.057,.028,1,gold)
  if(j%2===0)for(let s of sides)g.rod([s*.31,.307,z+.21],[0,.307,z-.13],.019,.019,jade)
 }
 for(let j=0;j<7;j++){
  b.cub(0,.35+j*.124,-26.89-j*.34,5.14,.17,.36,sea)
  b.cub(0,.404+j*.124,-26.72-j*.34,5.13,.035,.036,gold)
 }
 for(let s of sides){
  const x=s*8.9
  hall(b,g,x,-27.1,.59,2.39,2.23,3.51,blocking)
  hall(b,g,x,-27.1,4.69,1.81,1.59,1.27,blocking)
  b.pivot();g.pivot()
  b.pole(x,-.23,-27.1,.9,3.88,sea,3.5,8)
  b.pole(x,.52,-27.1,.11,3.57,gold,3.58,8)
  b.pole(x,6.8,-27.1,1,.16,gold,.01)
  for(let [a,y,z] of [[10.58,3.57,-24.92],[7.27,3.57,-24.92],[4.92,4.53,-29.67],[2.09,4.53,-29.67],[2.83,4.53,-37.17],[3.62,7.49,-31.62]]){
   lantern(b,g,s*a,y,z);light(s*a,y,z+.16,2.66,0xff8d31,.77)
  }
  for(let j=0;j<4;j++){
   const z=-18.58-2.67*j
   b.cub(2.09*s,.33,z,.62,.37,.67,sea)
   b.pole(2.09*s,.38,z,.58,.185,tile,.12,8)
   b.pole(2.09*s,.94,z,.11,.17,gold,.24,8)
   g.ball(2.09*s,1.12,z,.157,.164,.157,pearl)
   light(2.09*s,1.19,z,1.71,0x28ffe5,.66)
  }
 }
 // Polished rings and suspended beads frame a navigable moon gate.
 for(let s of sides){
  const pt=(a,r,z=-22.62)=>[s*sin(a)*r,3.45+cos(a)*r,z]
  for(let [r,w,k] of [[5.1,.19,sea],[5.22,.07,gold],[4.98,.09,gold],[4.81,.035,jade]]){
   b.path(line(48,t=>pt(.34+t*1.96,r)),w,k,7)
  }
  for(let i=0;i<22;i++){
   const a=.34+i*.09
   g.ball(...pt(a,5.09,-22.39),.048,.048,.048,silk)
   if(i%4===0)b.rod(pt(a,4.68),pt(a,5.37),.074,.019,gold)
  }
  const [x,y,z]=pt(.34,5.09)
  g.ball(x,y,z,.21,.21,.21,pearl)
  light(x,y,z,2.6,0x6efffe,.65)
 }
 // Radiant disk behind the inner treasure hall.
 for(let [r,w,k] of [[2.17,.084,gold],[1.94,.024,silk],[1.53,.032,jade],[.79,.055,gold]])ring(g,0,3.48,-37.41,r,w,k,72)
 for(let i=0;i<32;i++){
  const a=i*TAU/32
  b.rod([1.22*cos(a),3.48+1.22*sin(a),-37.41],[2.68*cos(a),3.48+2.68*sin(a),-37.41],.075,.006,gold)
 }
 g.ball(0,3.48,-37.41,.44,.44,.44,pearl,32,16)
 for(let j=0;j<9;j++){
  const r=1.73+j*.117
  b.band(0,1.224+j*.0004,-34.6,r,j%3?.015:.032,j%2?gold:jade,64)
 }
 for(let j=0;j<32;j++){
  const a=j*TAU/32
  b.pivot(0,1.227,-34.6,a)
  b.tile([0,0,1.17],[.151,0,1.861],[0,0,2.242],[-.151,0,1.861],j%2?lapis:tile)
 }
 b.pivot()
 for(let j=0;j<8;j++){
  const z=-29.77-j*1.14
  b.cub(0,4.918,z,10.38,.244,.272,night)
  b.cub(0,4.792,z,10.39,.032,.193,copper)
  for(let s of sides)b.cub(s*2.411,4.742,z,.212,.119,.44,gold)
 }
 for(let s of sides){
  b.cub(1.993*s,5.131,-29.442,1.874,.577,.167,night)
  for(let j=0;j<8;j++){
   const x=(1.164+j*.234)*s
   for(let u of sides)b.rod([x,5.37,-29.343],[x+.226*u,4.88,-29.343],.021,.017,gold,5)
  }
 }
 b.cub(0,5.131,-29.31,2.392,.819,.231,copper)
 b.cub(0,5.131,-29.188,2.298,.734,.048,gold)
 b.cub(0,5.131,-29.147,2.234,.671,.048,night)
 light(0,3.48,-36.94,5.56,0x67ffd9,.83)
}
function gardens(b,g,blocking,rnd){
 b.pivot();g.pivot()
 const rocks=[0x164963,0x205a73,0x193955,0x327080]
 function fan(x,y,z,w,k){
  const yaw=rnd()*TAU
  const grow=(x,y,z,h,r,a,n)=>{
   const p=x+h*sin(a)*cos(yaw),q=y+h*cos(a),t=z+h*sin(a)*sin(yaw)
   b.rod([x,y,z],[p,q,t],r,r*.79,k,5,false)
   if(n===0){
    g.ball(p,q,t,r*1.61,r*2.29,r*1.61,k,4,3)
    return
   }
   for(let s of sides)grow(p,q,t,h*(.6+rnd()*.288),r*.727,a*.786+s*(.29+rnd()*.685),n-1)
  }
  grow(x,y,z,w*.36,w*.068,0,w>1.04?4:3)
 }
 for(let i=0;i<121;i++){
  const a=TAU*rnd()
  const d=13.1+rnd()*4.9,x=d*sin(a),z=(cos(a)>0?-12:-30)+cos(a)*d
  if(z> -8)continue
  const y=3.12+rnd()**2*8.2
  b.ball(x,.47,z,1.88,y,2.02,rocks[i%4],10,7)
  blocking.push([x,z,y*.897,1.64])
  if(i%3===0)fan(x,y*.89,z,.7+rnd()*.89,0xff7650)
 }
 for(let side of sides)for(let j=0;j<=15;j++){
  const x=side*(14.69+1.4*rnd()),z=-10-j*1.45,h=2.87+rnd()*6.98
  b.ball(x,.45,z,2.36,h,2.97,rocks[j%4],9,6)
  if(j%3===0)fan(x-side*2,h*.41,z,1.22,0xff9968)
  blocking.push([x,z,h,2.07])
 }
 for(let j=0;j<101;j++){
  const x=(j%2?-1:1)*(3.1+rnd()*9.2),z=-10-rnd()*30
  if(abs(x)<6.83&&z< -28||abs(x)<5.75&&z> -19.36||palaceChests.some(c=>hypot(x-c.x,z-c.z)<1.78))continue
  const w=.54+rnd()*1.33,y=.59*w
  b.ball(x,.043,z,w,y,w*.84,rocks[j%4],9,6)
  if(j%3)fan(x,y*.58,z,w,[0xf8736e,0xec3b66,0xff9e61,0xc972ac,0xffba53][j%5])
  for(let i=0;i<5;i++){
   const a=rnd()*TAU,r=w*(.23+rnd())
   const u=x+sin(a)*r,v=z+cos(a)*r,h=rnd()*1.46+.31
   if(hypot(u-5.35,v+26)<1.42)continue
   b.rod([u,.012,v],[u+.18*cos(a),h,v+.24*sin(a)],.089,.037,0x155b58,5)
   b.rod([u+.18*cos(a),h,v+.24*sin(a)],[u+.211*cos(a),h+.236,v+.286*sin(a)],.044,.009,i===1?jade:tile,5)
  }
 }
}
function chest(scene,b,g,halo,box,isOpen,blocking){
 const {id,x,y,z}=box
 const color=id==='coral'?0xff7772:id==='tide'?0x6cffe6:0xffe18d
 const baseY=y-.298
 b.pivot(x,y,z);g.pivot(x,y,z)
 b.pole(0,-y,0,y-.407,1.01,sea,.749,8)
 b.pole(0,-.527,0,.067,.832,gold,.895,8)
 b.pole(0,-.463,0,.167,.901,lapis,.898,8)
 g.band(0,-.291,0,.832,.031,color,40)
 b.pole(0,-.708,0,.044,.809,gold,.815,8)
 for(let i=0;i<8;i++){
  const t=(i+.5)*TAU/8
  b.rod([.786*sin(t),-.758,.786*cos(t)],[.703*sin(t),-.577,.703*cos(t)],.022,.029,tile,6)
 }
 const casket=forestCoffer(scene,{kind:id,x,y:baseY,z})
 casket.group.scale.setScalar(.884)
 const prize=new T.Mesh(new T.OctahedronGeometry(.193),new T.MeshBasicMaterial({color}))
 scene.add(prize)
 const nimbus=new T.Sprite(new T.SpriteMaterial({map:halo,color,depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
 nimbus.scale.setScalar(2.76);nimbus.position.set(x,y+.403,z+.266);scene.add(nimbus)
 blocking.push([x,z,baseY+.638,.574])
 let open=!!isOpen(id),since=-10
 return t=>{
  const value=!!isOpen(id)
  if(open!==value){since=t;open=value}
  const u=open?clamp((t-since)*1.49,0,1):0
  casket.step(t,open)
  prize.visible=!open||u<1
  prize.rotation.y=t*1.35
  prize.position.set(x,y+.954+.107*sin(t*2.89+x)+u*.924,z);prize.scale.set(.713,1.34,.713).multiplyScalar(1-u)
  nimbus.material.opacity=(open?.184:.415)+sin(2.89*t+x)*.127+2.77*u*(1-u)
 }
}
export function palace(scene,blocking,halo,light,isOpen){
 const b=new Batch(),g=new Batch(),rnd=random(97537)
 temple(b,g,blocking,light)
 gardens(b,g,blocking,rnd)
 const chests=palaceChests.map(box=>chest(scene,b,g,halo,box,isOpen,blocking))
 const surface=carvedStone()
 const palace=b.mesh(surface,false,false),inlays=g.mesh(gleam(),false,false)
 scene.add(palace,inlays)
 nameplate(scene)
 const guards=retinue(scene),jellies=jellyfish(scene),dragons=[dragon(scene,halo),dragon(scene,halo,true)]
 const goldLight=new T.PointLight(0xffa355,26,10)
 goldLight.position.set(-1.55,4.34,-32.7)
 const seaLight=new T.PointLight(0x5bfffa,51,11)
 seaLight.position.set(.11,6.5,-17.11)
 scene.add(goldLight,seaLight)
 let first
 return {reset(){first=undefined},constrain:constrainCourt,step(t,eye,now=t){
  if(first==null||eye.z> -8)first=t
  surface.userData.tides.value=t
  const near=eye.z<4.7
  palace.visible=inlays.visible=near
  guards(t,eye);jellies(t,eye)
  for(let update of chests)update(now)
  for(let d of dragons)d.step(t-first,near)
  seaLight.intensity=19+3*cos(1.25*t)
  goldLight.intensity=27+3*sin(1.74*t)
 },dispose(){for(let d of dragons)d.dispose()}}
}

// Project a swimmer onto the terrace, staircase or the closest exposed face of
// a pavilion. Inner halls remain fully navigable below the carved ceiling.
function constrainCourt(eye){
 if(eye.z> -12)return
 const x=abs(eye.x),side=eye.x<0?-1:1
 if(x<2.85&&eye.z< -26.47&&eye.z> -29.6)eye.y=max(eye.y,.85+clamp((-eye.z-26.47)*.378,0,.76))
 if(x<6.52&&abs(eye.z+33.7)<4.82)eye.y=max(eye.y,1.63)
 if(hypot(x-8.9,eye.z+27.1)<3.67)eye.y=max(eye.y,1.11)
 for(let [cx,cz,w,d,floor,roof] of [[0,-33.7,5.6,3.9,4.75,9.67],[8.9,-27.1,2.39,2.23,3.71,7.28]]){
  const a=abs(x-cx),c=abs(eye.z-cz)
  if(eye.y>floor&&eye.y<roof&&a<w+.81&&c<d+.81){
   const top=roof-.469*max(a-w*.4,c-d*.4,0)
   if(eye.y>top)continue
   const horizontal=w+.81-a,depth=d+.81-c
   if(min(horizontal,depth)<min(eye.y-floor,top-eye.y)){
    if(horizontal<depth)eye.x=side*(cx+(x>cx?1:-1)*(w+.82))
    else eye.z=cz+(eye.z>cz?1:-1)*(d+.82)
   }else eye.y=eye.y>(floor+top)/2?top:floor
  }
  if(a>w*.485&&a<w+.05&&abs(c-d+.21)<.24&&eye.y<floor){
   const face=eye.z>cz?1:-1
   eye.z=cz+face*(d-.21+(c>d-.21?.251:-.251))
  }
 }
}
function nameplate(scene){
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=768;canvas.height=224
 const ctx=canvas.getContext('2d')
 ctx.font='bold 189px "Kaiti SC", STKaiti, serif'
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillStyle='#fcd281'
 Array.from('水晶宫').forEach((s,i)=>ctx.fillText(s,155+i*229,121))
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const mesh=new T.Mesh(new T.PlaneGeometry(2.213,.666),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 mesh.position.set(0,5.131,-29.115);scene.add(mesh)
}
function carvedStone(){
 const mat=lacquer()
 mat.roughness=.53
 const tides={value:0}
 mat.userData.tides=tides
 mat.onBeforeCompile=s=>{
  s.uniforms.tides=tides
  s.vertexShader='varying vec3 court;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncourt=position;')
  s.fragmentShader='uniform float tides;varying vec3 court;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 uv0=court.xz+.67*court.y;
    vec2 u=uv0*2.82+.83*sin(uv0.yx*1.71+tides*.52);
    float lines=sin(u.x+tides*.61)+sin(u.y-tides*.42)+cos(u.x*.8+u.y*1.2);
    float cloud=.56+.35*cos(uv0.x*1.48-uv0.y*.77+tides*.57);
    float water=cloud*exp(-9.*abs(lines));
    vec3 seed=fract((floor(court*127.))*vec3(.1931,.1537,.1791));
    seed+=dot(seed,seed.yzx+19.19);
    float grain=fract((seed.x+seed.y)*seed.z);
    float shade=.78+.18*cloud+.16*grain;
    if(court.y<.36&&abs(court.x)<1.64){
      float border=smoothstep(1.16,1.7,abs(court.x));
      shade*=1.-.48*border;
      shade*=1.-.66*exp(-1.96*abs(court.z+26.71));
    }
    if(court.y>1.2&&court.y<1.24&&court.z<-29.1){
      float dist=length(court.xz-vec2(0.,-35.));
      shade*=.34+.62*smoothstep(.7,1.44,dist);
      shade*=1.-.47*smoothstep(1.47,4.99,abs(court.x));
    }
    diffuseColor.rgb*=shade+vec3(.18,.69,.91)*water;
    totalEmissiveRadiance+=vec3(.008,.054,.059)*water;`)
 }
 return mat
}
// The translucent bell and its trailing filaments share one animated mesh.
function jellyfish(scene){
 const b=new Batch(),rng=random(4238)
 for(let i=0;i<13;i++){
  const side=i%2?1:-1
  const y=3.1+rng()*4.3,r=.122+.262*rng()
  b.pivot(side*(4.91+rng()*5.32),y,-14.61-rng()*12.84)
  const cap=(a,t)=>{
   const w=r*sin(t*1.68)*(1+.067*cos(8*a)+.12*sin(t*4))
   return [w*sin(a),r*(.84*cos(t*1.69)+.027*cos(a*8)),w*cos(a)]
  }
  for(let j=0;j<24;j++){
   const a=TAU*j/24,c=TAU*(j+1)/24
   for(let h=0;h<6;h++)b.tile(cap(a,h/6),cap(c,h/6),cap(c,(h+1)/6),cap(a,(h+1)/6),h===5||j%4===0?0xb6fff9:i%3?0x1ab7e5:0xca77d4,undefined,.58+.22*cos(h))
   if(j%3===0){
    const f=(t)=>[r*(.67*sin(a)+.19*sin(8*t+a*3)),r*(-.02-t*(2.46+.794*cos(a*3))),r*.62*cos(a)]
    b.path(line(9,f),r*.018,j%2?0x53e1fd:0xe2c7ff,4)
   }
  }
 }
 const mat=new T.MeshBasicMaterial({...vertex,transparent:true,opacity:.489,blending:T.AdditiveBlending,depthWrite:false})
 const time={value:0}
 mat.onBeforeCompile=s=>{
  s.uniforms.time=time
  s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   transformed.y+=.37*sin(time*.74+position.x*.28+position.z*.67);
   transformed.x+=.119*sin(3.*position.y+time+position.z)+.241*sin(1.08*time);`)
 }
 const jellies=b.mesh(mat,false,false)
 scene.add(jellies)
 return (t,eye)=>{jellies.visible=eye.z< -3;time.value=t}
}
