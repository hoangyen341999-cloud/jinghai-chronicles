import * as T from 'three'
import {Batch} from './craft.js'
import {TAU,clamp,smooth,mix} from './atlas.js'
import {crane,guardian,wing,cord} from './skyAnimals.js'
import {dragon} from './palace-dragon.js'
import {mounts} from './mounts.js'
import {beastSeat,saddleHeight} from './beastPose.js'

const {PI,abs,max,min,sin,cos}=Math
const gold=0xf7c768,pale=0xffedb2,silk=0xfff3d0,jade=0x1ac9ba,laurel=0x066863,ink=0x132d4a,
 vermilion=0xc93922,red=0x942127,copper=0x9d572b,leather=0x562936
const sides=[-1,1]
function tack(parent,b){
 const obj=b.mesh(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.26,roughness:.54}))
 parent.add(obj)
 return obj
}
// Bronze pearl settings, enamel petals and delicate glass catchlights.
function brooch(b,s,x,y,z,r,k){
 b.ball(s*x,y,z,r*.35,r,r,copper,15,8)
 b.ball(s*(x+.18*r),y,z,r*.31,.93*r,.93*r,gold,17,9)
 for(let j=0;j<8;j++){
  const t=j*PI/4
  b.ball(s*(x+r*.37),y+sin(t)*r*.737,z+cos(t)*r*.737,.119*r,.173*r,.173*r,j%2?pale:laurel,7,5)
 }
 b.ball(s*(x+.38*r),y,z,r*.37,.59*r,.59*r,k,18,10)
 b.ball(s*(x+.715*r),y+r*.21,z-r*.115,.064*r,.105*r,.116*r,silk,8,5)
}
function tassel(b,s,x,y,z,scale,shade=vermilion){
 const at=(u,v,w)=>[s*(x+scale*u),y+scale*v,z+w*scale]
 b.rod(at(0,0,0),at(.006,-.096,.008),scale*.015,scale*.011,gold)
 b.ball(...at(.006,-.092,.008),scale*.026,scale*.039,scale*.026,jade)
 b.rod(at(.006,-.129,.008),at(.02,-.183,.023),scale*.021,scale*.031,gold,11)
 for(let k=0;k<8;k++){
  const a=k*TAU/8,u=.05*cos(a),w=.05*sin(a)
  cord(b,[at(.02,-.167,.027),at(.025+u*.54,-.251,.051+w*.52),at(.017+u,-.325-.024*sin(5*a),.101+w)],
    [.014*scale,.013*scale,.005*scale],k%3?shade:gold,5)
 }
}

// Layered silk saddle cloth, pommel, round brass stirrups and foot straps.
// The feet are defined by the same seat used by the player's two-bone rig.
function saddle(root,id){
 const b=new Batch(),frame=beastSeat(id,0,0,0,true)
 const y=saddleHeight[id],h=y-.173,crane=id==='crane',long=id==='dragon'
 const ground=crane?red:long?ink:0x0e4257
 const r=crane?.354:long?.417:.403
 for(const s of sides){
  const at=(t,v,offset=0)=>{
   const q=t*1.742
   const z=(v-.5)*.735+.063
   return [(r+.014+offset)*sin(q)*s,h+r*(cos(q)-1)+.026*(1-t)+.047*cos((v-.5)*PI),z]
  }
  for(let i=0;i<20;i++){
   const u=i/20,w=(i+1)/20
   for(let j=0;j<20;j++){
    const v=j/20,f=(j+1)/20
    const tint=i===19||j===0||j===19?gold:i===17||j===2||j===17?copper:ground
    b.tile(at(u,v),at(w,v),at(w,f),at(u,f),tint,undefined,.93+.062*cos(v*71))
   }
  }
  for(let j=0;j<5;j++){
   const v=.19+j*.154
   b.path([at(.761,v,.01),at(.811,v-.065,.01),at(.87,v,.01),at(.811,v+.065,.01),at(.761,v,.01)],.006,gold)
  }
  const [dx,dy,dz]=frame.boot
  for(const k of sides){
   const w=dz+.091*k
   cord(b,[[s*.169,y-.044,-.03],[s*(r-.033),y-.181,w],[s*dx,dy+.051,dz+.086*k]], [.024,.026,.023],leather,8)
   b.rod([dx*s,dy+.053,dz+.087*k],[dx*s,dy-.095,dz+.08*k],.013,.014,gold)
  }
  b.cub(dx*s,dy-.099,dz,.141,.022,.193,copper)
  b.rod([dx*s,dy-.099,dz-.099],[dx*s,dy-.099,dz+.099],.017,.017,gold)
  brooch(b,s,r-.023,y-.326,.28,.087,crane?vermilion:jade)
  tassel(b,s,r+.017,y-.373,.273,.94)
  cord(b,[[.055*s,y-.04,.017],[.174*s,y-.048,.191],[.247*s,y-.086,.266],[.257*s,y-.127,.289]],
    [.036,.048,.065,.038],gold,10)
 }
 b.ball(0,y-.117,.031,.249,.104,.32,leather,27,14)
 b.ball(0,y-.071,.028,.241,.071,.269,ground,25,11)
 b.ball(0,y-.018,.26,.223,.074,.097,copper,23,10)
 b.ball(0,y-.019,-.247,.157,.089,.079,gold,21,10)
 b.ball(0,y+.018,-.253,.089,.076,.056,crane?vermilion:jade,16,9)
 tack(root,b)
}

// Gold-edged reins follow two independent elbow grips. Each line is a
// continuous tapered tube instead of a flat strip seen from behind.
function harness(root,id){
 const b=new Batch(),shaft=18,edges=6,y=saddleHeight[id]
 const z=id==='crane'?-.88:id==='qilin'?-.746:-.813
 const width=id==='crane'?.238:id==='qilin'?.258:.318
 for(const d of sides)for(let j=0;j<=shaft;j++)for(let i=0;i<edges;i++){
  const n=b.dot(0,0,0,i%3===0?gold:leather),q=i===edges-1?n+1-edges:n+1
  if(j)b.ix.push(n-edges,n,q,n-edges,q,q-edges)
 }
 const line=tack(root,b),pos=line.geometry.attributes.position
 line.frustumCulled=false
 return seat=>{
  let index=0
  for(const d of sides){
   const [x1,y1,z1]=seat.hand(d)
   for(let j=0;j<=shaft;j++){
    const f=j/shaft
    const x=mix(width*d,x1,f)+.082*d*sin(f*PI),dy=mix(y-.171,y1,f)-.091*sin(f*PI),w=mix(z,z1,f)
    for(let i=0;i<edges;i++){
     const a=i*TAU/edges
     pos.setXYZ(index++,x+.012*sin(a),dy+.01*cos(a),w-.008*cos(a))
    }
   }
  }
  pos.needsUpdate=true;line.geometry.computeVertexNormals()
 }
}

function stroke(wings,t,speed,boost,light,still){
 const phase=t*(light?3.38:3.77),power=still?0:.58+.18*speed+.22*boost
 const rise=sin(phase),sink=cos(phase)
 for(let i=0;i<2;i++){
  const wing=wings[i],d=i?1:-1,hand=wing.userData.wrist
  wing.rotation.set(.16*sink*power,-d*(.15+.13*sink*power),d*(.22+.81*rise*power),'ZYX')
  if(!hand)continue
  hand.rotation.z=d*(-.107+.58*power*sin(phase-1.37))
  hand.rotation.y=d*(.14*sin(phase-1.93)*power-.05)
  hand.rotation.x=.219*power*cos(phase-.83)
 }
}
function greatCrane(root,halo,remote){
 const bird=crane(root,false,!remote)
 bird.o.scale.set(2.61,2.42,2.78);bird.o.position.set(0,1.081,0)
 // The wings emerge below the stirrups so the rider's feet can settle on
 // either side of the breast. Ruby and silk pennants follow the nape.
 const b=new Batch()
 for(const d of sides){
  const w=bird.wings[d<0?0:1]
  w.position.set(d*.096,.006,.004)
  if(remote)w.scale.x=1.1
  for(let j=0;j<3;j++){
   const a=.368+.021*j
   cord(b,[[d*.063,1.262,-.713],[d*.177,1.21,-.622],[d*.254,1.067,-.489],[d*.19,.898,-a],[0,.833,-a]],
    [.012,.032,.032,.027,.013],j===1?red:gold,7)
  }
  brooch(b,d,.247,1.053,-.482,.092,vermilion)
  tassel(b,d,.297,.968,-.479,.883)
 }
 tack(root,b)
 return {wings:bird.wings,step(t,dt,v,q,air,force,still){
  bird.step(t,0)
  bird.head.rotation.y-=q*.127
  bird.head.rotation.x+=force*.154
  stroke(bird.wings,t,v,force,true,still)
 }}
}

function qilin(root){
 const q=guardian(root,true),b=new Batch()
 q.o.scale.set(1.115,1.1,1.186)
 for(const d of sides){
  for(let j=0;j<2;j++){
   cord(b,[[0,1.141+j*.038,-.956],[.211*d,1.171+j*.033,-.863],[.357*d,1.331,-.661],[.281*d,1.489,-.436]],
   [.023,.027,.027,.023],j?gold:leather,8)
  }
  brooch(b,d,.35,1.318,-.643,.085,jade)
  tassel(b,d,.387,1.253,-.621,.82,red)
  for(let i=0;i<12;i++){
   const u=i/11,y=1.019+.11*sin(PI*u),z=.3+.624*u
   const r=.036+.026*sin(u*PI)
   b.ball(d*(.318-.223*u**3),y,z,r*.43,r,r*.76,i%3?gold:jade,10,6)
  }
 }
 tack(root,b)
 return {step(t,dt,v,turn,air){q.step(t,.057,-turn*.51,v,air)}}
}

function wingedSteed(root,halo,remote){
 const horse=mounts(1),wings=sides.map(d=>wing(horse.group,d,true,!remote))
 root.add(horse.group)
 for(const w of wings){
  const s=Math.sign(w.position.x)
  w.position.set(.242*s,1.344,-.395)
  if(remote){w.scale.setScalar(2.014);continue}
  const b=new Batch()
  for(let i=0;i<10;i++){
   const t=i/9,x=.073+.47*t,y=.075+.109*sin(PI*t)
   b.ball(s*x,y,.035,.044,.023,.072,i%2?gold:pale,10,5)
   if(i%3===0)b.ball(s*x,y+.017,.037,.023,.014,.031,jade,8,5)
  }
  tack(w,b)
 }
 return {wings,step(t,dt,v,q,air,force,still,seat){
  horse.step(t,dt,'horse',seat.stride,q,.89,still)
  stroke(wings,t,v,force,false,still)
 }}
}

function skyDragon(root,halo){
 // This is the same creature encountered in the palace. Instead of an
 // orbital swim, its 58 vertebrae now follow a curve fixed at the saddle.
 const swimmer=dragon(root,halo),skin=root.children.find(a=>a.isSkinnedMesh)
 const bones=skin.skeleton.bones
 const unit=-bones[1].position.z,seat=12,offset=unit*seat
 skin.scale.setScalar(.874);skin.position.set(0,1.113,-offset*.874);skin.rotation.y=PI
 const coord=skin.geometry.attributes.position
 for(let i=0;i<coord.count;i++){
  const dz=abs(coord.getZ(i)+offset)
  if(dz<.61){
   const k=1-smooth((dz-.368)/.24)
   coord.setY(i,mix(coord.getY(i),min(.443,coord.getY(i)),k))
   coord.setX(i,coord.getX(i)*(1-.083*k))
  }
 }
 skin.geometry.computeVertexNormals()
 // A thin suspended filigree curls around the antlers. Fine flyaway
 // locks overlap the broader flame shapes of the sea dragon's mane.
 const crown=new Batch(),orb=new Batch()
 for(const d of sides){
  for(let j=0;j<5;j++){
   const f=j/4,x=.315+.093*f,y=.38+.238*f,z=-.136-.161*f
   crown.rod([d*x,y,z],[d*(x+.012),y+.026,z-.013],.129-.018*f,.127-.018*f,j%2?red:pale,14)
  }
  for(let j=0;j<26;j++){
   const t=j*.107-.03,x=.51*sin(t)*d,y=.486*cos(t),l=1+.182*sin(2.741*j)
   cord(crown,[[x*.87,y,.176],[x*1.28,y*1.45,-.14],[x*1.9,y*1.73,-.57],[x*1.89,y*1.98+.191,-l],[x*1.08,y*1.41+.52,-l-.517]],
    [.022,.026,.019,.01,.001],j%3?j%2?pale:0xbaeee7:gold,6)
  }
  for(let i=0;i<5;i++){
   const x=.384+i*.032,y=.233-i*.029,z=.657-i*.024
   crown.ball(x*d,y,z,.029,.022,.022,i%2?gold:pale,9,6)
  }
  cord(crown,[[.051*d,-.489,1.245],[.098*d,-.661,.983],[.146*d,-.884,.671],[.095*d,-1.126,.43],[.119*d,-1.22,.186]],
   [.024,.044,.022,.011,.001],gold,8)
  cord(crown,[[.416*d,.239,.694],[.507*d,.251,.579],[.585*d,.262,.424],[.671*d,.27,.271],[.767*d,.338,.027]],
   [.006,.024,.027,.016,.001],gold,8)
 }
 for(let j=0;j<12;j++){
  const t=j*TAU/12
  crown.ball(.096*sin(t),.481+.094*cos(t),.618,.018,.021,.019,j%2?pale:jade)
 }
 tack(bones[0],crown)
 for(const z of [-.046,.046]){
  const p=[]
  for(let j=0;j<=36;j++)p.push([.198*sin(j*TAU/36),.198*cos(j*TAU/36),z])
  orb.path(p,.009,gold)
 }
 for(const d of sides)orb.ball(d*.207,0,0,.029,.037,.032,pale,12,7)
 const haloRing=tack(bones[0],orb)
 haloRing.position.set(0,0,1.941)
 const pearl=bones[0].children.find(m=>m.geometry?.type==='SphereGeometry')
 if(pearl){
  pearl.material.dispose()
  pearl.material=new T.MeshStandardMaterial({color:0xbef8ff,emissive:0x36929d,roughness:.178,metalness:.11})
 }
 skin.material.emissive.setHex(0x021519)
 skin.material.roughness=.44
 skin.material.metalness=.144
 skin.material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 scalePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nscalePoint=position;')
  shader.fragmentShader='varying vec3 scalePoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float blue=smoothstep(.06,.29,diffuseColor.b-diffuseColor.r);
    float tint=.47+.49*cos(scalePoint.z*8.4+scalePoint.y*4.+scalePoint.x*3.);
    float grain=fract(sin(dot(floor(scalePoint*246.),vec3(32.3,11.4,71.5)))*2859.86);
    diffuseColor.rgb*=vec3(.9+grain*.135)+blue*vec3(.04,.045,tint*.097-.037);
    diffuseColor.rgb+=blue*vec3(.055*tint,.003,.021);
   `)
 }
 // The dorsal fin's smoke-blue enamel is banded by gold vertebral rings.
 for(let i of [8,16,34,43]){
  const r=[8,16].includes(i)?.463:i===34?.378:.257
  const b=new Batch()
  for(const d of sides)for(let j=0;j<2;j++){
   const pts=[]
   for(let k=0;k<=15;k++){
    const t=.286+2.74*k/15
    pts.push([r*d*sin(t),r*cos(t),j*.066])
   }
   b.path(pts,.024,j?gold:pale,6)
  }
  tack(bones[i],b)
 }
 return {dispose:swimmer.dispose,step(t,dt,v,turn,air,force){
  const wave=t*2.16
  haloRing.rotation.set(.27*sin(wave),.28*cos(wave),wave*.65)
  // Integrate unit tangents in both directions from the saddle. This
  // preserves distance between adjacent bones as the dragon undulates.
  bones[seat].position.set(0,0,-offset)
  for(const d of sides){
   for(let i=seat;i+d>=0&&i+d<bones.length;i+=d){
    const u=(i-seat+.5*d)*unit
    const neck=u<0?sin(PI*clamp((-u-.24)/2.45)):0
    const back=smooth((u-.29)/1.32)
    const yaw=neck*(-.41-.296*sin(wave*.61)+turn*.32)+back*((1.045+.117*v)*sin(.98*u-wave)-turn*.23)
    const pitch=neck*(-.346-.079*cos(wave-.73)-.098*force)+back*.323*cos(u*1.2-wave)
    const p=bones[i].position,q=bones[i+d].position
    q.set(p.x+unit*d*sin(yaw)*cos(pitch),p.y+unit*d*sin(pitch),p.z-unit*d*cos(yaw)*cos(pitch))
   }
  }
  for(let i=0;i<bones.length;i++){
   const p=bones[max(0,i-1)].position,q=bones[min(i+1,bones.length-1)].position
   const dx=p.x-q.x,dy=p.y-q.y,dz=p.z-q.z
   bones[i].rotation.set(-Math.atan2(dy,Math.hypot(dx,dz)),Math.atan2(dx,dz),.091*sin(wave-i*.25),'YXZ')
  }
 }}
}

export function animalModel(id,halo,remote=false){
 const root=new T.Group()
 root.name='结缘 · '+id
 const model=({crane:greatCrane,qilin,pegasus:wingedSteed,dragon:skyDragon})[id](root,halo,remote)
 if(id!=='pegasus')saddle(root,id)
 const reins=remote||id==='pegasus'?null:harness(root,id)
 root.traverse(m=>{
  if(remote){m.castShadow=false;m.receiveShadow=false;return}
  if(!m.isMesh||!m.material?.isMeshLambertMaterial)return
  const old=m.material
  m.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.61,metalness:.076,side:T.DoubleSide})
  old.dispose()
 })
 return {root,wings:model.wings,dispose:model.dispose,step(t,dt,v,q,air,force,still){
  const seat=beastSeat(id,t,v,q,still)
  model.step(t,dt,v,q,air,force,still,seat)
  reins?.(seat)
 }}
}
