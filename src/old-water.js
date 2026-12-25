import * as T from 'three'
import {Batch} from './craft.js'
import {random,TAU,mix,clamp} from './atlas.js'
import {tile} from './old-surface.js'
const {cos,sin,hypot,min,max,abs,sqrt}=Math
function noise(){
 const r=random(1433)
 const tex=tile(256,(c,n)=>{
  c.fillStyle='#777';c.fillRect(0,0,n,n)
  for(let i=0;i<5500;i++){
   const x=n*r(),y=n*r(),v=(r()*255)|0
   c.fillStyle='rgb('+v+','+v+','+v+')'
   c.fillRect(x,y,r()*10+1,r()*8+2)
  }
 })
 tex.colorSpace=T.NoColorSpace
 tex.generateMipmaps=true
 return tex
}
const common=`
 varying vec3 pos;
 varying vec2 screenUv;
 uniform float clock;
 uniform float moon;
 uniform sampler2D cloud;
 uniform vec3 haze;
 float field(vec2 uv){return texture2D(cloud,uv).x;}
`
function stream(ctx){
 const {scene,mat}=ctx,tex=noise()
 const create=part=>new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{clock:mat.clock,moon:mat.moon,cloud:{value:tex},haze:{value:scene.fog.color}},
  vertexShader:common+`
   void main(){
    screenUv=uv;pos=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
   }`,
  fragmentShader:common+`
   void main(){
    vec3 e=cameraPosition-pos;
    float d=length(e);e=normalize(e);
    vec3 c;float a=1.;
    ${part}
    c=mix(haze,c,exp(-d*d*.00049));
    gl_FragColor=vec4(c,a);
    #include <colorspace_fragment>
   }`
 })
 const surface=create(`
   vec2 p=pos.xz;
   vec2 flow=p*vec2(.042,.14)-clock*vec2(0.,.043);
   float g=field(flow*.33+vec2(clock*.04,0.));
   float h=field(flow+g*.024)*.21+.5*field(flow*.54-vec2(clock*.031,0.))+.29*g;
   float center=length(p-vec2(2.,-14.9));
   float ripple=sin(center*9.-clock*6.)*exp(-center*.29);
   vec3 n=normalize(vec3((h-.5)*.093,1.,(g-.5)*.062+ripple*.064));
   vec3 v=reflect(-e,n);
   vec3 s=normalize(vec3(.43,.25,-.83));
   float scatter=max(dot(v,s),0.);
   vec2 f=v.xz/max(.12,abs(v.y));
   vec2 dir=pos.xz+f*9.;
   float trunks=field(dir*.0064);
   float sky=smoothstep(.21,.64,trunks+.38*v.y);
   float fr=.18+.78*pow(1.-max(dot(n,e),0.),2.);
   vec3 water=mix(vec3(.008,.134,.146),vec3(.074,.53,.42),smoothstep(.27,.85,g+.12*h));
   vec3 horizon=mix(vec3(.019,.075,.092),vec3(.29,.68,.65),sky);
   c=mix(water,horizon,fr)+ripple*.058;
   c+=vec3(1.,.75,.44)*pow(scatter,24.)*.14;
   c*=mix(vec3(1.),vec3(.126,.32,.76),moon);
   c+=vec3(1.,.88,.68)*pow(scatter,745.)*.64;
   float foam=smoothstep(.28,.83,g+h*.49)*(1.-smoothstep(1.1,5.1,center));
   c=mix(c,mix(vec3(.83,.97,.93),vec3(.137,.54,.82),moon),foam);
   c+=step(.853,h)*.23;
 `)
 surface.map=tex
 const mesh=new T.Mesh(new T.PlaneGeometry(146,146),surface)
 mesh.rotation.x=-Math.PI/2
 scene.add(mesh)
 const cascade=create(`
   float u=screenUv.x,v=screenUv.y;
   float q=clock*.83;
   float stripe=field(vec2(u*1.5,v*.091+q*.085));
   float drop=field(vec2(u*.83,v*.13-q*.12));
   float foam=field(vec2(u+.014*sin(v*15.),v*.26-q*.2));
   float spray=.31*stripe+.35*drop+.34*foam;
   float mist=clamp((v-.72)*3.,0.,1.);
   c=mix(vec3(.085,.47,.525),vec3(.97,1.16,1.08),spray+mist*.41+.12*drop);
   c*=mix(vec3(1.),vec3(.181,.52,.97),moon);
   a=(.68+.55*spray+.31*mist)*smoothstep(0.,.18,min(u,1.-u)+.076*(stripe-.5));
   if(a<.021)discard;
 `)
 cascade.transparent=true;cascade.depthWrite=false
 const b=new Batch()
 function drop(x,h,z,w,fall,d){
  const shape=(u,v)=>[x+(u-.5)*w*(1+.23*v*v)+.08*sin(u*9+v*5),h+.08-fall*v*v,z+d*(1-(1-v)*(1-v))+.16*sin(u*26.)]
  for(let j=0;j<22;j++)for(let i=0;i<41;i++){
   const u=i/40,v=j/21,k=b.dot(...shape(u,v),0xffffff,u,v)
   if(i&&j)b.ix.push(k,k-41,k-1,k-41,k-42,k-1)
  }
 }
 drop(1.86,11.6,-19.1,6.48,11.8,4.2)
 drop(-1.37,11.45,-19.02,1.9,12.15,3.39)
 drop(5.8,11.46,-18.9,1.53,12.3,3.47)
 drop(2.8,29,-27,6.7,17.53,5.8)
 drop(6.82,28.9,-27.3,2.6,18.04,5.7)
 const sheet=b.mesh(cascade,false,false)
 sheet.renderOrder=1;scene.add(sheet)
}
export function waterGarden(ctx){
 const {scene,floor,obstacles,mat,lite,add,shore}=ctx
 const r=random(72951),b=new Batch(),moss=new Batch(),pebbles=new Batch()
 function boulder(x,y,z,R,h,d,n=9,k=0x636664,cap=false){
  const a=r()*.43
  for(let j=0;j<5;j++)for(let i=0;i<n;i++){
   const theta=TAU*i/n+a,w=[.86,1,.97,.8,.33][j]*(.89+r()*.17)
   const u=x+sin(theta)*R*w+.17*R*sin(j*.86),v=y+h*([0,.24,.79,.96,1][j]-.04*r()),t=z+cos(theta)*d*w
   const shade=j<2?.58:1
   const p=b.dot(u,v,t,j>=3&&cap?0x759942:k,u*.24+(v+h)*.1,v*.19+t*.1,shade)
   const q=i===n-1?p+1-n:p+1
   if(j)b.ix.push(p,q,q-n,p,q-n,p-n)
   if(j===4&&i>0&&i<n-1)b.ix.push(p-i,p,q)
  }
 }
 // Two overlapping shelves with streams flowing over their outer lips.
 for(const [z,y] of [[-24,11.56],[-32.2,29]]){
  boulder(2,-1,z,9.6,y+1,5.8,17,0x485850,true)
  for(let j=0;j<9;j++){
   const x=-7+j*2.35
   const h=abs(x-2)<5.2?y:y*(1+r()*.34)
   boulder(x,-1,z+2.75,1.85,h+1,2.14,9,j%2?0x455254:0x384b50,true)
   if(abs(x-2)>6.2)boulder(x+(x<0?-1:1),-1,z+4.46,1.7,h*.82,2.35,9,0x56665b,true)
  }
  for(let j=0;j<3;j++)obstacles.push({x:-4+6*j,z,r:4.97,top:y})
 }
 for(let j=0;j<18;j++){
  const x=j%2?7.94+r()*5:-3.89-r()*6,z=-18+r()*4.7
  boulder(x,-1,z,.7+r()*2,1.6+r()*5,1.9,7,0x475d58,true)
 }
 for(let j=0;j<(lite?74:183);j++){
  const z=r()*71-16,x=4.6+sin(z*.21)*2.4+(r()-.5)*7.4
  if(shore(x,z)>.65)continue
  const w=.18+r()*.73
  boulder(x,-w*.71,z,w,w*(.92+r()*.61),w*(.6+r()*.4),7,j%2?0x536966:0x364b4a,j%3===1)
 }
 for(let j=0;j<(lite?34:64);j++){
  const x=r()*15-7,z=r()*13+3
  const y=floor(x,z)
  if(y<.14||abs(x-ctx.track(z))<1.4)continue
  const w=.15+r()*.47
  boulder(x,y-w*.81,z,w,w*1.26,w*.81,6,0x737460,true)
 }
 add(b,mat.earth)
 stream(ctx)
 // Near the river, tiny irregular flocks of petals drift apart on the water.
 for(let i=0;i<86;i++){
  const z=r()*30-13,x=4+sin(.21*z)*2.4+(r()-.5)*3
  if(floor(x,z)>-.15)continue
  const s=.1+r()*.24
  pebbles.pole(x,.022,z,.014,s,i%2?0x518342:0x789735,s,11)
  if(i%5===0){
   for(let j=0;j<9;j++){
    const a=j*.697
    moss.ball(x+sin(a)*s*.25,.089,z+cos(a)*s*.25,s*.19,.088,s*.21,0xffb4bc,5,3)
   }
   moss.ball(x,.128,z,s*.2,.055,s*.2,0xffdb71,5,3)
  }
 }
 add(moss,mat.material(null,0,.39));add(pebbles,mat.solid)
}
