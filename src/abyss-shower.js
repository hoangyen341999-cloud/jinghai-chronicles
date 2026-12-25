import * as T from 'three'
import {clamp,TAU,smooth,random} from './atlas.js'
import {keepers} from './abyss-vault.js'
const {sin,cos,PI,pow}=Math
const add={blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false}
export function shower(scene,glow,reduced){
 const root=new T.Group(),rnd=random(391)
 scene.add(root);root.visible=false
 const chip=new T.OctahedronGeometry(.31),gold=new T.MeshPhongMaterial({color:0xffed9b,emissive:0xff9829,shininess:122,specular:0xffeeae,flatShading:true})
 const gem=gold.clone()
 const hoop=new T.TorusGeometry(.39,.017,5,32)
 const column=new T.PlaneGeometry(1,1).translate(0,.5,0)
 const shine=new T.ShaderMaterial({...add,side:T.DoubleSide,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;
  void main(){float x=abs(v.x-.5)*2.;
   gl_FragColor=vec4(1.,.82,.21,(exp(-14.*x)+.45*exp(-4.*x))*(1.-v.y)*(1.-v.y));}`})
 const drops=Array.from({length:14},(_,i)=>{
  const group=new T.Group(),jewel=new T.Mesh(chip,gem)
  const bar=new T.Mesh(column,shine),circle=new T.Mesh(hoop,gold)
  const halo=new T.Sprite(new T.SpriteMaterial({...add,map:glow,color:0xffb641}))
  halo.scale.setScalar(2.6);jewel.scale.y=1.56
  circle.rotation.x=.59;group.add(circle,jewel,halo);root.add(group,bar)
  return {group,jewel,circle,bar,halo}
 })
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(add),reduced?0:148)
 sparks.frustumCulled=false;sparks.visible=false;scene.add(sparks)
 const ray=new T.Object3D(),seeds=Array.from({length:sparks.count},(_,i)=>{
  sparks.setColorAt(i,new T.Color([0xffffba,0xff9e52,0xa5ecff][i%3]))
  return [rnd()*TAU,.25+rnd()*.75,rnd()-.5,rnd()]
 })
 let last=0,flash=-1,struck=0
 const ring=new T.Mesh(new T.RingGeometry(.951,1,96),new T.MeshBasicMaterial({...add,color:0xffdc83,side:T.DoubleSide}))
 ring.rotation.x=-PI/2;ring.visible=false;scene.add(ring)
 return (g,t)=>{
  const win=g.done==='win'&&g.loot,age=g.fallen
  root.visible=!!win&&age<2.48
  if(g.impact>last){flash=t;struck=g.power||g.stagger?1.5:1}
  last=g.impact
  const a=win?age*.67:(t-flash)*3.4
  sparks.visible=!reduced&&a<1
  if(sparks.visible){
   const r=win?6:1.7*struck
   sparks.count=win?148:26
   for(let j=0;j<sparks.count;j++){
    const [angle,speed,d,h]=seeds[j],k=r*speed*pow(a,.72),s=(1-a)*(.018+.036*h)
    ray.position.set(cos(angle)*k,3.58+sin(angle)*k*.73-a*a*r*.38,-5+k*(.5+d))
    ray.rotation.set(0,0,angle);ray.scale.set(s*(1+9*h),s,s)
    ray.updateMatrix();sparks.setMatrixAt(j,ray.matrix)
   }
   sparks.instanceMatrix.needsUpdate=true
  }
  ring.visible=!!win&&age<1.42&&!reduced
  if(ring.visible){
   ring.position.set(0,.2,-1.7);ring.scale.setScalar(1+age*6)
   ring.material.opacity=1-age/1.42
  }
  if(!root.visible)return
  const {shards,gems,newGem}=g.loot,n=shards+gems+Number(newGem)
  gem.emissive.set(keepers[g.boss].tone).multiplyScalar(.78)
  for(let i=0;i<drops.length;i++){
   const {group,jewel,bar,circle,halo}=drops[i],rare=i<gems,dt=age-i*.033
   bar.visible=group.visible=i<n&&dt>0
   if(!group.visible)continue
   const u=reduced?1:clamp(dt/.89),v=reduced?0:smooth(clamp((dt-1.54)/.57))
   const dx=(i-(n-1)*.5)*Math.min(1.67,9.2/n)
   const x=dx*u,z=-5.9+u*(6.7-.11*dx*dx)
   const y=3.83-2.83*u+(reduced?0:sin(PI*u)*(1.8+1.1*sin(i*19))+.16*sin(t*4+i))
   group.position.set(x+(g.x-x)*v,y+v*(1-y)+sin(v*PI),z+v*(g.z-z))
   group.rotation.y=reduced?0:dt*3.8+i
   group.scale.setScalar((1-v*.98)*(rare?1.35:1))
   jewel.material=rare?gold:gem;circle.visible=rare||newGem&&i===n-1
   bar.position.set(x,.05,z);bar.scale.set(rare?2.2:1.5,(rare?8:4.8)*(1-v)*u,1)
   halo.material.color.set(rare?'#ffbc37':keepers[g.boss].tone)
  }
 }
}
