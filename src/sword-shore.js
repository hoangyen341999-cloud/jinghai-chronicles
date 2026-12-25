import * as T from 'three'
import {Batch,tower,pavilion} from './craft.js'
import {TAU,random} from './atlas.js'

const surface=`varying vec3 world;
uniform float tick;
float swell(vec2 uv){
 float z=uv.y+sin(uv.x*.81+tick)*.126+sin(uv.x*5.61+tick*.67)*.073;
 return .41*sin(z*5.1+uv.x*.66+tick*2.)
       +.23*cos(z*8.1-uv.x*1.71-tick*1.17)
       +.14*sin(z*13.7+uv.x*2.34+tick*2.66)
       +.16*sin(z*26.1-uv.x*4.11-tick*2.2);
}
void main(){
 vec2 p=world.xz;
 float depth=length(p);
 float shore=depth-6.18;
 float w=swell(p);
 vec3 n=normalize(vec3(.079*swell(p.yx+.17),1.,.147*w));
 vec3 v=normalize(cameraPosition-world);
 vec3 b=reflect(-v,n);
 float edge=1.-smoothstep(.01,1.82,shore);
 float zone=exp(-.13*abs(shore));
 vec3 indigo=mix(vec3(.008,.049,.139),vec3(.018,.216,.32),zone);
 float glint=dot(normalize(vec3(-.011,.365,-.91)),b);
 float shimmer=pow(max(glint,0.),89.);
 float crest=smoothstep(.42,.88,w);
 vec3 col=indigo+vec3(.039,.088,.094)*w;
 col+=vec3(.34,.51,.512)*(shimmer*.48+.19*crest);
 float foam=1.-smoothstep(.03,.13,abs(fract(shore*.9+w*.14+tick*.23)-.64));
 col+=vec3(.13,.51,.49)*(foam*.62+.44*edge+.17*crest)*edge;
 float haze=smoothstep(17.,67.,depth);
 col=mix(col,vec3(.055,.192,.359),haze*.94);
 gl_FragColor=vec4(max(vec3(0.),col),1.-smoothstep(64.,89.,depth));
 #include <colorspace_fragment>
}`
const vertex=`varying vec3 world;
uniform float tick;
void main(){
 vec3 p=position;
 p.y+=.072*sin(p.x*.87+p.z*.48+tick)+.026*cos(p.z*2.31-tick);
 world=(modelMatrix*vec4(p,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
export function shore(scene,glow){
 const uniforms={tick:{value:0}}
 const grid=new T.PlaneGeometry(140,140,72,72).rotateX(-Math.PI/2)
 const sea=new T.Mesh(grid,new T.ShaderMaterial({transparent:true,uniforms,vertexShader:vertex,fragmentShader:surface}))
 sea.position.set(0,-1.47,-18)
 sea.renderOrder=1
 scene.add(sea)
 const b=new Batch(),r=random(782),coast=new Batch()
 const {sin,cos}=Math
 const rock=(x,z,h,w)=>{
  const a=r()*2+.12
  const levels=[[-1.93,1],[h*.55-1.03,.85],[h-.16,.72],[h,.56]]
  const pts=levels.map(([y,s],j)=>Array.from({length:9},(_,i)=>{
   const t=i*TAU/9+a,k=(.84+r()*.32)*s*w
   return [x+sin(t)*k,y+(r()-.5)*w*.09,z+cos(t)*k*.82]
  }))
  for(let i=0;i<9;i++){
   const next=(i+1)%9
   for(let j=1;j<pts.length;j++){
    const lower=pts[j-1],upper=pts[j]
    b.tile(lower[i],lower[next],upper[next],upper[i],j===3?0x4e7674:j===2?0x1b4053:0x1e5560,undefined,.71+r()*.48)
   }
   b.tile(pts[3][i],pts[3][next],[x,h,z],[x,h,z],0x244e59)
  }
 }
 function pine(x,y,z,s){
  const limb=[x-s*.17,y+s*.67,z]
  b.rod([x,y-.17,z],limb,.092*s,.056*s,0x442f38)
  b.rod(limb,[x+s*.15,y+s*1.48,z],.059*s,.024*s,0x342538)
  for(let j=0;j<4;j++){
   const top=j===3,a=top?.14:(j%2?.37:-.44),tx=x+s*a,ty=y+s*(.72+.27*j)
   b.rod(limb,[tx,ty,z],.041*s,.016*s,0x352336)
   b.ball(tx,ty,z,s*(top?.41:.54),s*.136,s*.35,j===1?0x24626b:0x154453,8,4)
   b.ball(tx+.05*s,ty+.092*s,z,s*.395,s*.09,s*.34,0x2e7476,8,4)
  }
 }
 function boat(x,z,s,bright){
  const y=-1.438,wood=0x231e2f
  b.ball(x,y,z,1.43*s,.21*s,.31*s,wood,12,5)
  b.rod([x,y,z],[x,y+2.14*s,z],.035*s,.017*s,brass)
  for(let d of [-1,1]){
   const pos=(u,v)=>[x+s*d*(.042+(.72-.34*v)*u),y+s*(.29+v*(d>0?1.73:1.52-.6*u)),z+sin(Math.PI*u)*s*.158]
   for(let j=0;j<6;j++){
    const a=j/6,c=(j+1)/6
    b.tile(pos(0,a),pos(1,a),pos(1,c),pos(0,c),bright?0xefd7a6:0x96c9cf)
    b.rod(pos(0,a),pos(1,a),.017*s,.009*s,wood,4)
   }
  }
 }
 const brass=0xf5b771
 for(const d of [-1,1]){
  const x=d*7.23,z=-8.71
  rock(x,z,-.61,4.65)
  for(let j=0;j<9;j++){
   const a=j/9*TAU,tx=x+3.3*sin(a),tz=z+cos(a)*2.42,h=-.66+r()*.68
   if(Math.hypot(tx,tz)<6.76)continue
   rock(tx,tz,h,.91+r()*.61)
   if(j%2===0)pine(tx,h,tz,.74+.45*r())
  }
  b.pivot(x,-.51,z,d*.34)
  pavilion(b,0,2.02,1.54,2.86,false,0x225071)
  b.pivot()
  rock(15.6*d,-31,1.35,7.18)
  b.pivot(15.6*d,1.35,-31,d*.47);tower(b,d<0?4:3,.84);b.pivot()
  for(let j=0;j<9;j++){
   const tx=d*(9+r()*10),tz=-22-r()*12,h=r()*3.54+.14
   if(Math.hypot(tx-15.6*d,tz+31)>5)rock(tx,tz,h,2.44)
   pine(tx,h,tz,1.7)
  }
  for(let j=0;j<16;j++){
   const x=d*(6.64+r()*4.7),z=r()*11.47-4.83,h=-1.16+.34*r(),w=.41+r()*.67
   rock(x,z,h,w)
   if(j%4===0)pine(x,h,z,.67)
  }
  for(let j=0;j<24;j++){
   const tx=d*(13.01+r()*32.47),tz=-37-r()*21,h=r()*4.78+.74
   b.pole(tx,-2,tz,h+1.96,3+r()*5,0x1b3648,.78+r()*.33,7)
   b.ball(tx,h,tz,1.14,.48,1.17,0x184354,7,4)
  }
 }
 for(const [x,z,s,light] of [[-2.21,-21,.65,true],[3.04,-27,1.04,false],[-6.3,-31,.92,false],[8.91,-1,.88,true]])boat(x,z,s,light)
 // Small banks of silver reeds grow between the rocks just below the ring.
 for(let j=0;j<68;j++){
  const a=TAU*j/68
  const x=6.62*sin(a),z=6.62*cos(a)
  const h=-.44+r()*.21
  rock(x,z,h,.39+r()*.54)
  for(let j=0;j<6;j++){
   const dx=x+(r()-.5)*.47,dz=z+(r()-.5)*.39,ht=.3+.54*r()
   const end=[dx+.08,h+ht,dz-.019]
   coast.rod([dx,h,dz],end,.008,.003,0x61868a,3)
   coast.rod(end,[dx+.166,h+ht+.149,dz],.031,.003,0xffedcc,5)
   coast.tile([dx,h,dz],[dx+.036,h,dz],[dx+.22,h+ht*.81,dz],[dx+.166,h+ht*.68,dz],0x457974)
  }
 }
 scene.add(b.mesh(null,false,false),coast.mesh(null,false,false))
 const lanterns=[]
 for(let i=0;i<23;i++){
  const m=new T.Sprite(new T.SpriteMaterial({map:glow,depthWrite:false,transparent:true,blending:T.AdditiveBlending,color:0xffb554}))
  const x=(r()-.5)*21,z=-11-r()*26
  m.position.set(x,-1.29,z);scene.add(m)
  lanterns.push([m,r()*8])
 }
 return t=>{
  uniforms.tick.value=t
  for(const [m,k] of lanterns){
   m.position.y=-1.25+.063*sin(t+k)
   m.scale.setScalar(.375+.106*sin(t*1.96+k))
  }
 }
}
