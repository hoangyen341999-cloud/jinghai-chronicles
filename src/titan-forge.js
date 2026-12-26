// Small sculpting tools for the carved armour. Coordinates are metres, +Z is front.
import * as T from 'three'
import {Batch} from './craft.js'
import {TAU,clamp,mix} from './atlas.js'
const {sin,cos,PI,abs,max}=Math
const V=T.Vector3
export const jade=0x1b3543, iron=0x293246, coal=0x111421, edge=0x444659,
 bronze=0x995535, gold=0xe3a253, gilt=0xffd890, ivory=0xf3c58b, wine=0x662134, fire=0xff4b19, sun=0xffe98e
export const group=(root,x=0,y=0,z=0)=>{const q=new T.Group();root.add(q);q.position.set(x,y,z);return q}
const shift=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const shadow=new T.Color()
export function finish(root,b,material){
 const obj=b.mesh(material,false,false)
 root.add(obj);return obj
}
export function light(root,b){
 return finish(root,b,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false}))
}
// Cross-sections [height, half-width, half-depth, centre z, centre x]. A small
// angular corrugation gives individual raised ribs to the plates.
export function shell(b,rows,k,n=24,ribs=0,depth=0,point=1){
 let prev
 for(let j=0;j<rows.length;j++){
  const [y,w,h,z=0,x=0,shade=1]=rows[j],base=b.pos.length/3
  for(let i=0;i<n;i++){
   const u=TAU*i/n,l=1+depth*cos(u*ribs)
   const f=t=>Math.sign(t)*abs(t)**point
   b.dot(x+w*f(sin(u))*l,y,z+h*f(cos(u))*l,k,i/n,j/(rows.length-1),shade*(.96+.04*sin(u*3)))
   if(j){
    const a=prev+i,c=prev+(i+1)%n,d=base+i,e=base+(i+1)%n
    b.ix.push(a,c,e,a,e,d)
   }
  }
  prev=base
 }
}
// Closed, bevelled, embossed escutcheon. The centre is explicit for concave
// pieces. Both sides share the same relief, with no screen-space decals.
export function plate(b,outline,centre,k,trim=gold,bevel=.14,depth=.55){
 const start=b.pos.length/3,n=outline.length
 for(let ring=0;ring<4;ring++){
  const u=[0,0,bevel,.84][ring]
  for(let i=0;i<n;i++){
   const a=shift(outline[i],centre,u)
   a[2]+=[-depth,.01,.3*depth,.095*depth][ring]
   b.dot(...a,ring===0?coal:ring===1?trim:k,i/n,u,[.39,.95,1.02,.67][ring])
   if(ring){
    const a=start+ring*n+i,c=start+ring*n+(i+1)%n
    b.ix.push(a-n,c-n,c,a-n,c,a)
   }
  }
 }
 const q=b.dot(...centre,k,0,1,1.07)
 for(let i=0;i<n;i++)b.ix.push(start+3*n+i,start+3*n+(i+1)%n,q)
}
// Parallel-transport the extrusion axes. Retaining a frame along the whole
// spine prevents the horn ribs twisting at a vertical tangent.
export function spine(b,keys,k,n=10,steps=0,flute=.035,flat=1,cuffs=false){
 steps=steps||max(3,(keys.length-1)*3)
 const curve=new T.CatmullRomCurve3(keys.map(([x,y,z])=>new V(x,y,z)))
 const frame=curve.computeFrenetFrames(steps,false)
 for(let j=0;j<=steps;j++){
  const a=j/steps,f=a*(keys.length-1),m=Math.min(keys.length-2,Math.floor(f)),v=f-m
  const p=curve.getPoint(a),l=frame.normals[j],h=frame.binormals[j]
  const r=mix(keys[m][3],keys[m+1][3],v)*(1+(cuffs&&j%4===1?.095:0))
  const colour=cuffs&&j>0&&j%4===1&&a<.8?bronze:keys[m][4]??k
  const first=b.pos.length/3
  for(let i=0;i<n;i++){
   const t=TAU*i/n
   const rad=r*(1+flute*cos(t*5+a*1.4))
   const pos=p.clone().addScaledVector(l,rad*cos(t)).addScaledVector(h,rad*sin(t)*flat)
   b.dot(pos.x,pos.y,pos.z,colour,i/n,a,.68+.26*a+.16*sin(t*3))
   if(j){
    const d=first+i,e=first+(i+1)%n
    b.ix.push(d-n,e-n,e,d-n,e,d)
   }
  }
 }
}
export const mirrored=(list,d)=>list.map(([x,...v])=>[x*d,...v])
export function circle(b,x,y,z,r,w,k,n=48,lo=0,hi=TAU){
 const p=Array.from({length:n+1},(_,i)=>[x+sin(mix(lo,hi,i/n))*r,y+cos(mix(lo,hi,i/n))*r,z])
 b.path(p,w,k,6)
}
// Engraved double bezel, with split trigrams. The intact shell hides most
// of the molten interior. A hit can tear off the entire outer bronze relief.
export function seal(root,mat,glow,x,y,z,r,aspect=1){
 const joint=group(root,x,y,z),b=new Batch(),g=new Batch(),cap=new Batch()
 joint.scale.set(r,aspect*r,r)
 b.ball(0,0,.02,1.15,1.15,.34,coal,24,8)
 circle(b,0,0,.215,1.045,.075,bronze,36)
 circle(b,0,0,.26,.86,.052,gold,36)
 g.ball(0,0,.13,.84,.84,.36,fire,20,8)
 for(let i=0;i<8;i++){
  const t=i*TAU/8,s=sin(t),c=cos(t)
  const pt=(u,v,h)=>[c*u+s*v,c*v-s*u,h]
  for(let j=0;j<3;j++){
   const d=.088*j+.87
   if(i&(1<<j)){
    for(const l of [-1,1])b.rod(pt(.18*l,d,.31),pt(.046*l,d,.31),.025,.025,gilt,5)
   }else b.rod(pt(-.18,d,.31),pt(.18,d,.31),.025,.025,gold,5)
  }
  const cut=[pt(-.27,.72,.38),pt(.27,.72,.38),pt(.19,.42,.48),pt(0,.22,.6),pt(-.19,.42,.48)]
  plate(cap,cut,pt(0,.59,.63),i%2?bronze:iron,gilt,.18,.13)
  g.rod(pt(0,.064,.51),pt(0,.78,.34),.077,.017,sun,5)
 }
 g.ball(0,0,.54,.22,.22,.2,0xfffacc,14,6)
 finish(joint,b,mat);light(joint,g)
 const armour=finish(joint,cap,mat)
 const flare=sprite(joint,glow,0xff3707,0,0,.72,3.66,.68)
 return {joint,armour,flare,point:new V(0,0,.6)}
}
export function halo(){
 const a=document.createElement('canvas');a.width=a.height=128
 const c=a.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64)
 for(const [p,k] of [[0,1],[.08,.76],[.23,.33],[.53,.09],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+k+')')
 c.fillStyle=g;c.fillRect(0,0,128,128)
 return new T.CanvasTexture(a)
}
export function sprite(root,map,color,x,y,z,size,opacity=1,blend=T.AdditiveBlending){
 const o=new T.Sprite(new T.SpriteMaterial({map,color,blending:blend,depthWrite:false,transparent:true,fog:false,opacity}))
 o.position.set(x,y,z);o.scale.setScalar(size);root.add(o)
 return o
}
// A chiselled surface with directional polish on bronze, cold edge light on
// smoky basalt, and atmospheric extinction independent of the distant ridge.
export function alloy(uniforms){
 return new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,vertexColors:true,
  vertexShader:`
   varying vec3 p,n,c,l;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    p=world.xyz;n=mat3(modelMatrix)*normal;c=color;l=position;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:`
   varying vec3 p,n,c,l;
   uniform float time,fury,blink,fall;
   float rand(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.zyx+33.33);return fract((p.x+p.y)*p.z);
   }
   float rock(vec3 p){
    vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
    return mix(mix(mix(rand(i),rand(i+vec3(1,0,0)),u.x),mix(rand(i+vec3(0,1,0)),rand(i+vec3(1,1,0)),u.x),u.y),
     mix(mix(rand(i+vec3(0,0,1)),rand(i+vec3(1,0,1)),u.x),mix(rand(i+vec3(0,1,1)),rand(i+vec3(1,1,1)),u.x),u.y),u.z);
   }
   void main(){
    vec3 V=normalize(cameraPosition-p),N=normalize(n);
    if(dot(V,N)<0.)N*=-1.;
    vec3 L=normalize(vec3(-.54,.74,.49)),R=normalize(vec3(.84,.37,-.91));
    float metal=smoothstep(.03,.44,c.r-c.b);
    vec3 uv=l*vec3(1.45,.62,1.45);
    float fleck=rock(uv)*.67+rock(uv*3.84)*.33;
    float pit=rock(uv*.23);
    float d=max(0.,dot(L,N));
    vec3 diffuse=vec3(.198,.253,.406)+d*vec3(.93,.92,.91)+pow(max(dot(R,N),0.),1.77)*vec3(2.45,1.37,.58);
    float rim=pow(1.-abs(dot(N,V)),3.6);
    float sheen=pow(max(dot(N,normalize(L+V)),0.),18.)*.34+pow(max(dot(N,normalize(R+V)),0.),13.)*.56;
    vec3 colour=c*diffuse*(.22+.84*fleck+.43*pit);
    colour+=mix(vec3(.19,.26,.43),vec3(1.,.73,.38),metal)*sheen*(.17+1.8*fleck);
    colour+=rim*(vec3(.052,.05,.041)+max(0.,dot(R,N))*.85*vec3(1.,.56,.25));
    colour+=vec3(1.,.124,.027)*max(0.,-N.y)*(.031+.086*fury);
    colour+=blink*.23*vec3(1.,.46,.29);
    float dist=distance(cameraPosition,p);
    colour=mix(colour,vec3(.186,.209,.274),smoothstep(11.,240.,dist)*.136);
    colour+=vec3(1.,.34,.08)*fall*.8;
    gl_FragColor=vec4(colour,1.);
    #include <colorspace_fragment>
   }`
 })
}
