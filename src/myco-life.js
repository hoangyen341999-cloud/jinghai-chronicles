import * as T from 'three'
import {random,TAU} from './atlas.js'
import {Batch} from './craft.js'
import {floor} from './myco-design.js'
const {PI,sin,cos,atan2}=Math

// Scale dust: each particle remains anchored to a parent fungus. Their slow
// upward spiral wraps at zero opacity, so pausing time freezes the whole cloud.
export function motes(scene,uniforms,maps,lite){
 const rand=random(5161),positions=[],colors=[],attr=[]
 function point(x,y,z,s,c){
  const tint=new T.Color(c)
  positions.push(x,y,z);colors.push(tint.r,tint.g,tint.b);attr.push(rand()*19,s,.11+.28*rand())
 }
 const n=lite?1050:2900
 for(let j=0;j<n;j++){
  const a=rand()*TAU,r=rand()**.57*47,X=sin(a)*r,Z=cos(a)*r
  const y=floor(X,Z),color=[0xffca56,0x76ffc9,0xddcbff,0x88deff,0xf8c486][j%5]
  const h=j%3?.19+rand()*.63:rand()*16
  point(X,y+h,Z,.085+rand()**2*.34,color)
 }
 for(let i=0;i<18;i++){
  const p=maps.fungi[i]
  for(let j=0;j<(lite?20:45);j++){
   const a=rand()*TAU,r=(.42+rand()*.71)*p.r
   point(p.x+sin(a)*r,p.capY-p.depth-.7-rand()*.5*p.h,p.z+r*cos(a),rand()*.23+.079,j%2?0x8effe2:0xf8d598)
  }
 }
 const g=new T.BufferGeometry(),ratio={value:1},size=new T.Vector2()
 for(const [k,arr] of [['position',positions],['color',colors],['drift',attr]])g.setAttribute(k,new T.Float32BufferAttribute(arr,3))
 const dust=new T.Points(g,new T.ShaderMaterial({
  uniforms:{...uniforms,ratio},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,
  vertexShader:`
   uniform float t,night,ratio;
   varying vec3 shade;
   varying float gain;
   attribute vec3 drift;
   void main(){
    float phase=drift.x+t*drift.z,f=fract(phase*.21);
    vec3 p=position+vec3(.28*sin(phase*2.5),f*1.22+.11*sin(phase*1.9),.36*cos(phase*1.6));
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    float d=-mv.z;
    shade=color;
    gl_PointSize=clamp(ratio*drift.y/max(.2,d),1.5,58.);
    gain=(.53+.37*night)*sin(f*3.14159)*(.73+.27*cos(phase*7.))*smoothstep(.24,1.26,d)*(1.-smoothstep(27.,54.,d));
   }`,fragmentShader:`
    varying vec3 shade;
    varying float gain;
    void main(){
     float r=length(gl_PointCoord*2.-1.);
     float f=.75*(1.-smoothstep(.019,.31,r))+.77*pow(max(0.,1.-r),2.7);
     gl_FragColor=vec4(shade+.23,f*gain);
     #include <colorspace_fragment>
    }`
 }))
 dust.frustumCulled=false;dust.renderOrder=4
 dust.onBeforeRender=renderer=>{ratio.value=renderer.getDrawingBufferSize(size).y*.78}
 scene.add(dust)
}

export function moths(scene,paint,lite){
 const wing=new Batch(),body=new Batch(),swarm=[]
 // The left and right wing outlines are mirrored at the thorax.
 for(const s of [-1,1]){
  const top=[[.016,.0],[.083,.127],[.195,.218],[.286,.246],[.325,.223],[.317,.136],[.299,.094],[.267,.044],[.217,.002],[.165,-.033],[.071,-.046],[.016,.0]]
  const tail=[[.02,.019],[.167,.003],[.238,-.056],[.229,-.106],[.209,-.16],[.222,-.236],[.164,-.172],[.102,-.167],[.053,-.136],[.02,.019]]
  for(const [type,list] of [top,tail].entries()){
   const center=type?[.135,-.09]:[.202,.106]
   const add=(x,z)=>wing.dot(x*s,.04*Math.sin(x*10.),z,type?0xffb78d:0xffefb1,x,z)
   const root=add(...center)
   for(let i=0;i<list.length;i++){
    const p=add(...list[i])
    if(i)wing.ix.push(root,p-1,p)
   }
  }
  body.rod([s*.011,.011,.129],[s*.079,.069,.248],.006,.001,0xe4edda,4)
 }
 body.ball(0,0,0,.032,.026,.159,0xf4c579,6,4)
 const wingMat=paint(`
  float s=abs(U.x),y=U.y;
  vec2 mark=vec2(s-.213,y-.106);
  float eye=length(mark);
  float r=length(U);
  float veins=pow(abs(sin(atan(y+.015,max(s,.001))*18.)),8.);
  col=C*mix(.88,1.26,.5+.5*sin(15.*s))+.19*night;
  col*=1.-.29*veins;
  col=mix(col,vec3(.34,.19,.29),1.-smoothstep(.023,.038,eye));
  col+=vec3(.87,.65,.35)*(1.-smoothstep(.003,.021,eye));
  col+=vec3(.16,.23,.31)*smoothstep(.21,.28,r);
 `,{vert:`
  float phase=t*21.+modelMatrix[3].x*1.41+modelMatrix[3].z;
  float angle=sin(phase)*.97+.21;
  vec3 wing=position;
  wing.y+=abs(wing.x)*sin(angle);wing.x*=cos(angle);
  P=(modelMatrix*vec4(wing,1.)).xyz;
 `})
 const bodyMat=paint('col=C*.95;')
 const bodyMesh=body.mesh(bodyMat,false,false),wingMesh=wing.mesh(wingMat,false,false)
 const rand=random(1422)
 for(let i=0;i<(lite?12:23);i++){
  const group=new T.Group(),w=wingMesh.clone()
  // Uniform-controlled model transforms avoid mutating shared wing geometry.
  const g=new T.Group()
  g.add(bodyMesh.clone(),w)
  group.add(g)
  const x=i<4?3.18:(rand()-.5)*37,z=i<4?9.32:(rand()-.5)*38
  const y=floor(x,z)+(i<4?1.52+rand()*.76:1.78+rand()*3.31)
  const speed=.62+rand()*.61,phase=i*2.77,width=i<4?.56+rand()*.65:1.85+rand()*1.25
  // A second mesh is unnecessary. Both sides beat around the centre fold.
  group.scale.setScalar((i<4?1.03:.74)*(.86+rand()*.43))
  scene.add(group)
  swarm.push(t=>{
   const v=t*speed+phase,a=sin(v),b=cos(v)
   group.position.set(x+width*a,y+sin(v*2.47)*.31+.047*sin(v*12),z+width*.57*sin(2*v))
   group.rotation.set(.21+.16*b,atan2(b,1.14*cos(2*v)),.43*sin(v*1.9),'YXZ')
   g.rotation.x=-.27+.23*a
  })
 }
 return t=>{for(const f of swarm)f(t)}
}


// Looking up, the shafts open into the sky. Long hanging rootlets carry
// strings of dew at different levels but never cross the traversable paths.
export function roof(scene,paint,glow,lite,maps){
 const rand=random(30678)
 const dome=paint(`
  vec3 r=-V;
  vec2 p=.35*r.xz/max(.01,r.y);
  float m=pow(max(0.,dot(r,normalize(vec3(-.09,1.,-.31)))),72.);
  vec4 c=cloud(p*.89+vec2(t*.001,.0));
  vec3 noon=mix(vec3(.42,.81,.95),vec3(1.,.98,.84),.49*m+.65*c.b);
  vec3 stars=vec3(.12,.143,.35)+vec3(.14,.22,.29)*c.r;
  stars+=vec3(.04,.26,.32)*smoothstep(.4,.84,c.b);
  vec3 s=hash(floor(p*97.));
  float point=length(fract(p*97.)-.5);
  stars+=(1.-smoothstep(.027,.125,point))*smoothstep(.74,.98,s.g);
  stars+=vec3(.13,.22,.22)*m;
  float moon=smoothstep(.9983,.9987,dot(r,normalize(vec3(-.09,1.,-.31))));
  stars+=moon*vec3(.71,.76,.74);
  col=mix(noon,stars,night);
 `,{effects:' ',side:T.BackSide,depthWrite:false})
 scene.add(new T.Mesh(new T.SphereGeometry(158,28,14),dome))
 const vine=new Batch(),drops=new Batch()
 for(let i=0;i<(lite?40:95);i++){
  const a=rand()*TAU,d=22+rand()*32
  const x=sin(a)*d,z=cos(a)*d
  const l=8+rand()*13,h=49+rand()*7,y=h-l
  let prev=[x,h,z]
  for(let j=1;j<=8;j++){
   const p=[x+.31*sin(j*1.08+a),h-j*l/8,z+.34*cos(j*.94-a)]
   vine.rod(prev,p,.116-j*.011,.106-j*.011,0x184944,4,false)
   if(j>4&&i%3===0){
    drops.ball(...p,.066,.13,.066,0x68eed8,4,3)
    glow(...p,3.84,0x65f4cf,.52)
   }
   prev=p
  }
 }
 const walls=paint(`col=C*.48;`)
 scene.add(vine.mesh(walls,false,false),drops.mesh(paint(`col=C*1.1;`),false,false))
}

