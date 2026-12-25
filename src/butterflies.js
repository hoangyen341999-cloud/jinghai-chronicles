import * as T from 'three'
import {Batch} from './craft.js'
import {clamp,random,smooth,TAU} from './atlas.js'
import {meadowPlay} from './butterfly-path.js'

const {cos,sin,atan2}=Math

// A wing membrane with a deep indigo border, forked veins and iridescent
// scales. Draw this shared texture once. Wing joints and camber are 3-D.
function membrane(){
 const side=384,cv=document.createElement('canvas')
 cv.width=side;cv.height=side*1.5
 const g=cv.getContext('2d'),rng=random(88)
 g.scale(1.5,1.5)
 const stroke=(path,color,w)=>{g.strokeStyle=color;g.lineWidth=w;g.stroke(path)}
 const dot=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
 const wing=new Path2D('M8 164 Q66 102 106 79 Q167 35 220 21 Q254 12 247 42 Q235 59 235 81 Q235 106 221 113 Q223 133 205 145 Q201 161 185 166 Q169 184 152 188 L142 192 Q175 217 165 232 Q169 247 160 252 Q156 275 142 280 Q142 322 155 338 Q159 349 153 356 C133 353 119 292 107 296 Q86 309 73 285 Q39 293 40 262 C18 247 8 202 8 164Z')
 const wash=g.createRadialGradient(29,168,4,42,164,207)
 wash.addColorStop(0,'#1d2d53');wash.addColorStop(.13,'#487f9d')
 wash.addColorStop(.37,'#e8fbff');wash.addColorStop(.62,'#fff9cd')
 wash.addColorStop(.81,'#8fb1df');wash.addColorStop(1,'#24346c')
 g.fillStyle=wash;g.fill(wing);g.save();g.clip(wing)
 for(let j=0;j<3000;j++){
  g.fillStyle=j%2?'#6688bb33':'#fffcf47a'
  g.fillRect(rng()*256,rng()*330,.57+rng()*1.42,1+rng()*1.04)
 }
 const veins=new Path2D('M9 171 Q153 179 182 187 M12 172 Q111 132 121 91 M12 170 Q78 115 121 91 Q191 47 238 44 M121 91 Q161 68 248 69 M114 109 Q159 92 236 102 M91 128 Q166 117 229 136 M75 144 Q135 146 206 158 M12 171 Q42 181 59 205 L53 286 M12 171 Q71 176 82 206 Q93 249 94 308 M82 206 Q121 225 137 302 M82 206 Q131 212 165 252 M79 202 Q97 187 165 221 M54 197 Q30 234 30 271')
 stroke(veins,'#fffcebbc',5.6);stroke(veins,'#22243c',2.3)
 stroke(wing,'#14142d',39)
 stroke(wing,'#ebefff',9)
 stroke(wing,'#212039',4)
 for(const [x,y,r] of [[219,43,4],[208,50,3],[234,47,3],[225,67,6],[222,89,4],[210,116,7],[192,141,4],[171,164,5],[142,212,4],[148,235,5],[119,274,4],[90,285,4],[69,268,3],[53,257,4],[38,227,3]]){
  dot(x,y,r+1.8,'#192641');dot(x,y,r,'#fffbea')
 }
 for(const [x,y,r] of [[167,88,12],[123,250,19]]){
  dot(x,y,r+2.5,'#f6fded');dot(x,y,r,'#182741');dot(x-1,y+2,r*.74,'#d6eec4')
  dot(x,y,r*.58,'#2e37a7');dot(x,y,r*.36,'#171f36');dot(x+r*.16,y-r*.16,r*.175,'#fff')
 }
 g.restore()
 const map=new T.CanvasTexture(cv)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
 return map
}
function wingShape(s){
 const geometry=new T.PlaneGeometry(.207,.31,10,10)
 const pos=geometry.attributes.position
 for(let j=0;j<pos.count;j++){
  const u=pos.getX(j)+.1035,z=-pos.getY(j)+.0141
  pos.setXYZ(j,s*(.004+u),u*(.19-u*.53)-z*z*.7,z)
 }
 geometry.computeVertexNormals()
 return geometry
}
function thorax(){
 const b=new Batch()
 b.ball(0,0,.048,.011,.011,.067,0x1c2443,8,6)
 b.ball(0,0,-.006,.015,.016,.038,0x343257,9,6)
 b.ball(0,.006,-.041,.014,.014,.016,0x2b2248,8,5)
 for(let j=0;j<4;j++)b.ball(0,0,.032+j*.018,.0117-j*.00045,.0117-j*.00045,.003,0xffdda0,7,3)
 for(const s of [-1,1]){
  const v=[s*.033,.037,-.102]
  b.path([[s*.007,.015,-.042],[s*.015,.034,-.086],v],.0015,0x4d4152,4)
  b.ball(...v,.0031,.0031,.006,0x362441,5,3)
 }
 return b.mesh().geometry
}
const wingDyes=[0x32e8ff,0xffab33,0xff78c9,0x98e966,0xbda1ff,0xffd161,0xff8b50,0x36e8de,0xffc669,0xb9dcff]

export function butterflyGarden(scene,cat,shade,blocks,lite,camera){
 const play=meadowPlay({blocks,pairs:lite?3:5}),c=play.cat
 const group=new T.Group(),map=membrane()
 group.name='穿花 · 双蝶';scene.add(group)
 const mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x8487a6,side:T.DoubleSide,alphaTest:.34})
 // Keep each wing's own jewel colour at dusk. Only the veins and scales
 // catch the faint fill light, the dark wing margins remain outlined.
 mat.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;')
 }
 function batch(geometry,material){
  const m=new T.InstancedMesh(geometry,material,play.swarm.length)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.frustumCulled=false
  group.add(m)
  return m
 }
 const left=batch(wingShape(-1),mat),right=batch(wingShape(1),mat)
 const bodies=batch(thorax(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 for(const f of play.swarm){
  const dye=new T.Color(wingDyes[f.id])
  left.setColorAt(f.id,dye);right.setColorAt(f.id,dye)
 }
 const frame=new T.Object3D(),tilt=new T.Matrix4(),wing=new T.Matrix4()
 const paw=cat.group
 function animate(t,dt,p,options){
  const {active,reduced,night}=options
  play.step(p,dt,options)
  group.visible=active&&!reduced
  if(!active)return
  paw.position.set(c.x,c.y+.019+c.lift,c.z)
  paw.rotation.set(c.pitch,c.yaw,c.roll,'YXZ')
  shade.visible=c.y>.17
  shade.position.set(c.x,c.y+.059,c.z)
  shade.material.opacity=.57-.49*c.lift
  shade.scale.setScalar(1+.4*c.lift)
  cat.step(t,c.run,dt,{...c,reduced})
  if(!group.visible)return
  for(const f of play.swarm){
   const flap=.36+.89*sin(f.flutter)+.075*sin(2*f.flutter)
   frame.position.set(f.x,f.y+.013*cos(f.flutter),f.z)
   frame.rotation.set(.16+clamp(atan2(f.vy,4),-.57,.71),f.yaw,f.roll,'YXZ')
   const distance=frame.position.distanceTo(camera.position)
   // Keep a passing wing from obscuring the first-person lens.
   frame.scale.setScalar((.12*cos(f.id*2.57)+(f.id<2?1.09:.91))*smooth((distance-.43)*.8))
   frame.updateMatrix()
   const m=frame.matrix
   bodies.setMatrixAt(f.id,m)
   left.setMatrixAt(f.id,wing.multiplyMatrices(m,tilt.makeRotationZ(-flap)))
   right.setMatrixAt(f.id,wing.multiplyMatrices(m,tilt.makeRotationZ(flap)))
  }
  mat.emissiveIntensity=.77+night*2.37
  for(const m of [bodies,left,right])m.instanceMatrix.needsUpdate=true
 }
 return {animate,play,dispose(){for(const m of [bodies,left,right])m.dispose()}}
}
