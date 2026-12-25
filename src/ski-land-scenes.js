import * as T from 'three'
import {random,smooth} from './atlas.js'
import {bend,base,shoulder} from './course-route.js'
import {Batch,roof} from './craft.js'
import {snowHeight,snowBlocks} from './ski-land-track.js'

const {sin,cos,abs,max,exp}=Math
// Local ridgelines, measured from the path. Each peak has its own centre,
// height and breadth. Negative heights stand on the west side of the trail.
const summits=[
 [89,-79,49],[124,-48,20],[176,48,24],[355,73,52],[414,-41,21],
 [492,-55,35],[578,61,42],[611,-63,67],[721,49,25],[756,-41,34],[858,77,48],[921,-43,29],
 [1012,-63,31],[1092,-42,27],[1250,-72,40],[1370,43,25],[1424,58,29],
 [1550,-39,44],[1684,45,26],[1810,-52,43],
 [1890,-40,24],[1989,-93,46],[2062,47,38],[2195,69,40],[2260,-52,25],[2350,49,36],
 [2488,-49,49],[2640,44,38],[2745,-55,29],[2920,56,40],[3098,-45,35]
]
function crest(d,side){
 let h=0
 for(const [center,rise,width] of summits){
  if(abs(d-center)<width*2&&rise*side>0)h+=abs(rise)*exp(-(((d-center)/width)**2))
 }
 return h*(.89+.109*sin(.149*d)+.072*sin(.41*d+side)+.03*sin(1.37*d))
}

// Strata wrap around both the windward face and the side walls. Soft drift
// bands gather on the shelves while steeper parts expose rock and blue ice.
function cliffMaterial(map,light){
 const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true})
 mat.customProgramCacheKey=()=>'ski-crags'
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,light.uniforms)
  s.vertexShader='varying vec3 wall,steep;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   wall=position;
   steep=normal;`)
  s.fragmentShader='varying vec3 wall,steep;uniform vec3 lightDir,glow;uniform float dark,dusk;\n'+s.fragmentShader
   .replace('#include <map_fragment>','').replace('#include <color_fragment>',`
    vec2 v=vec2(wall.z+.51*wall.x,.84*wall.y+.31*wall.x-.39*wall.z);
    vec4 wide=texture2D(map,vec2(v.x*.011,v.y*.021));
    vec4 rock=texture2D(map,v*vec2(.055,.157)+wide.rg*.061);
    vec4 ice=texture2D(map,v*vec2(.148,.017)+wide.br*.038);
    vec3 n=normalize(steep+vec3(rock.g-.5,wide.b-.5,ice.g-.5)*.31);
    float key=dot(n,lightDir);
    float up=.53*n.y+.25*wide.r+.13*wide.g+.159*rock.r+.051*rock.a+.087*rock.g;
    float rim=1.-smoothstep(.066,.24,1.-vColor.b);
    float snow=smoothstep(.648,.74,up+.18*rim);
    float cracks=smoothstep(.34,.72,.34*wide.g+.47*rock.r+.16*rock.b+.14*rock.a);
    vec3 stone=mix(vec3(.033,.062,.11),vec3(.216,.068,.023),vColor.g)*(.45+.75*cracks);
    vec3 blue=mix(vec3(.018,.232,.394),vec3(.356,.774,.95),.61*ice.r+.37*ice.g+.14*ice.a);
    stone=mix(stone,blue,vColor.r*(.76+.24*cracks));
    vec3 face=mix(stone,vec3(.31,.5,.81),snow);
    vec3 warm=mix(stone*2.24,vec3(.986,1.,1.),snow)*glow;
    vec3 color=mix(face*vec3(.59,.71,.79)*(1.-.46*dusk),warm,smoothstep(-.03,.487,key+wide.g*.067));
    color*=mix(vec3(1.),vec3(.083,.223,.38),dark);
    diffuseColor=vec4(color*(.71+.36*wide.r+.16*rock.b),1.);
   `)
 }
 return mat
}

function cliff(group,start,side,grid,mat){
 const rows=40,cols=19
 let height=0
 const profile=Array.from({length:rows+1},(_,i)=>{
  const d=start+i*64/rows,h=crest(d,side)
  height=max(height,h)
  return {d,h,edge:shoulder(d,true)+6.1,foot:base(d),center:bend(d,true),
    ice:smooth((d-401)/91)*smooth((997-d)/117),red:smooth((d-1807)/91)*smooth((2445-d)/131)}
 })
 if(height<2)return
 const wall=grid(cols,rows,(i,j)=>{
  const {d,h,edge,foot,center,ice,red}=profile[j]
  const f=side>0?i/cols:1-i/cols
  const ridge=.55*sin(d*.18+f*5+side)+.48*sin(d*.46+f*5.71)+.21*sin(d*1.11+f*8)
  const dist=edge+f*(23.+h*.241)+ridge*(.97+f*2.12)+1.21*sin(d*.093)
  const x=center+side*dist
  const tilt=.82*f+.124*sin(f*7.)+.07*sin(f*15.)
  const y=foot-3+f*11+h*(.36*tilt+.62*f+.041*ridge)+2.48*ridge+1.89*cos(f*24.+d*.093)
  return [x,y,-d,x,d,{r:ice,g:red,b:f}]
 })
 const mesh=new T.Mesh(wall,mat);group.add(mesh)
}

function icefall(b,d,x,y,rng,w){
 b.pivot(x,y,-d,.35+rng()*.7)
 for(let i=0;i<w;i++){
  const t=i/(w-1),offset=.71*i,depth=-.37+rng()
  const h=3.8+sin(t*3.14)*(3.17+6.4*rng())+rng()
  const variation=rng(),q=.47+.41*rng()
  const p=offset-.34*w
  b.pole(p,-3,depth,h+2.69,q,variation>.63?0x68c9ec:variation>.28?0x89e7fa:0x3d86b7,q*.66,5)
  b.pole(p,h-.4,depth,.63,q*.665,0xd7f8ff,q*.56,5)
  b.ball(p,h+.15,depth,q*.79,.39,.87*q,0xe0f6ff,6,3)
  if(i%3!==2){
   const radius=.093+.12*rng(),len=1.33+3.3*rng()
   b.pole(p,h-len,depth+q*.64,len,.019,0xb2f5ff,radius,5)
  }
 }
}

function pagoda(b,lit,x,y,z,floors,scale){
 // The base extends into the hillside even where the summit tilts steeply.
 b.pivot(x,y,z,.61);lit.pivot(x,y,z,.61)
 b.pole(0,-11,0,11.3,5.24*scale,0x5a6776,3.68*scale,8)
 b.pole(0,0,0,.7,3.77*scale,0xd9e8f5,3.77*scale,8)
 let floor=.66
 for(let i=0;i<floors;i++){
  const w=scale*(2.47-i*.188),h=scale*(i?2.56:3.76)
  b.cub(0,floor+.5*h,0,w*2,h,w*2,0x793527)
  b.cub(0,floor+.14,0,w*2.18,.29,w*2.18,0xffbe6a)
  for(const sign of [-1,1]){
   for(let j=-2;j<=2;j++)for(let a=0;a<=1;a++){
    const t=j*.37*w,face=sign*w*1.002
    lit.cub(a?t:face,floor+.55*h,a?face:t,a?w*.19:.1,h*.52,a?.1:w*.19,0xffba51)
   }
   for(let k of [-1,1])b.pole(sign*w,floor,k*w,h,.126*scale,0xbc3820,.127*scale,6)
  }
  roof(b,floor+h,w*1.33+.61,w*1.33+.61,1.88*scale,0xb0cde2,.32)
  floor+=h+.66*scale
 }
 b.pole(0,floor,0,scale*4.2,scale*.215,0xecaf52,.031,7)
 for(let i=0;i<5;i++)b.pole(0,floor+(1.42+i*.44)*scale,0,.18*scale,scale*(.47-i*.068),0xebba6c,.18*scale,7)
}

function wayLight(b,lit,x,y,z,h){
 b.pole(x,y-.77,z,h+.77,.107,0x7a2a1c,.073,7)
 b.pole(x,y-.22,z,.69,.29,0x566781,.178,6)
 lit.ball(x,y+h,z,.343,.436,.343,0xffab32,8,5)
 b.pole(x,y+h+.32,z,.36,.548,0xc0d7e6,.08,6)
 b.pole(x,y+h-.48,z,.19,.226,0xc22b16,.29,8)
 b.pole(x,y+h-.99,z,.53,.048,0xef440b,.037,6)
}

function skyLanterns(scene,light){
 const r=random(15548),n=280,pos=[],weight=[]
 for(let i=0;i<n;i++){
  const d=2938+r()*349
  const x=bend(d,true)+(i%2?-1:1)*(5+87*r())
  pos.push(x,base(d)+10+74*r(),-d)
  weight.push(r())
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('seed',new T.Float32BufferAttribute(weight,1))
 const mat=new T.ShaderMaterial({
  uniforms:light.uniforms,transparent:true,depthWrite:false,
  vertexShader:`attribute float seed;
   uniform float clock;
   varying float dist;
   void main(){
    vec3 p=position;
    p.y+=1.7*sin(clock*.38+35.*seed);
    p.x+=1.2*sin(clock*.23+22.*seed);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    dist=-eye.z;
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp((1470.+1550.*seed)/max(1.,dist),1.,89.);
   }`,
  fragmentShader:`varying float dist;
   void main(){
    vec2 p=gl_PointCoord-.5;
    float glow=exp(-27.*dot(p,p));
    float rim=max(abs(p.x)*1.21,abs(p.y)*.83);
    float core=1.-smoothstep(.049,.105,rim);
    float alpha=(glow*.39+.82*core)*(1.-smoothstep(142.,285.,dist))*smoothstep(6.,19.,dist);
    gl_FragColor=vec4(mix(vec3(1.,.116,.009),vec3(1.,.87,.315),core*clamp(p.y*3.+.57,0.,1.)),alpha);
    #include <colorspace_fragment>
   }`
 })
 const lights=new T.Points(geometry,mat);lights.renderOrder=2;scene.add(lights)
}

// One scene batch per block, with a separate unshaded mesh for warm windows
// and lamps. All decorations stand beyond the limit of the skiable slopes.
export function skiScenery(stage,track,map,lights,grid){
 const cliffMat=cliffMaterial(map,lights)
 const plain=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 const lanterns=new T.MeshBasicMaterial({vertexColors:true})
 if(track.length>3000)skyLanterns(stage,lights)
 const step=snowBlocks(stage,track.length,(group,start,end,index)=>{
  const r=random(44721+index*81193),b=new Batch(),lit=new Batch()
  for(const side of [-1,1]){
   cliff(group,start,side,grid,cliffMat)
   for(let i=0;i<3;i++){
    const d=start+i*19.3+3+r()*6
    if(d<442||d>972||r()<.24)continue
    const x=bend(d,true)+side*(shoulder(d,true)+6.4+r()*4)
    icefall(b,d,x,snowHeight(x,d),r,8+Math.round(5*r()))
   }
  }
  for(const [d,side,n,size] of [[1046,-1,3,1.12],[1314,-1,5,1.36],[1468,1,5,1.14],[1578,1,3,1.29],
    [1647,-1,7,1.31],[1792,1,4,1.37],[3031,1,4,1.16],[3089,-1,6,1.34],[3141,-1,3,1.16],[3154,1,5,1.11],[3219,-1,5,1.47],[3228,1,6,1.24]]){
   if(d<start||d>=end)continue
   const x=bend(d,true)+side*(shoulder(d,true)+7.05)
   pagoda(b,lit,x,snowHeight(x,d)+1.7,-d,n,size)
  }
  b.pivot();lit.pivot()
  for(let d=start;d<end;d+=9.72){
   if((d>1410&&d<1801)||d>2961)for(const side of [-1,1]){
    const x=bend(d,true)+side*(shoulder(d,true)+1.39)
    wayLight(b,lit,x,snowHeight(x,d),-d,2.72)
   }
  }
  if(b.ix.length)group.add(b.mesh(plain,false,false))
  if(lit.ix.length)group.add(lit.mesh(lanterns,false,false))
 },{ahead:202,behind:23})
 // A block may be evicted while its material is dormant. The stage's
 // disposeTree handles only those materials still attached to live meshes.
 step.dispose=()=>{
  const unused=new Set([cliffMat,plain,lanterns])
  stage.traverse(obj=>unused.delete(obj.material))
  unused.forEach(mat=>mat.dispose())
 }
 return step
}

// The same temple complex carries the eye across the valley. It fades into
// the clouds at its base and moves much more slowly than the near rock faces.
export function cloudTemple(peaks,lights){
 const g=new Batch(),r=random(18221)
 const stone=0x233955,brick=0x633836,roof=0x1b3654,gold=0xffb34f
 function tower(x,y,z,floors,size){
  g.pivot(x,y,z,.48)
  g.pole(0,-38,0,38,4.91*size,stone,3.81*size,7)
  for(let j=0;j<9;j++){
   const a=j*2.4,w=(2.2+r()*1.33)*size
   g.pole(3.14*size*sin(a),-32,3.14*size*cos(a),28+r()*4,w,stone,w*.47,6)
  }
  let floor=0
  for(let i=0;i<floors;i++){
   const w=(2.8-.211*i)*size,h=(i?2.39:3.36)*size
   g.cub(0,floor+h*.46,0,w*2,h,w*2,brick)
   g.cub(0,floor+h*.37,0,w*2.03,.34*size,w*2.03,gold)
   floor+=h*.86
   for(let edge=0;edge<4;edge++){
    const p=(u,t)=>{
     const width=w*(1.64-1.12*t),a=1.5708*edge
     return [width*(u*cos(a)+sin(a)),floor+size*(1.04*t+.44*u*u*(1-t)),width*(cos(a)-u*sin(a))]
    }
    for(let k=-2;k<=1;k++){
     g.tile(p(k*.5,0),p(k*.5+.5,0),p(k*.5+.5,1),p(k*.5,1),roof)
    }
   }
   floor+=size*.64
  }
  g.pole(0,floor,0,4.34*size,.48*size,roof,.023,5)
  g.pole(0,floor+3.2*size,0,.75*size,.48*size,gold,.186,5)
 }
 tower(0,0,0,6,1.02)
 tower(12,-4,3,4,.89)
 tower(-13,-4.7,1,3,.82)
 tower(-27,-9,-12,4,.66)
 tower(31,-7,-11,5,.61)
 tower(22,-13,-31,3,.74)
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false})
 mat.customProgramCacheKey=()=>'ski-pagoda'
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,lights.uniforms)
  s.vertexShader='varying float level;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n level=position.y;')
  s.fragmentShader='varying float level;uniform float dark;uniform vec3 mist,glow;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
    vec3 color=mix(vColor.rgb*glow,vColor.rgb*vec3(.136,.22,.49),dark);
    if(vColor.r>.47)color=vColor.rgb;
    float veil=.24+.72*(1.-smoothstep(-19.,6.,level));
    diffuseColor=vec4(mix(color,mist,veil),1.);
   `)
 }
 const mesh=g.mesh(mat,false,false);peaks.add(mesh)
 return d=>{
  mesh.position.set(56*cos(d*.00215)+18*sin(d*.0031),-2.3+11*lights.uniforms.cloudSea.value,-334+35*sin(d*.004))
 }
}
