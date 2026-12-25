import * as T from 'three'
import {Batch,lantern} from './craft.js'
import {shore} from './sword-shore.js'
import {random,TAU} from './atlas.js'
const {PI,sin,cos,max}=Math
const brass=0xd99f54,pearl=0xffe6a4,teal=0x156877,ash=0x273b56
export function paint(w,h,draw){
 const c=document.createElement('canvas')
 c.width=w;c.height=h;draw(c.getContext('2d'))
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return map
}
export function floorMap(stone){
 return paint(1536,1536,c=>{
  const r=random(719)
  c.translate(768,768)
  const g=c.createRadialGradient(0,0,18,0,0,775)
  g.addColorStop(0,'#2d7581');g.addColorStop(.31,'#216277')
  g.addColorStop(.42,'#284e6c');g.addColorStop(1,'#132946')
  c.fillStyle=g;c.fillRect(-768,-768,1536,1536)
  if(stone){
   c.save()
   c.globalAlpha=.89
   c.globalCompositeOperation='soft-light'
   for(let i=-1;i<1;i++)for(let j=-1;j<1;j++)c.drawImage(stone,i*768,j*768,768,768)
   c.globalCompositeOperation='multiply'
   c.globalAlpha=.52
   for(let i=-1;i<1;i++)for(let j=-1;j<1;j++)c.drawImage(stone,i*768,j*768,768,768)
   c.restore()
  }
  c.globalAlpha=.66
  const ring=(radius,color,w=2)=>{
   c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,radius,0,TAU);c.stroke()
  }
  const curve=(d,k,w=1)=>{c.lineWidth=w;c.strokeStyle=k;c.stroke(new Path2D(d))}
  for(let i=0;i<24;i++){
   c.rotate(TAU/24)
   for(let j=0;j<3;j++){
    c.fillStyle='rgba(22,73,102,'+r()*.36+')'
    const R=450+j*115
    c.beginPath();c.arc(0,0,R,0,TAU/24);c.lineTo(0,0);c.fill()
    c.lineWidth=2;c.strokeStyle='#082f4c';c.stroke()
   }
   curve('M344 4 L378 4 L387 27 L400 30 L395 2 L414 2','#eece98',2)
   curve('M337 21 L377 36 L366 44 L354 29 L369 31','#dfaed1')
   curve('M433 0 L478 19 522 0 468 -19 Z','#6594a6',2)
   curve('M440 56 Q655 5 745 62 M446 55 Q673 1 748 44','#41889e')
  }
  for(const d of [171,242,268,315,326,333,425,432,598,710,718,748])ring(d,d===425||d===326?'#edce92':'#76929b',d===326?6:2)
  ring(332,'#6f4d3c',2)
  for(let j=0;j<16;j++){
   c.rotate(PI/8)
   curve('M0 0 Q 46 -73 0 -218 Q -46 -73 0 0','#7cafaf',3)
   curve('M0 -144 L13 -202 L0 -295 L-13 -202 Z','#d4ad72',2)
   curve('M0 -224 L0 -308 M0 -202 L0 -156','#e5ca85',3)
   c.beginPath();c.arc(0,-300,4,0,TAU);c.fillStyle='#debf7b';c.fill()
  }
  for(let j=0;j<12;j++){
   ring(64+j*3,'#d8b77c',1)
   c.rotate(PI/6);curve('M-11 0 L0 -62 L11 0','#fff5ba',2)
  }
  c.globalAlpha=1
  for(let j=0;j<214;j++){
   const d=r()*TAU,v=458+301*r()
   c.save();c.translate(sin(d)*v,cos(d)*v);c.rotate(r()*TAU)
   c.beginPath();c.ellipse(0,0,4+r()*3,1+r()*2,0,0,TAU)
   c.fillStyle=r()<.5?'#efa4b1bc':'#f6e0be89';c.fill();c.restore()
  }
  for(let j=0;j<26000;j++){
   c.fillStyle=r()<.5?'#c6e4e918':'#17244726'
   c.fillRect(r()*1536-768,r()*1536-768,r()*11,r()*5)
  }
 })
}
export function garden(scene,im,glow){
 const b=new Batch(),ground=new Batch(),grove=new Batch(),petal=random(332)
 const water=shore(scene,glow)
 const map=floorMap(im?.slate)
 const deck=new T.Mesh(new T.CircleGeometry(6.2,112),new T.MeshPhongMaterial({map,bumpMap:map,bumpScale:.085,specular:0x21304b,shininess:45,emissive:0x030c14}))
 deck.receiveShadow=true
 deck.material.map.anisotropy=4;deck.rotation.x=-PI/2;scene.add(deck)
 ground.pole(0,-3.2,0,3.19,5.99,ash,6.19,98)
 for(let i=0;i<6;i++)ground.pole(0,-.07-i*.24,0,.033,6.2-.017*i,i?teal:brass,6.205-.017*i,92)
 const lamp=(x,y,z,scale)=>{
  const light=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,color:0xff994f,depthWrite:false,opacity:.68,blending:T.AdditiveBlending}))
  light.position.set(x,y,z+.15);light.scale.setScalar(scale);scene.add(light)
 }
 for(let i=12;i<24;i++){
  let a=i*TAU/24,x=6.19*cos(a),z=6.19*sin(a)
  ground.rod([x,-.05,z],[6.22*cos(a+TAU/24),-.05,6.22*sin(a+TAU/24)],.085,.085,brass,7)
 }
 for(let s of [-1,1]){

  for(let i=0;i<9;i++){
   const x=s*(1.72+.56*i),z=-Math.sqrt(max(1,6.23**2-x*x))-.2
   b.pole(x,-.57,z,1.14,.1,0x6e3034,.086,9)
   b.pole(x,.49,z,.054,.122,brass,.127,9)
   b.cub(x,.68,z,.163,.25,.167,0xffb456)
   b.pole(x,.8,z,.11,.178,ash,.03,5)
   b.ball(x,.92,z,.04,.05,.04,pearl,7,4)
   lamp(x,.69,z,1.15)
   if(i<8){
    const d=s*(1.72+.56*(i+1)),e=-Math.sqrt(max(1,6.23**2-d*d))-.2
    for(const y of [.16,.41])b.rod([x,y,z],[d,y,e],.042,.042,y>.2?0xa44e36:ash,6)
   }
  }
  const foot=[s*5.31,-.37,-3.37],bend=[s*4.76,1.7,-3.57]
  b.rod(foot,bend,.31,.21,0x532937,8)
  const top=[s*5.27,3.33,-3.51]
  b.rod(bend,top,.22,.09,0x4d2637,8)
  for(let j=0;j<8;j++){
   const root=j%2===0?bend:top,u=j/7
   const joint=[s*(4.03+petal()),2.58+j%2*.86,-3.14-petal()*1.63]
   const end=[s*(2.26+3.94*u),2.67+petal()*.38+j%2*.62,-2.98-petal()*1.38]
   b.rod(root,joint,.128,.092,0x462438)
   b.rod(joint,end,.09,.025,0x492839)
   if(j===2||j===4){
    const [x,y,z]=end
    const drop=j===2?.52:.84
    b.pole(x,y-drop+.17,z,drop,.014,brass)
    lantern(b,x,y-drop,z,.92)
    lamp(x,y-drop,z+.26,1.2)
   }
   for(let n=0;n<10;n++){
    const x=end[0]+petal()-.56,y=end[1]-.42+petal()*.47,z=end[2]+petal()-.4
    const size=.59+petal()*.7
    grove.tile([x-size,y,z],[x+size,y,z],[x+size,y+size*1.89,z+.29],[x-size,y+size*1.89,z+.29],0xffb4cc,[.005,.005,.494,.494])
   }
  }

 }
 scene.add(b.mesh(null,true,false),ground.mesh(null,false,false))
 if(im?.bough){
  const tex=new T.Texture(im.bough)
  tex.needsUpdate=true;tex.colorSpace=T.SRGBColorSpace
  scene.add(grove.mesh(new T.MeshLambertMaterial({vertexColors:true,map:tex,emissive:0x5a2529,alphaTest:.39,side:T.DoubleSide}),false,false))
 }
 const petals=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xffb2ab}),84)
 const dummy=new T.Object3D()
 const seeds=Array.from({length:petals.count},()=>[petal(),petal(),petal(),petal()])
 scene.add(petals)
 return t=>{
  water(t)
  for(let i=0;i<seeds.length;i++){
   const [a,c,d,q]=seeds[i],f=(a+t*(.066+.033*q))%1
   dummy.position.set((c-.5)*11.5+sin(6*f+2*q)+.96*f,4.2*(1-f),d*6.8-4.71)
   dummy.rotation.set(f*11+q,5*a+t,t*1.3)
   dummy.scale.set(.021+q*.01,.003,.012+q*.009)
   dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix)
  }
  petals.instanceMatrix.needsUpdate=true
 }
}
export function blade(hand,enemy,glow){
 const base=new T.Group();hand.add(base);base.position.set(.002,-.049,-.006)
 const b=new Batch(),color=enemy?0x72daff:0xffde86
 b.pole(0,-.215,0,.342,.024,ash)
 for(let j=0;j<9;j++)b.pole(0,-.18+.031*j,0,.009,.026,j%2?teal:brass)
 b.ball(0,-.211,0,.044,.04,.04,brass)
 b.ball(0,-.225,0,.026,.042,.027,color)
 b.pole(0,.084,0,.092,.043,brass,.03)
 for(const d of [-1,1]){
  b.rod([0,.128,0],[.161*d,.18,0],.049,.019,brass,8)
  b.ball(.163*d,.18,0,.02,.021,.021,pearl)
  b.ball(0,.139,.036*d,.035,.045,.014,teal)
  b.ball(0,.143,.051*d,.02,.029,.008,color)
 }
 const metal=new Batch()
 for(let s of [-1,1])for(let d of [-1,1]){
  metal.tile([0,.187,.02*s],[.044*d,.187,0],[.024*d,1.061,0],[0,1.061,.01*s],d===s?color:0xe5f8ff)
  metal.tile([0,1.061,.01*s],[.024*d,1.061,0],[0,1.236,0],[0,1.236,0],0xffffff)
 }
 metal.rod([0,.176,0],[0,1.22,0],.014,.003,0xffffff,4)
 base.add(b.mesh(null,false,false),metal.mesh(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),false,false))
 const sparkle=new T.Sprite(new T.SpriteMaterial({color,map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 base.add(sparkle);sparkle.position.set(0,1.226,0)
 const thread=new Batch()
 thread.pole(0,-.197,0,.211,.009,0xf3bc72)
 thread.ball(0,-.18,0,.025,.034,.023,brass)
 thread.pole(0,-.37,0,.175,.037,enemy?0x40dbbf:0xe83619,.012,9)
 const tassel=thread.mesh(null,false,false);base.add(tassel);tassel.position.set(0,-.22,0)
 return {base,tassel,sparkle}
}
export function afterimage(scene,enemy){
 const geometry=new T.BufferGeometry(),fade=[],verts=[],index=[]
 const n=13
 for(let i=0;i<n;i++){
  for(let j=0;j<2;j++){
   verts.push(0,0,0)
   fade.push(1-i/n,j)
  }
  if(i){const k=i*2;index.push(k,k+1,k-1,k,k-1,k-2)}
 }
 const attr=new T.Float32BufferAttribute(verts,3)
 geometry.setAttribute('position',attr)
 geometry.setAttribute('uv',new T.Float32BufferAttribute(fade,2))
 geometry.setIndex(index)
 const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,
  uniforms:{tint:{value:new T.Color(enemy?0x73e8ff:0xffad56)},gain:{value:0}},
  vertexShader:'varying vec2 a; void main(){a=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 a;uniform vec3 tint;uniform float gain;
   void main(){
    float ray=smoothstep(.34,1.,a.y);
    vec3 k=mix(tint,vec3(1.),pow(ray,9.));
    gl_FragColor=vec4(k,gain*a.x*a.x*a.y*(.6+ray*.39));
    #include <colorspace_fragment>
   }`})
 const obj=new T.Mesh(geometry,mat);obj.frustumCulled=false;scene.add(obj)
 const point=new T.Vector3()
 return (base,gain)=>{
  attr.array.copyWithin(6,0,attr.array.length-6)
  for(let j=0;j<2;j++){
   point.set(0,j?1.251:.22,0)
   base.localToWorld(point)
   attr.setXYZ(j,point.x,point.y,point.z)
  }
  if(gain<.002)for(let f=1;f<n;f++)attr.array.copyWithin(f*6,0,6)
  attr.needsUpdate=true;mat.uniforms.gain.value=gain;obj.visible=gain>.001
 }
}

// Each rival has a recognizable silhouette. The novice keeps the woven hat.
// Match the two masters' crown and streamers to the color of the cloak.
export function regalia(head){
 const plume=new Batch(),knot=new Batch()
 const snow=0xe4f9ff,cool=0x75dfea,night=0x234575
 for(const side of [-1,1]){
  const x=side*.148
  for(let j=0;j<3;j++){
   const a=[x,.107,.014]
   const b=[x+side*(.022+j*.009),.195-.049*j,.174]
   const tip=[x+side*.023,.377-.114*j,.286+.046*j]
   plume.rod(a,b,.022,.048,j===1?cool:snow)
   plume.rod(b,tip,.048,.002,j===1?cool:snow)
   plume.path([[x+side*.022,.107,.014],[b[0]+side*.042,b[1],b[2]],tip],.005,night)
  }
  plume.rod([x,.108,.01],[x*.38,.146,-.136],.014,.013,brass)
  plume.ball(x,.105,.014,.042,.049,.046,brass)
  plume.ball(x+side*.015,.107,.014,.043,.032,.03,night)
  plume.ball(x+side*.052,.109,.004,.016,.019,.018,cool)
  plume.rod([x,.081,.016],[x,.033,.031],.006,.004,pearl)
  plume.ball(x,.025,.031,.013,.025,.013,cool)
 }
 knot.pole(0,.169,.099,.102,.081,brass,.046,14)
 knot.ball(0,.292,.101,.078,.083,.078,0x2c1c2c,18,12)
 knot.pole(0,.25,.101,.041,.081,0x674090,.08,18)
 knot.pole(0,.264,.101,.009,.083,pearl,.083,18)
 knot.rod([-.172,.299,.1],[.143,.275,.1],.009,.005,brass)
 knot.ball(-.17,.302,.1,.022,.025,.024,pearl)
 knot.rod([-.17,.302,.1],[-.17,.223,.1],.003,.003,brass)
 knot.ball(-.17,.223,.1,.013,.022,.013,0xc280e8)
 const ribbon=new Batch()
 for(const side of [-1,1]){
  const s=side===1?.6:.45
  const p=(u,k)=>[side*(.015+u*.095),-.205*u+.046*sin(u*6)+k*.021*(1-.65*u),s*u]
  for(let n=0;n<16;n++){
   const u=n/16,v=u+1/16
   ribbon.tile(p(u,-1),p(u,1),p(v,1),p(v,-1),n===14?pearl:0x8752c9)
   ribbon.rod(p(u,-1),p(v,-1),.002,.002,brass,4)
  }
 }
 const silk=ribbon.mesh(),top=knot.mesh(),wing=plume.mesh()
 silk.position.set(0,.258,.14);top.add(silk)
 head.add(top,wing)
 return (foe,t,attack)=>{
  top.visible=foe===1;wing.visible=foe===2
  silk.rotation.x=.12*sin(3.21*t)-attack*.42
 }
}

