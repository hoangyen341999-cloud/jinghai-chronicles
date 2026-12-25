import * as T from 'three'
import {Batch} from './craft.js'
import {random,TAU,clamp,smooth} from './atlas.js'
const {cos,sin,abs,hypot,PI}=Math
const polar=(a,r,z=0)=>[r*cos(a),r*sin(a),z]

function enamel(size,width,paint){
 const board=document.createElement('canvas')
 board.width=width;board.height=size
 const g=board.getContext('2d')
 g.translate(width/2,size/2);g.textAlign='center';g.textBaseline='middle'
 paint(g)
 const map=new T.CanvasTexture(board)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function inscription(dark,revealed){
 const metal=dark?'#ffae53':'#ffe497'
 return enamel(1024,1024,g=>{
  g.scale(4,4)
  g.shadowBlur=4;g.shadowColor=dark?'#ff542f':'#32ecff'
  g.fillStyle=metal;g.strokeStyle=metal;g.lineWidth=.38
  for(const radius of [90,91.4,106,119,120.5]){
   g.beginPath();g.arc(0,0,radius,0,TAU);g.stroke()
  }
  for(let i=0;i<144;i++){
   g.save();g.rotate(i*TAU/144)
   g.fillRect(-.24,107,.48,i%6===0?10.5:i%3===0?7.5:3)
   g.restore()
  }
  const words=dark?(revealed?'乾坎艮震巽離坤兌':'火照深岩月映长空'):'子丑寅卯辰巳午未申酉戌亥'
  for(let i=0;i<words.length;i++){
   g.save();g.rotate(TAU*i/words.length)
   g.font='bold 10px "Songti SC",serif'
   g.fillStyle='#ffe7a5';g.fillText(words[i],0,-98.5)
   for(const s of [-1,1]){
    g.beginPath();g.moveTo(s*7,-98);g.lineTo(s*18,-96.65);g.lineTo(s*21,-95.5);g.stroke()
   }
   g.rotate(PI/words.length)
   g.fillStyle=dark?'#ff7948':'#9bfff5'
   g.translate(0,-98);g.rotate(PI/4);g.fillRect(-1.53,-1.53,3.06,3.06);g.restore()
  }
 })
}
function tablet(dark,seal){
 return enamel(seal?640:168,seal?208:768,g=>{
  const w=seal?98:374,h=seal?311:78
  g.fillStyle=seal?'#942811':dark?'#44180e':'#062439'
  g.strokeStyle='#ffce79';g.lineWidth=5
  g.beginPath()
  for(const [a,b] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
   const p=[a*(w-24),b*h],q=[a*w,b*(h-24)]
   for(const pt of a===b?[q,p]:[p,q])g.lineTo(...pt)
  }
  g.closePath();g.fill();g.stroke()
  g.lineWidth=2;g.strokeRect(-w+14,-h+14,w*2-28,h*2-28)
  g.fillStyle='#ffe8b6';g.shadowBlur=12;g.shadowColor=dark?'#ff7535':'#0ac8e1'
  if(seal){
   g.font='bold 129px "Songti SC",serif'
   g.fillText('鎮',0,-22)
   g.lineWidth=7
   for(const s of [-1,1]){
    g.beginPath();g.moveTo(0,s*84)
    for(const [x,y] of [[46,146],[-40,126],[0,196],[42,131],[-43,147],[0,83],[0,248],[-31,227],[0,274],[31,227]])g.lineTo(x,y*s)
    g.stroke()
   }
  }else{
   g.font='bold 94px "Songti SC",serif'
   const title=dark?'镇妖窟':'时空之门'
   Array.from(title).forEach((c,i)=>g.fillText(c,(i-(title.length-1)*.5)*123,6))
   for(const s of [-1,1]){
    g.save();g.translate(306*s,0);g.rotate(PI/4)
    g.fillRect(-10,-10,20,20);g.strokeRect(-21,-21,42,42);g.restore()
   }
  }
 })
}
// A receding polar field with strands of light and drifting stars. The point
// of escape moves slightly with the viewer, giving the gateway an inner depth.
function passage(dark){
 return new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,
  uniforms:{clock:{value:0},fade:{value:1},horizon:{value:new T.Vector2()},ember:{value:dark?1:0}},
  vertexShader:`varying vec2 v;
   void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;
  uniform float clock,fade,ember;
  uniform vec2 horizon;
  float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
  void main(){
   float t=clock,r=length(v);
   if(r>1.)discard;
   vec2 u=v-horizon*(1.-r*r);
   float d=length(u),angle=atan(u.y,u.x);
   float wave=angle*3.+5.*d+t*.26;
   float w=sin(wave+1.28*sin(4.*angle-6.*d+t*.17));
   float mist=sin(8.*d+1.24*w-t*.46)*.5+.5;
   float glow=.52*pow(mist,3.)+.22*pow(.5+.5*sin(d*31.+2.*w+3.*angle-t),8.);
   float lines=pow(.5+.5*sin(124.*d+18.*w-1.4*t),16.)*.17;
   vec3 ink=mix(vec3(.005,.016,.069),vec3(.040,.002,.008),ember);
   vec3 lit=mix(vec3(.046,.75,1.),vec3(1.,.144,.014),ember);
   vec3 hot=mix(vec3(.42,1.,.86),vec3(1.,.55,.072),ember);
   vec3 color=ink+lit*(glow*glow+lines*glow)*1.8;
   vec2 stars=v*53.;
   float seed=hash(floor(stars));
   color+=hot*step(.963,seed)*(1.-smoothstep(0.,.21,length(fract(stars)-.5)))*(1.+.55*sin(t+seed*161.));
   float core=exp(-d*9.);
   color=mix(color,ink,smoothstep(.65,.78,r));
   color+=lit*(pow(r,15.)*.57+1.35*exp(-abs(r-.675)*47.));
   color+=hot*(core*2.+.16*exp(-abs(r-.874)*150.));
   gl_FragColor=vec4(color,fade*(.87+.12*smoothstep(.44,.75,r))*(1.-smoothstep(.97,1.,r)));
   #include <colorspace_fragment>
  }`
 })
}
function gate(scene,halo,dark,revealed=false){
 const root=new T.Group(),wheel=new T.Group(),rim=new Batch(),gems=new Batch()
 const radius=dark?1.66:2.24,gold=dark?0xf09239:0xffd683,stone=dark?0x451523:0x106279
 const shine=dark?0xff792f:0x6dfff6,seed=random(dark?17:11)
 root.position.set(...(dark?[29.26,17.01,81.91]:[88,71.63,-114.6]))
 root.rotation.y=dark?.81:0
 root.scale.setScalar(radius);root.add(wheel);scene.add(root)
 const mat=map=>new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false})
 function card(parent,geo,material,z,order){
  const m=new T.Mesh(geo,material);m.position.z=z;m.renderOrder=order;parent.add(m);return m
 }
 const vortex=card(root,new T.PlaneGeometry(2,2),passage(dark),-.05,1)
 const markings=inscription(dark,revealed)
 const face=card(wheel,new T.PlaneGeometry(2,2),mat(markings),.013,2)
 const title=card(root,new T.PlaneGeometry(1.12,.245),mat(tablet(dark,false)),.104,6)
 title.position.y=1.175
 // Split cast-metal ribs and enamel inlays, with an independently rotating dial.
 for(const [r,w,color] of [[.955,.037,stone],[.972,.013,gold],[.944,.009,gold],[.689,.009,gold]]){
  for(let i=0;i<100;i++)rim.rod(polar(i*TAU/100,r),polar((i+1)*TAU/100,r),w,w,color,6,false)
 }
 const count=dark?8:12
 for(let i=0;i<count;i++){
  const a=i*TAU/count,tip=dark?1.095:1.045
  const hub=polar(a,.953,.064)
  for(const s of [-1,1]){
   const points=[polar(a,tip,.01),polar(a+s*.069,.967,.029),polar(a+s*.036,.913,.05),polar(a,.868,.054)]
   rim.tile(...points,stone)
   rim.path(points,.009,gold)
   if(!dark){
    const arc=Array.from({length:14},(_,j)=>polar(a+s*(.06+.016*j),.99+.04*sin(j*PI/13),.017))
    rim.path(arc,.0058,gold,4)
   }
  }
  gems.ball(...hub,.027,.027,.036,shine)
  if(i%2===0)gems.rod(polar(a,.662,.025),polar(a,.614,.025),.013,0,shine,5)
 }
 // Pendants clear the path. Thread and beads are separate from the moving dial.
 for(const s of [-1,1]){
  const x=1.11*s,h=dark?-.16:.19
  const arm=[[.913*s,.31,.018],[1.053*s,.335,.041],[x,.425,.017],[1.153*s,.365,.012]]
  rim.path(arm,.011,gold)
  rim.rod([x,.4,.02],[x,h,.02],.004,.004,gold)
  gems.ball(x,.414,.024,.031,.031,.036,shine)
  for(let i=0;i<3;i++)rim.ball(x,h-i*.034,.021,.016,.014,.016,gold)
  for(const d of [-1,1]){
   const line=[[x,h-.068,.033],[x+d*.078,h-.175,.028],[x,h-.279,.033]]
   rim.path(line,.009,gold)
   rim.path([[x,h-.094,.033],[x+d*.043,h-.175,.028],[x,h-.254,.033]],.006,gold)
  }
  gems.ball(x,h-.174,.036,.028,.056,.038,shine)
  for(let i=-4;i<=4;i++){
   const points=Array.from({length:8},(_,j)=>[x+s*(.028*sin(j*.82)+i*.0015*j),h-.279-j*.045-.009*cos(i*1.4),.018+.016*sin(i+j*.44)])
   rim.path(points,.005,i%2?gold:stone,4)
  }
 }
 if(dark){
  // Two crossed bronze chains fasten the central seal to four anchor rings.
  for(const s of [-1,1])for(let i=-12;i<=12;i++){
   const a=i*.052
   const points=Array.from({length:11},(_,k)=>{
    const t=k*TAU/10,u=.069*cos(t),v=.025*sin(t)*(i%2?.45:1)
    return [a+u-v,s*(a+u+v)-.061*(1.-a*a*2),.083+.018*sin(t)]
   })
   rim.path(points,.011,i%2?0xc67b35:0xffce67,5)
  }
  card(root,new T.PlaneGeometry(.25,.81),mat(tablet(true,true)),.151,5).rotation.z=-.105
 }else{
  // A brass armillary and a constellation of nine pearls mark the nine passages.
  for(const tilt of [-.34,.34]){
   const orbit=new Batch()
   orbit.path(Array.from({length:101},(_,i)=>polar(i*TAU/100,.83)),.0045,gold,5)
   const ring=orbit.mesh(new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}),false,false)
   ring.rotation.set(tilt,tilt*.52,0);ring.renderOrder=3;wheel.add(ring)
  }
  for(let i=0;i<9;i++)gems.ball(...polar(i*TAU/9,.416,.03),.015,.015,.014,0xffeebc)
  for(let i=0;i<9;i++)gems.rod(polar(i*TAU/9,.416,.03),polar((i+4)*TAU/9,.416,.03),.0016,.0016,0xffdf93,4,false)
 }
 const frame=rim.mesh(new T.MeshStandardMaterial({vertexColors:true,metalness:.21,roughness:.34,side:T.DoubleSide,transparent:true}),false,false)
 frame.renderOrder=3;root.add(frame)
 const jewels=gems.mesh(new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}),false,false)
 jewels.renderOrder=4;root.add(jewels)
 const footprint=card(root,new T.PlaneGeometry(1.72,1.72),mat(markings),0,2)
 footprint.position.y=dark?-1.114:-1.118;footprint.rotation.x=-PI/2
 const pool=mat(halo);pool.color.set(shine);pool.blending=T.AdditiveBlending
 const groundLight=card(root,new T.PlaneGeometry(2.64,2.64),pool,0,1)
 groundLight.position.y=footprint.position.y-.008;groundLight.rotation.x=-PI/2
 const haloMat=mat(halo);haloMat.blending=T.AdditiveBlending;haloMat.color.set(shine)
 const glint=card(root,new T.PlaneGeometry(1.29,1.29),haloMat,.076,4)
 const sparks=new T.BufferGeometry(),data=new Float32Array(78*3)
 sparks.setAttribute('position',new T.BufferAttribute(data,3))
 for(let i=0;i<data.length;i+=3){
  const [x,y,z]=polar(seed()*TAU,.74+seed()*.49,.05+seed()*.22)
  data[i]=x;data[i+1]=y;data[i+2]=z
 }
 const dust=new T.Points(sparks,new T.PointsMaterial({color:shine,size:.082,transparent:true,map:halo,depthWrite:false,blending:T.AdditiveBlending}))
 dust.renderOrder=4;root.add(dust)
 const materials=[]
 root.traverse(o=>{if(o.material)materials.push(o.material)})
 const eye=new T.Vector3()
 let ready=false
 return {
  reveal(value){
   if(revealed===value)return
   revealed=value;face.material.map.dispose();face.material.map=inscription(dark,value)
  },
  step(p,cam,time,hidden){
   const d=hypot(root.position.x-p.x,root.position.y-p.y-1.35,root.position.z-p.z)
   root.visible=!hidden&&d<48;ready=false
   if(!root.visible)return
   root.worldToLocal(eye.copy(cam.position))
   // Dissolve before the aperture can come between the hero and the camera.
   const side=sin(root.rotation.y)*(p.x-root.position.x)+cos(root.rotation.y)*(p.z-root.position.z)
   const through=smooth(clamp((Math.sign(eye.z)*side+.18)/1.56))
   const fade=smooth(clamp((48-d)/19))*through*smooth(clamp((abs(eye.z)-.16)/.84))
   if(fade<.005){root.visible=false;return}
   for(const m of materials)m.opacity=fade
   const u=vortex.material.uniforms
   u.clock.value=time;u.fade.value=fade
   u.horizon.value.set(clamp(-eye.x*.031,-.18,.18),clamp(-eye.y*.031,-.18,.18))
   wheel.rotation.z=time*(dark?-.055:.071)
   dust.rotation.z=time*(dark?.112:-.106)
   footprint.rotation.z=-wheel.rotation.z
   pool.opacity=fade*(dark?.78:.51)
   glint.material.opacity=fade*(dark?.17:.39)*(.91+.09*sin(time*1.5))
   // The name remains legible when returning from the opposite direction.
   title.rotation.y=eye.z<0?PI:0
   ready=d<7.8&&fade>.55
  },
  pick(ray,limit){
   if(!ready)return
   const hit=ray.intersectObject(vortex,false)[0]
   if(hit&&hit.distance<limit&&hypot(hit.uv.x-.5,hit.uv.y-.5)<.49)return dark?'abyss':'nine'
   const plaque=ray.intersectObject(title,false)[0]
   if(plaque&&plaque.distance<limit)return dark?'abyss':'nine'
  }
 }
}
export function portals(scene,halo,shown=false){
 // Build the two decorative scenes only when approaching their districts.
 let sky,fire
 return {
  reveal(value){shown=value;fire?.reveal(shown)},
  step(p,cam,t,hidden){
   if(!hidden){
    if(!sky&&hypot(p.x-88,p.y-69,p.z+114.6)<56)sky=gate(scene,halo,false)
    if(!fire&&hypot(p.x-29.26,p.y-15,p.z-81.91)<56)fire=gate(scene,halo,true,shown)
   }
   sky?.step(p,cam,t,hidden);fire?.step(p,cam,t,hidden)
  },
  pick(ray,limit=Infinity){return sky?.pick(ray,limit)||fire?.pick(ray,limit)}
 }
}
