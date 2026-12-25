import * as T from 'three'
import {mapTexture} from './land.js'
import {projectedMirror} from './lake-light.js'
import {Batch,pavilion,gate,lantern} from './craft.js'
import {clamp,random,smooth,TAU} from './atlas.js'
import {snowBlocks,snowHeight} from './ski-land-track.js'
import {skiScenery,cloudTemple} from './ski-land-scenes.js'
import {alpineLights,alpineSky,cloudBasin} from './ski-land-light.js'
import {height,bend,coast,forkWidth} from './course-route.js'
import {addTrees} from './course-trees.js'

const {cos,sin,abs,min,max,floor,pow}=Math
function grid(cols,rows,point){
 const g=new T.BufferGeometry(),pos=[],uv=[],rgb=[],ix=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const [x,y,z,u,v,c]=point(i,j)
  pos.push(x,y,z);uv.push(u,v);rgb.push(c.r,c.g,c.b)
  if(i&&j){
   const t=j*(cols+1)+i
   ix.push(t-cols-2,t-cols-1,t,t-cols-2,t,t-1)
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
 return g
}
// Four noise scales shared by the rock, ground and wave materials.
function grain(){
 const r=random(37251),size=256,arr=new Uint8Array(size*size*4)
 for(const [channel,w] of [8,32,64,256].entries()){
  const field=Float32Array.from({length:w*w},r)
  const at=(i,j)=>field[(i%w)+(j%w)*w]
  for(let i=0;i<size;i++)for(let j=0;j<size;j++){
   const x=i*w/size,y=j*w/size,a=floor(x),b=floor(y),u=smooth(x-a),v=smooth(y-b)
   const f=k=>at(a,k)*(1-u)+at(a+1,k)*u
   arr[(j*size+i)*4+channel]=(f(b)*(1-v)+f(b+1)*v)*255
  }
 }
 const tex=new T.DataTexture(arr,size,size)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.needsUpdate=true
 return tex
}
function terrain(scene,track,map,lights){
 const {ski,length}=track
 const mat=new T.MeshLambertMaterial({map,vertexColors:true})
 mat.customProgramCacheKey=()=>ski?'drift':'turf'
 mat.onBeforeCompile=s=>{
  if(ski){
   Object.assign(s.uniforms,lights.uniforms)
   s.vertexShader='attribute vec2 courseLine;varying vec2 line;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n line=courseLine;')
   s.fragmentShader='uniform vec3 lightDir,glow;uniform float dark,clock;varying vec2 line;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight+=vec3(1.,.95,.73)*sparkle*(.27+cone*.79)*(1.-.65*dark);
    vec3 trailTint=mix(vec3(1.,.392,.037),vec3(.0,.721,.76),step(0.,line.x));
    float streak=.47+.27*cos(pt.y*.77-clock*4.);
    outgoingLight=mix(outgoingLight,trailTint,skiEdge*divided*streak);
    outgoingLight+=divided*trailTint*(1.-smoothstep(.025,1.85,abs(span-4.11)))*streak*.11;
    #include <opaque_fragment>
   `)
  }
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   vec2 pt=vMapUv;
   vec4 wide=texture2D(map,pt*.022);
   vec4 small=texture2D(map,pt*.17+.051*wide.r);
   `+(ski?`
   float snowZone=.57*sin(.242*pt.x+.077*pt.y)+.46*cos(.156*pt.x-.149*pt.y)+.17*sin(.051*pt.y);
   float powder=smoothstep(.29,.71,snowZone+.19*wide.g);
   float ice=1.-smoothstep(-.87,-.4,snowZone+.12*wide.b);
   vec2 winds=vec2(pt.x*.078+pt.y*.032,pt.y*.011)+.05*wide.r;
   float drift=texture2D(map,winds).g;
   float ripples=texture2D(map,winds*vec2(6.5,2.4)+drift*.05).g;
   vec3 eye=normalize(vViewPosition);
   float sparkle=smoothstep(.798,.947,small.a)*smoothstep(.42,.69,small.g)*(.6+.4*sin(25.*eye.y+18.*small.g));
   vec3 surface=mix(vec3(.83,.969,1.1),vec3(1.07,1.04,1.01),powder);
   surface=mix(surface,vec3(.61,.847,.995),ice);
   float sheen=.652+.195*wide.r+.085*wide.g+.138*drift+.096*ripples+.085*small.b+.082*small.a;
   // The packed lines part at each fork, leaving deep blue snow on the divide.
   float span=abs(abs(line.x)-line.y);
   float divided=smoothstep(1.,10.,line.y);
   float bank=smoothstep(4.2,7.9,span+.74*(drift-.5))*divided;
   float skiEdge=1.-smoothstep(.06,.42,abs(span-4.11));
   surface*=mix(vec3(1.02),vec3(.58,.78,.96),bank);
   surface+=skiEdge*divided*.028;
   float cone=pow(max(.0,dot(normalize(vec3(pt.x-cameraPosition.x,0.,-pt.y-cameraPosition.z)),normalize(vec3(lightDir.x,.001,lightDir.z)))),16.);
   diffuseColor.rgb*=surface*sheen+sparkle*1.86+glow*cone*(.034+ice*.23+.092*ripples);
   `:`
   vec4 fine=texture2D(map,pt*.62);
   float light=.65+.36*wide.r+.18*wide.g+.095*wide.a+.114*small.b+.087*fine.a;
   float foliate=smoothstep(.66,.82,small.g)*smoothstep(.68,.83,fine.g);
   diffuseColor.rgb=diffuseColor.rgb*light+foliate*vec3(.45,.18,.007);
   `))
 }
 const cold=new T.Color(0xe3f2fc),snow=new T.Color(0xf1f6f9),dark=new T.Color(0xabccdc)
 const sand=new T.Color(0xf8d79a),grass=new T.Color(0xa4b54b),loam=new T.Color(0xc0b368)
 const lite=lights?.lite
 const cols=ski?(lite?78:96):60,rows=ski&&!lite?64:48,step=ski?64/rows:1.65
 const spacing=lite ? .983 : .8125,inner=lite?26:32,widen=lite ? .059 : .039
 function piece(group,j){
  const lanes=[]
  const geometry=grid(cols,rows,(i,l)=>{
   const d=j+l*step,mid=bend(d,ski),u=i-cols/2
   const offset=ski?u*(spacing+max(0,abs(u)-inner)*widen):u*.835,x=mid+offset
   const r=abs(offset),side=Math.sign(offset)
   let y=ski?snowHeight(x,d):height(x,d,false),color
   if(ski){
    lanes.push(offset,track.long?forkWidth(d):0)
    color=cold.clone().lerp(snow,.5+.46*sin(.114*d+.089*x)).lerp(dark,smooth((r-27)/16))
   }else{
    const end=max(-d-8,d-length-10)
    const edge=max(r-coast(d,side),end*.52)
    y-=3.5*smooth(end/7.5)
    const line=sin(.31*d+.49*x)*.46+.28*cos(d*.17+.6*x)
    color=loam.clone().lerp(grass,smooth((r+line-1)*.28)).lerp(sand,smooth((edge+.44*line+3.1)*.57))
   }
   return [x,y,-d,x,d,color]
  })
  if(ski)geometry.setAttribute('courseLine',new T.Float32BufferAttribute(lanes,2))
  const m=new T.Mesh(geometry,mat)
  m.receiveShadow=true;group.add(m)
 }
 if(ski)return snowBlocks(scene,length,piece,{ahead:246})
 for(let j=-28;j<length+20;j+=rows*step)piece(scene,j)
}
// Two irregular rings of eroded snow ranges, lit across the face. Their
// slower parallax keeps the horizon deep through changes in altitude.
function ranges(group,map,lights){
 for(let layer=0;layer<2;layer++){
  const n=lights.lite?240:402,m=lights.lite?18:25,far=layer?358:641
  const rock=new T.Color(0x20385e),shade=new T.Color(0x618cb7)
  const geom=grid(n,m,(i,j)=>{
   const a=(i/n-.5)*.704*TAU,v=j/m
   const u=a+.022*sin(4*v+8*a)+layer*4.37
   const ridge=(f,s)=>1-pow(abs(sin(u*f+.89*sin(s*u))),1.1)
   const h=.004+.018*sin(4*u)+.101*ridge(4,2)+.043*ridge(12,5)+.019*ridge(27,7)+.012*ridge(52,18)+.006*ridge(121,11)+.025*sin(1.5*a)**2
   const fissure=.041*sin(u*27+v*3)+.033*sin(u*47-v*4.1)+.015*sin(u*101+sin(v*9))
   const radius=far*(.26+.635*v+.061*sin(5*u)+fissure*(1.01+.36*cos(8*a)))
   const flanks=smooth((abs(sin(a))-.155)/.675)
   const summit=layer?flanks*(.21+1.37*h)-.139:.58*h-.019
   const y=far*(summit*pow(v,1.46)-.189*(1-v)+(.074+.44*flanks)*fissure)
   return [radius*sin(a),y,-radius*cos(a),u*23,v*3,rock.clone().lerp(shade,(layer?.36:.67)+.09*cos(19*a))]
  })
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,map,vertexColors:true,fog:false})
  mat.customProgramCacheKey=()=>'glacier'+layer
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,lights.uniforms)
   s.vertexShader='varying vec3 pos;varying vec3 slope;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    pos=position;
    slope=mat3(modelMatrix)*normal;`)
   s.fragmentShader='uniform vec3 lightDir,mist,glow;uniform float dark,dusk,cloudSea,clock; varying vec3 pos;varying vec3 slope;\n'+s.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`
    vec4 fissure=texture2D(map,vMapUv*vec2(.18,.51));
    vec4 ice=texture2D(map,vMapUv*vec2(.92,2.8)+fissure.rg*.065);
    vec3 n=normalize(slope+vec3(ice.g-.5,ice.b-.5,fissure.g-.5)*.317);
    if(n.y<0.)n=-n;
    float sun=dot(n,lightDir);
    float edge=n.y+.07*sun+.26*(fissure.r-.6)+.21*(fissure.g-.48)+.13*(ice.b-.59);
    float top=smoothstep(.707,.829,edge+.162*smoothstep(2.46,3.05,vMapUv.y));
    vec3 color=mix(vColor.rgb*vec3(.44,.54,.7),vec3(.284,.432,.713),top);
    vec3 warm=mix(vec3(.22,.25,.348),vec3(1.05,.992,.906),top);
    color=mix(color*vec3(.67,.7,.8)*(1.-.42*dusk),warm*glow,smoothstep(.04,.47,sun+fissure.a*.098));
    color*=mix(vec3(1.),vec3(.079,.185,.34),dark);
    float alt=pos.y/length(pos.xz);
    vec4 clouds=texture2D(map,vMapUv*vec2(.092,.61)+vec2(clock*.0018,0.));
    float low=1.-smoothstep(-.183,.111,alt+.03*(fissure.r-.51));
    float sea=1.-smoothstep(-.055,.022,alt+.084*(clouds.r-.6)+.026*(clouds.g-.5));
    color=mix(color,mist,min(.902,.052+low*.541+${layer?'0.0':'.227'}));
    diffuseColor=vec4(mix(color,mist*vec3(1.1,1.13,1.22)*(.83+clouds.r*.29),sea*cloudSea),1.);
    `)
  }
  const ridge=new T.Mesh(geom,mat)
  const root=layer?group:lights.far
  root.add(ridge)
 }
}
function sea(scene,map,track,clock,context){
 const {length}=track
 const geo=new T.PlaneGeometry(890,length+630)
 const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide})
 const mesh=new T.Mesh(geo,mat)
 mesh.rotation.x=-Math.PI/2;mesh.position.set(0,-1.49,-length*.5);scene.add(mesh)
 const reflection=projectedMirror(context.renderer,context.scene,{dome:context.dome,water:mesh})
 mat.onBeforeCompile=s=>{
  s.uniforms.tide=clock
  Object.assign(s.uniforms,reflection.shared)
  s.fragmentShader='uniform float tide,mirrorStrength,mirrorHeight; uniform mat4 mirrorVP; uniform sampler2D mirrorTexture;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 p=(vMapUv-.5)*vec2(890.,${length+630}.)+vec2(0.,${length}.*.5);
   float d=p.y;
   float u=p.x-2.7*sin(.031*d)-1.19*sin(.071*d);
   float dist=max(abs(u)-11.7-9.7*smoothstep(0.,1.,sign(u)*(.51*sin(.036*d-1.2)+.37*sin(.094*d))+.31),
     max(-d-11.,d-${length}.-13.));
   vec4 w=texture2D(map,p*vec2(.013,.028)+vec2(tide*.007,-tide*.013));
   vec4 b=texture2D(map,p*vec2(.082,.195)+vec2(.081*w.g,.029*tide));
   float wave=.45*w.r+.23*w.g+.35*b.g+.17*b.a;
   vec3 color=mix(vec3(.008,.207,.411),vec3(.029,.537,.673),wave);
   color=mix(color,vec3(.059,.783,.674),.82*(1.-smoothstep(0.,12.,dist)));
   float foam=1.-smoothstep(-.48,.31,dist-.7*w.g+.31*sin(3.*w.b+tide*1.7));
   float froth=smoothstep(.63,.84,b.g)*max(0.,cos(dist*3.5+1.71*tide+6.*w.b))*(1.-smoothstep(0.,3.,dist));
   // Keep the shoreline and reflected hulls aligned as the rider moves.
   // Small, short ripples break up the long reflection of a sail.
   vec3 wp=vec3(p.x,mirrorHeight,-p.y);
   vec3 look=normalize(cameraPosition-wp);
   vec4 chop=texture2D(map,p*vec2(.048,.26)+vec2(-tide*.048,.092*w.g+tide*.078));
   vec2 ripple=(b.gr-.5)*vec2(.009,.024)+(chop.gg-.5)*vec2(-.004,.015);
   if(mirrorStrength>.01){
    vec4 q=mirrorVP*vec4(wp,1.);
    vec2 uv=.5+.5*q.xy/max(.001,q.w);
    float edge=smoothstep(.0,.07,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
    float fresnel=pow(1.-clamp(look.y+ripple.y*6.,.0,1.),4.);
    vec3 reflected=texture2D(mirrorTexture,uv+ripple).rgb;
    color=mix(color,reflected*vec3(.91,.98,1.),edge*(.15+.54*fresnel));
   }
   float sparkle=smoothstep(.58,.85,chop.g)*smoothstep(.6,.9,b.g);
   float glitter=.45*smoothstep(.88,1.05,wave)+.94*sparkle;
   diffuseColor=vec4(color+(glitter+.82*foam+froth)*vec3(.91,.975,1.),1.);
  `)
 }
 return {before:(cam,t,state)=>reflection.draw(cam,t,state,0,mesh.position.y),dispose:reflection.dispose}
}


// Low offshore islands, temple roofs and lateen sails frame the riding field.
function archipelago(scene,track,im,map){
 const r=random(6984),b=new Batch(),sails=new Batch(),leaf=new Batch()
 for(const side of [-1,1]){
  for(let d=-69;d<track.length+121;d+=42+r()*39){
   const x=side*(54+58*r())
   const size=7.7+15*r()
   const yaw=r()
   b.pivot(x,-1.67,-d,yaw);leaf.pivot(x,-1.67,-d,yaw)
   for(let j=0;j<6;j++){
    const a=j*2.39,q=.5+r()*.53,z=j*size*.12*sin(a),w=size*.41*q
    const xx=cos(a)*j*size*.15,h=w*(.63+r()*.62)
    b.ball(xx,-.13,z,w,h,w*1.14,0x526573,11,7)
    for(let k=0;k<4;k++){
     const t=k*2.39+a,radius=.14+.17*(.5+.5*sin(k*2.51+j))
     b.ball(xx+w*.96*cos(t),.14,z+w*1.1*sin(t),w*radius,h*radius*.71,w*radius*1.08,k%2?0x657679:0x586970,6,4)
    }
    b.ball(xx,h*.51,z,w*.86,h*.57,w*.88,0x619153,9,5)
    for(let k=0;k<10;k++){
     const cx=xx+w*.6*cos(k*2.41),cz=z+w*.6*sin(k*2.41),a=k*2.46
     const width=w*(.27+.11*sin(1.7*j+k)),dx=cos(a)*width,dz=sin(a)*width
     const low=h*.72,top=low+width*2.76
     const u=k%4===0?.51:.01,v=k%5===0?.01:.51
     leaf.tile([cx-dx,low,cz-dz],[cx+dx,low,cz+dz],[cx+dx,top,cz+dz],[cx-dx,top,cz-dz],0xffffff,[u,v,u+.48,v+.48])
    }
   }
   if(r()>.5)pavilion(b,size*.47,1.96,1.56,2.83,false,0x30566a,.45)
  }
  for(let d=side>0?-12:-24;d<track.length+24;d+=55+48*r()){
   const x=side*(28+14*r())
   sails.pivot(x,-1.55,-d,side*(1.46+.71*r()))
   sails.ball(0,.15,0,.98,.68,3.46,0x703826,10,6)
   sails.ball(0,.44,0,.984,.36,3.38,0xbb7853,10,5)
   for(const edge of [-1,1]){
    const rail=z=>[edge*.92*Math.sqrt(1-(z/3.4)**2),.81+.027*z*z,z]
    for(let i=-3;i<3;i++){
     sails.rod(rail(i),rail(i+1),.038,.037,0xd89c46,4,false)
     sails.rod(rail(i),[rail(i)[0]*.94,.42,i],.052,.041,0x834126,4,false)
    }
    sails.rod([0,6.76,-.53],rail(edge*3),.018,.018,0x73442d,4,false)
   }
   sails.cub(0,.91,2.14,1.24,.61,.93,0xbb602f)
   sails.cub(0,1.23,2.14,1.47,.11,1.16,0x334446)
   for(const size of [1,.66]){
    const z=size===1?-.53:1.36,h=size*6.74,w=1.38*size
    sails.pole(0,.57,z,h,.064,0x673f25,.042,6)
    const p=(u,v)=>[w*(u-.41)*1.8*(1-.24*v),1.07+h*(.821*v+.061*u),z+.49*sin(u*3.14)*sin(v*3.14)]
    for(let i=0;i<6;i++){
     const v=i/6
     sails.rod(p(0,v),p(1,v),.025,.025,0x793927,5)
     for(let j=0;j<4;j++)sails.tile(p(j/4,v),p((j+1)/4,v),p((j+1)/4,v+1/6),p(j/4,v+1/6),size===1?0xe75c33:0xffdea1)
    }
    sails.tile([0,h+.46,z],[1.2,h+.33,z+.1],[1.23,h+.08,z+.17],[0,h+.11,z],0xe3381d)
   }
   for(let j=0;j<15;j++){
    const u=(r()-.5)*1.7,v=2+j*.56
    sails.ball(u,.102,v,.15+r()*.41,.043,.17+r()*.71,0xc9eeee,5,3)
   }
  }
 }
 const foliage=new T.MeshLambertMaterial({map:mapTexture(im.bough,false),alphaTest:.43,side:T.DoubleSide})
 const shore=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 shore.onBeforeCompile=s=>{
  s.uniforms.strata={value:map}
  s.vertexShader='varying vec3 vCliff;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCliff=position;')
  s.fragmentShader='varying vec3 vCliff; uniform sampler2D strata;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec4 fissure=texture2D(strata,vec2(.05*(vCliff.x+.62*vCliff.z),.115*vCliff.y+.019*vCliff.x));
   float wet=1.-smoothstep(-1.47,-.86,vCliff.y-.38*fissure.g);
   diffuseColor.rgb*=.53+.45*fissure.r+.31*fissure.g+.24*fissure.b-.23*wet;
   diffuseColor.rgb+=vec3(.07,.176,.21)*wet;
  `)
 }
 scene.add(b.mesh(shore,false,false),leaf.mesh(foliage,false,false))
 const boats=sails.mesh(null,false,false)
 scene.add(boats)
 return boats
}
function skiArch(q,clock){
 const geom=new T.TorusGeometry(q.width,(q.rare||q.glide) ? .124 : .09,8,58,Math.PI)
 const pos=geom.attributes.position
 // The feet of the arch follow the same slope under the skier's edges.
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),d=q.d-pos.getZ(i)
  const rise=height(q.x+x,d,true)-height(q.x,q.d,true)
  pos.setY(i,pos.getY(i)*3.92/q.width+rise*min(1,(x/q.width)**2)-.066)
 }
 geom.computeVertexNormals()
 const mat=new T.MeshBasicMaterial({color:q.glide?0x08dcd9:q.rare?0xff9b06:0xffbb2f})
 mat.customProgramCacheKey=()=>'snow-silk'
 mat.onBeforeCompile=s=>{
  s.uniforms.trailClock=clock
  s.vertexShader='varying vec2 arc;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n arc=uv;')
  s.fragmentShader='varying vec2 arc;uniform float trailClock;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   float spec=pow(.5+.5*cos((arc.y-.278)*6.283185),37.);
   float cut=smoothstep(.91,.968,cos(arc.x*25.13274));
   float glow=pow(.5+.5*cos(arc.x*41.88-4.41*trailClock),13.);
   float edge=.51+.48*sin(arc.y*6.283185);
   diffuseColor.rgb=diffuseColor.rgb*(.61+.58*edge)+vec3(.52,.56,.56)*(spec+cut+.64*glow);
  `)
 }
 return new T.Mesh(geom,mat)
}
function marks(scene,track,clock){
 const {ski,free,length}=track
 const b=new Batch(),targets=[]
 for(const [i,main] of track.checkpoints.entries()){
  for(const q of [main,main.branch].filter(Boolean)){
   const color=q.glide?0x00adad:q.rare?0xffaa21:i%2?0x09648a:0xd84426
   const accent=q.rare?0xfff8d1:0xffd675
   const y=height(q.x,q.d,ski)
   b.pivot(q.x,y,-q.d)
   if(!free){
    for(const side of [-1,1]){
     const x=q.width*side
     const h=height(x+q.x,q.d,ski)-y
     b.pole(x,h-.22,0,3.86,.056,0x57352c,.041,8)
     b.ball(x,h+3.67,0,.101,.137,.101,accent,8,4)
     b.pole(x,h+3.47,0,.107,.074,accent)
     b.pole(x,h,0,1.14,.087,color,.058)
     for(let j=0;j<14;j++){
      const p=(t,v)=>[x+side*t*1.05,h+3.5-.19*t+.12*sin(t*5+i)-1.24*v*(1-.55*t),.16*sin(t*6+i*.417)]
      b.tile(p(j/14,0),p(j/14,1),p((j+1)/14,1),p((j+1)/14,0),j===1||j===11?accent:color)
     }
     if(!ski)lantern(b,x,1.88+h,0,.68)
    }
   }
   if(q.glide){
    for(let j=0;j<3;j++)for(const side of [-1,1]){
     const p=(span,row)=>{
      const a=side*span*q.width*.68,d=1.23+.87*span+1.67*j+row*.45
      return [a,height(q.x+a,q.d-d,true)-y+.084,d]
     }
     for(let k=0;k<4;k++)b.tile(p(k/4,0),p(k/4,1),p((k+1)/4,1),p((k+1)/4,0),0x08e6d0)
    }
   }
   if(q.hop){
    for(let j=0;j<14;j++){
     const left=q.width*(j/7-1),right=left+q.width/7
     const a=height(q.x+left,q.d,true)-y,c=height(q.x+right,q.d,true)-y
     b.tile([left,a-.04,0],[right,c-.04,0],[right,c+.25,0],[left,a+.25,0],j%2?0x1b7897:0x2798ae)
     b.rod([left,a+.25,0],[right,c+.25,0],.048,.048,0xffd88c,5,false)
    }
    for(let j=0;j<3;j++)for(const side of [-1,1]){
     const p=(t,w)=>[side*t*.72,height(q.x+side*t*.72,q.d-t*.43-1.46*j-1-w,true)-y+.045,1+t*.43+j*1.46+w]
     b.tile(p(0,0),p(0,.22),p(1,.22),p(1,0),0x169db4)
    }
   }
   if(!ski){
    const x=q.side*.91,h=height(x+q.x,q.d,false)-y
    const marker=new T.Mesh(new T.SphereGeometry(.245,18,12),new T.MeshLambertMaterial({color:0xff4b0f,emissive:0xae3104}))
    marker.position.set(q.x+x,y+h+.25,-q.d)
    marker.castShadow=true
    scene.add(marker)
    targets.push({q,marker,base:marker.position.clone()})
    b.band(x,.052+h,0,.71,.087,0xffebae)
   }
   if(free||q.rare||q.glide){
    const marker=ski?skiArch(q,clock):new T.Mesh(new T.TorusGeometry(q.width,free?.116:.065,8,52,Math.PI),new T.MeshBasicMaterial({color:0xffca56}))
    if(!ski)marker.scale.y=3.65/q.width
    marker.position.set(q.x,y+(ski?0:.13),-q.d)
    scene.add(marker)
    targets.push({q,marker})
   }
  }
 }
 for(const {x,d,width} of track.pads){
  const y=height(x,d,ski)
  b.pivot(x,y,-d)
  for(let side of [-1,1]){
   const cx=side*width
   const h=height(x+cx,d,ski)-y
   b.pole(cx,h-.16,0,1.43,.052,0x935229,.033,6)
   b.ball(cx,h+1.27,0,.098,.136,.098,0xffd78e,7,4)
   b.tile([cx,h+1.24,0],[cx+side*.46,h+1.17,.12],[cx+side*.46,h+.98,.08],[cx,h+.84,0],0xe78920)
   for(let j=0;j<4;j++){
    const p=(t,w)=>{
     const a=t*cx*.88,v=1.4*j+.96*t+.43*w+.87
     return [a,height(x+a,d-v,ski)-y+.074,v]
    }
    for(let k=0;k<4;k++)b.tile(p(k/4,0),p(k/4,1),p((k+1)/4,1),p((k+1)/4,0),j===0?0xf48528:0xffc752)
   }
  }
 }
 const middle=bend(length,ski)
 b.pivot(middle,height(middle,length,ski),-length)
 gate(b,4.6)
 scene.add(b.mesh(null,true,true))
 return (elapsed,d)=>{
  for(const {marker,q,base} of targets){
   if(ski)marker.visible=q.d-d<172&&q.d-d> -18
   if(base&&q.struck!=null){
    const t=elapsed-q.struck
    marker.position.set(base.x+q.side*(1.55*t+.36*sin(2*t)),base.y+max(0,9*t-6*t*t),base.z-28*t)
    marker.visible=t<1.42
   }else if(!base&&q.passed!=null){
    marker.material.color.setHex(0xfff8c6)
    marker.visible=elapsed-q.passed<.6
   }
  }
 }
}
export function landscape(scene,track,im,context){
 const map=grain(),clock={value:0}
 const peaks=new T.Group()
 let boats,mirror,lights,scenery,temple
 if(track.ski){
  scene.add(peaks);lights=alpineLights(context,peaks,track);ranges(peaks,map,lights);cloudBasin(peaks,map,lights)
  scenery=skiScenery(scene,track,map,lights,grid)
  temple=cloudTemple(peaks,lights)
 }else{
  mirror=sea(scene,map,track,clock,context);boats=archipelago(scene,track,im,map)
 }
 const ground=terrain(scene,track,map,lights)
 const trees=addTrees(scene,im,track,lights?.lite)
 const courseMarks=marks(scene,track,clock)
 return {
  step(t,p){
   if(track.ski){ground(p.z);lights.step(t,p);scenery(p.z);temple(p.z)}
   else boats.position.y=sin(t*1.61)*.082
   clock.value=t;courseMarks(p.elapsed,p.z)
   trees.visibleAt(p.z)
  },
  reflect:mirror?.before,
  cleanup(){mirror?.dispose();scenery?.dispose();trees()}
 }
}

export function highSky(dome,ski){
 if(ski)return alpineSky(dome)
 const mat=dome.material
 mat.fragmentShader=`varying vec3 dir;
 uniform sampler2D day;
 uniform sampler2D haze;
 uniform float time;
 void main(){
  vec3 ray=normalize(dir);
  float angle=atan(ray.x,-ray.z)/6.283185;
  float h=asin(clamp(ray.y,-1.,1.));
  vec2 uv=vec2(.5+angle*.925+.006*sin(time*.023),clamp(.16+.82*h,.014,.986));
  vec3 sky=texture2D(day,uv).rgb;
  float sun=max(0.,dot(ray,normalize(vec3(-.48,.38,-.79))));
  sky+=vec3(1.,.78,.519)*(.1*pow(sun,11.)+.64*pow(sun,99.)+1.5*pow(sun,1170.));
  sky=mix(vec3(.91,.926,.81),sky,smoothstep(-.066,.109,h));
  gl_FragColor=vec4(sky,1.);
  #include <colorspace_fragment>
 }`
}
