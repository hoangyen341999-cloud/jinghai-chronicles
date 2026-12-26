// Lacquered rail, petal inlay and hanging silk in the sparring court. All
// coordinates are local to the ring, so a camera orbit has true parallax.
import * as T from 'three'
import {Batch,lantern,lampPost,pavilion,rail} from './craft.js'
import {random} from './atlas.js'
import {sprite} from './titan-forge.js'

const {PI,sin,cos}=Math
const tau=2*PI,brass=0xe3ac69,ink=0x1c2a38,lacquer=0x7d3232
const point=(a,r,y=.002)=>[sin(a)*r,y,cos(a)*r]

function floor(b){
 for(let i=0;i<96;i++){
  const a=tau*i/96,z=a+tau/96
  for(let j=0;j<6;j++){
   const lo=j*.82,hi=(j+1)*.82
   b.tile(point(a,lo,-.009),point(a,hi,-.009),point(z,hi,-.009),point(z,lo,-.009),
    j===5?ink:[0x263749,0x243647,0x253749,0x263748][(Math.floor(i/4)+j*3)%4])
  }
  b.tile(point(a,4.82),point(a,4.91),point(z,4.91),point(z,4.82),brass)
  if(i%2)continue
  const d=i%6===0?.39:.19
  b.tile(point(a-.011,3.97),point(a,3.9+d),point(a+.011,3.97),point(a,3.84),brass)
 }
 for(const r of [.51,.61,1.31,1.39,3.26,3.3,4.16,4.27,4.67]){
  b.band(0,.004,0,r,.018,r>3.4?brass:0x866a53,96)
 }
 for(let j=0;j<12;j++){
  const a=tau*j/12
  for(let side of [-1,1]){
   const outline=[]
   for(let i=0;i<=10;i++)outline.push(point(a+side*.167*sin(i*PI/10),.44+i*.085,.005))
   b.path(outline,.008,0xc7975c,4)
  }
 }
 b.band(0,.004,0,.34,.074,brass,48)
}

function plum(b,rng,x,z,side){
 function branch(start,theta,len,level){
  const [x,y,z]=start
  const end=[x+cos(theta)*len,y+sin(theta)*len,z+(rng()-.5)*len*.89]
  b.rod(start,end,.036*level,.028*level,level<3?0x562f32:0x34212a,6)
  if(level<=3){
   for(let j=0;j<12;j++){
    const [u,v,w]=end
    const a=u+rng()*.96-.48,h=v+rng()*.52-.26,d=w+rng()*.9-.45
    const r=.057+rng()*.091,col=[0xe77874,0xffceaf,0xee9f8f,0xca5255][j%4]
    b.tile([a-r,h,d],[a,h+r,d+r*.5],[a+r,h,d],[a,h-r,d-r*.8],col)
   }
  }
  if(level<=1)return
  branch(end,theta+(rng()-.43)*.85,len*(.71+.2*rng()),level-1)
  branch(end,theta+(rng()>.5?1:-1)*(.57+rng()*.6),len*(.53+.29*rng()),level-1)
 }
 for(let i=0;i<3;i++)branch([x,0,z],PI*.5+side*(i-1)*.47,1.55+i*.12,7)
}

function silk(parent,x,z,shade){
 const geo=new T.PlaneGeometry(.91,3.35,8,25)
 const time={value:0}
 const flag=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms:{time,tint:{value:new T.Color(shade)}},side:T.DoubleSide,
  vertexShader:`uniform float time;varying vec2 v;varying float fold;
   void main(){vec3 p=position;v=uv;float k=1.-uv.y;
    float wave=sin(time*2.2+uv.y*9.+uv.x*3.);
    p.x+=k*(.17*wave+.24);p.z+=k*(.19*wave+.1*sin(uv.x*16.+time));
    fold=.82+.18*wave+.04*cos(uv.x*16.+time);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform vec3 tint;varying vec2 v;varying float fold;
   void main(){vec2 q=abs(v-.5);q.y*=3.65;
    float rim=min(.5-q.x,1.825-q.y);
    float mark=min(abs(q.x+q.y-.34),abs(q.x+q.y-.28));
    float line=min(mark,min(abs(rim-.037),abs(rim-.068)));
    vec3 color=mix(tint,vec3(.95,.55,.24),1.-smoothstep(.006,.012,line));
    gl_FragColor=vec4(color*fold,1.);
    #include <colorspace_fragment>
   }`
 }))
 flag.position.set(x,2.75,z)
 parent.add(flag)
 return t=>{time.value=t+x*.68}
}

export function sparringCourt(root,glow){
 const b=new Batch(),rng=random(13171),flags=[]
 floor(b)
 for(const d of [-1,1]){
  for(let j=0;j<5;j++){
   const a=.21+j*.34
   const x=d*8.62*sin(a),z=-8.62*cos(a)
   if(j<4)rail(b,x,z,d*8.62*sin(a+.34),-8.62*cos(a+.34),0,.91)
   if(j%2===0){
    lampPost(b,x,0,z,1.18,.69)
    sprite(root,glow,0xffb156,x,1.04,z,1.32,.78)
   }
  }
  const x=d*5.87
  b.pole(x,0,-6.61,5.4,.085,lacquer,.062,10)
  b.pole(x,0,-6.61,.41,.24,ink,.17,8)
  for(const y of [.43,.56,4.44,4.71,5.14])b.pole(x,y,-6.61,.05,.11,brass)
  b.pole(x,5.36,-6.61,.41,.147,brass,.009,5)
  b.rod([x-d*1.22,4.45,-6.61],[x+d*.75,4.45,-6.61],.042,.042,brass)
  flags.push(silk(root,x-d*.6,-6.61,d<0?0xa0322d:0x125765))
  lantern(b,x+d*.63,4.04,-6.61,1)
  sprite(root,glow,0xff982e,x+d*.63,4.04,-6.33,1.94,.63)
  plum(b,rng,8.06*d,-9.54,d)
  b.pivot(14*d,0,-21.5,.33*d)
  pavilion(b,0,3,2.16,3.75,false,0x1a4351,.63)
  b.pivot()
 }
 root.add(b.mesh(null,false,false))
 const n=108,pos=new T.BufferAttribute(Float32Array.from({length:n*3},()=>rng()),3)
 const geo=new T.BufferGeometry(),time={value:0}
 geo.setAttribute('position',pos)
 const petals=new T.Points(geo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{time},
  vertexShader:`uniform float time;varying float seed;
  void main(){seed=position.z*23.+time;
   vec3 p=vec3(mod(position.x*15.+time*.41,15.)-7.5,mod(position.y*6.-time*.28,6.),position.z*10.-9.);
   p.x+=sin(time*.94+seed*2.1)*.23;
   vec4 v=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*v;gl_PointSize=clamp((18.+12.*position.x)/-v.z,1.,6.);
  }`,
  fragmentShader:`varying float seed;void main(){vec2 p=gl_PointCoord-.5;
   float v=dot(p,vec2(cos(seed),sin(seed)));
   float k=length(vec2(length(p),v*1.65));
   gl_FragColor=vec4(1.,.69,.62,.83*(1.-smoothstep(.27,.49,k)));
  }`
 }))
 petals.frustumCulled=false;root.add(petals)
 return t=>{time.value=t;for(const animate of flags)animate(t)}
}
