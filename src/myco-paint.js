import * as T from 'three'
import {random} from './atlas.js'

// A tileable, band-limited field shared by stone, mycelia, gills and water.
function noise(){
 const s=256,rnd=random(33821),pixels=new Uint8Array(s*s*4)
 const layers=[4,8,16,32,64,128].map(n=>{
  const a=Float32Array.from({length:n*n},()=>rnd())
  return (u,v)=>{
   const x=u*n,y=v*n,i=x|0,j=y|0,t=x-i,h=y-j
   const p=(i,j)=>a[(i%n)+(j%n)*n],l=t*t*(3-2*t),w=h*h*(3-2*h)
   return ((1-l)*p(i,j)+l*p(i+1,j))*(1-w)+((1-l)*p(i,j+1)+l*p(i+1,j+1))*w
  }
 })
 for(let i=0;i<s*s;i++){
  const u=(i%s)/s,v=(i/s|0)/s
  const [a,b,c,d,e,f]=layers.map(h=>h(u,v))
  pixels[i*4]=255*(.37*a+.275*b+.185*c+.085*d+.06*e+.025*f)
  pixels[i*4+1]=255*(.45*d+.38*e+.17*f)
  pixels[i*4+2]=255*(.55*b+.35*c+.1*e)
  pixels[i*4+3]=255*rnd()
 }
 const map=new T.DataTexture(pixels,s,s)
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true
 map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true
 return map
}
const field=`
varying vec3 P,N,C;
varying vec2 U;
varying vec3 A;
uniform float night,t;
uniform vec4 lamp;
uniform sampler2D grain;
`
const noiseGL=`
vec3 hash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.xxy+v.yzz)*v.zyx);
}
float power(float x,float y){return pow(max(0.,x),y);}
vec4 cloud(vec2 p){return texture2D(grain,p);}
vec3 shine(vec3 P,vec3 rgb){
 vec3 ray=P-cameraPosition;
 float d=length(ray);
 vec3 rd=normalize(ray);
 vec3 L=normalize(vec3(-.2,.65,-.76));
 float hue=power(dot(rd,L),5.);
 float mist=1.-exp(-d*(.009+.007*night)*smoothstep(5.,36.,d));
 vec3 fog=mix(vec3(.28,.58,.63),vec3(.07,.10,.25),night);
 fog+=hue*mix(vec3(.62,.49,.34),vec3(.10,.21,.35),night);
 fog+=.10*max(0.,rd.y)*mix(vec3(1.,1.,.91),vec3(.04,.1,.35),night);
 float u=cloud((P.xz+(P.y-18.)*vec2(.4,.67))*.023).b;
 float gaps=smoothstep(.39,.75,u);
 rgb*=mix(.66+gaps*.45+.09*clamp(P.y*.07,0.,1.),1.,night);
 vec2 start=cameraPosition.xz+cameraPosition.y*vec2(.42,.25)-vec2(2.,-3.);
 vec2 orient=rd.xz+rd.y*vec2(.42,.25);
 float q=max(.001,dot(orient,orient));
 float along=-dot(start,orient)/q;
 vec2 gap=start+along*orient;
 float rayWidth=length(gap);
 float beam=exp(-.064*rayWidth*rayWidth)+.46*exp(-.42*pow(abs(rayWidth-6.5),2.));
 beam*=smoothstep(0.,6.,along)*smoothstep(0.,6.,d-along);
 beam*=.42+.58*abs(sin(gap.x*2.11+gap.y*.74+.38*sin(gap.x*3.)));
 vec3 glow=mix(vec3(1.,.92,.63),vec3(.15,.32,.72),night)*(.21-.059*night)*beam;
 vec3 offset=lamp.xyz-P;
 float falloff=lamp.w/(1.+dot(offset,offset));
 return mix(rgb,fog,mist)+glow+vec3(.098,.191,.20)*falloff;
}
`
export function palette(initialNight){
 const uniforms={t:{value:0},night:{value:+initialNight},grain:{value:noise()},lamp:{value:new T.Vector4(0,0,0,0)}}
 function paint(code,option={}){
  const {vary='',vert='',frag='',effects='',...props}=option
  return new T.ShaderMaterial({
   uniforms,vertexColors:true,side:T.DoubleSide,
   vertexShader:`${field}
    ${vary}
    attribute vec3 meta;
    void main(){
     P=(modelMatrix*vec4(position,1.)).xyz;
     C=sqrt(max(color,vec3(.0)));
     U=uv;N=normalize(mat3(modelMatrix)*normal);A=meta;
     ${vert}
     gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
   fragmentShader:`${field}
    ${noiseGL}
    ${vary}
    ${frag}
    void main(){
     vec3 col,V=normalize(cameraPosition-P);
     vec3 L=normalize(vec3(-.29,.74,-.57));
     vec3 n=normalize(N);
     float lambert=dot(n,L),rim=1.-abs(dot(V,n));
     float opacity=1.;
     ${code}
     ${effects||'col=shine(P,col);'}
     gl_FragColor=vec4(col*col,opacity);
     #include <colorspace_fragment>
    }`,
   ...props,defaultAttributeValues:{color:[1,1,1],uv:[0,0],meta:[0,0,0]}
  })
 }
 return {paint,uniforms}
}

export const mycosphere=`
float side=U.x*6.283185,seed=A.z;
vec2 disk=vec2(sin(side),cos(side))*U.y;
vec4 marbling=cloud(disk*.6+seed);
vec4 freckles=cloud(P.xz*.32+seed);
float grainTone=.14*(marbling.g-.5)+.09*(freckles.g-.5);
float light=.5+.5*lambert;
vec3 lum=mix(C,vec3(1.),.38);
vec3 dark=C*vec3(.16,.16,.29)+vec3(.027,.045,.09);
if(A.x<.5){
 // Flared fibrous stems, stained by the neighbouring caps.
 vec4 ridges=cloud(vec2(U.x*5.+.083*sin(U.y*7.+seed),U.y*.21+seed));
 float fiber=.10*cos((U.x+ridges.r*.052)*285.)+.34*ridges.r+.33*ridges.b;
 float gradient=power(U.y,1.4)+.32*power(1.-U.y,3.);
 vec3 subsurface=mix(vec3(.95,.80,.6),C,.25+.59*night);
 col=mix(vec3(.18,.205,.2),dark,night);
 col+=subsurface*(.21+gradient*.63+light*.26)*(fiber+.53)*mix(1.,.53,night);
 col*=A.y+grainTone;
 col+=lum*(.085+.17*night)*power(rim,2.);
 col+=lum*.27*power(U.y,8.);
}else if(A.x<1.5){
 // Alternating long and short lamellae under a translucent umbrella.
 float j=U.x*78.+seed+.19*sin(U.y*10.+seed+side*5.);
 float vein=abs(fract(j)-.5);
 float line=.6*power(1.-2.*vein,2.8)+.40*abs(sin(j*3.14159));
 float fine=sin(j*6.28318)*.12;
 float gills=.87-.39*line+fine+.045*sin(j*1.571);
 float edge=power(U.y,8.);
 float glow=(.36+.64*night)*(.89+.11*sin(t*1.47+seed));
 vec3 layer=mix(C*.74+vec3(.115,.054,.12),lum,.45+edge*.4);
 col=layer*(gills+.47*glow+grainTone)+lum*edge*.22;
 col+=vec3(.16,.14,.06)*power(1.-U.y,4.);
}else{
 // Pigment, tiny pores and raised, differently sized scales on the cuticle.
 float r=U.y;
 float ice=marbling.b*.27+power(abs(cos(side*29.+r*1.7+marbling.b*2.5)),5.)*.094*r;
 float edge=smoothstep(.79,1.,r+ice*.09);
 float grad=smoothstep(.24,.94,r+ice*.36);
 vec3 skin=mix(C*.54+vec3(.028,.047,.093),C*.86,grad);
 skin*=.87+.25*light+grainTone+ice*.51;
 skin*=mix(1.,.63+.53*grad,night);
 vec2 p=disk*6.9+seed+marbling.rg*.19;
 vec3 al=hash(floor(p));
 vec2 scale=(fract(p)-.5-(al.rg-.5)*.36);
 float e=length(scale)-(.035+.234*al.b*al.b);
 float size=smoothstep(.30,.63,al.b);
 float relief=size*(1.-smoothstep(-.018,.012,e))*(1.-smoothstep(.72,.9,r));
 skin=mix(skin,mix(vec3(.99,.92,.77),lum,night)*(.83+.21*al.r-.27*scale.y),relief*.94);
 skin+=vec3(.2,.16,.07)*size*clamp((-scale.y)*4.,0.,1.)*(1.-smoothstep(.01,.075,abs(e)));
 float pores=smoothstep(.79,.93,freckles.g)*smoothstep(.57,.73,marbling.b);
 float pin=smoothstep(.70,.91,marbling.g)*grad;
 skin+=(.4+night*.74)*lum*(pores+pin);
 vec3 highlight=normalize(L+V);
 skin+=vec3(1.,.94,.76)*(.09+.33*freckles.r)*power(dot(n,highlight),23.)*(1.-night*.67);
 col=skin+lum*edge*(.21+.29*night)+C*power(rim,2.)*.18;
 col+=vec3(.19,.21,.22)*smoothstep(.96,1.,r);
 float pulse=max(0.,1.-abs(length(P-foot.xyz)-foot.w*4.1)*3.3);
 col+=vec3(.4,.59,.81)*pulse*max(0.,1.-foot.w);
}
`
export const crystal=`
float g=power(rim,2.)+.25*power(max(0.,dot(-V,L)),3.);
float h=smoothstep(.27,.9,A.x);
vec3 f=C*(.54+.23*lambert+.04*sin(floor(P.y*15.)*1.2));
col=f+(.17+.20*n.y+.4*g)*vec3(.5,.76,.81)+C*(.55+.4*night)*h;
col*=.68+.43*cloud(P.xz*.72+P.y*.11).g;
col+=vec3(.42,.53,.47)*h*power(A.x,6.);
`
export const rock=`
vec2 p=vec2(P.x+P.z*.54,P.y-P.z*.34);
vec4 a=cloud(p*.048),b=cloud(p*.172+a.r*.31),d=cloud(p*.39+b.r*.05);
float k=clamp(.5*lambert+.44,.04,1.);
float moss=smoothstep(.34,.6,n.y*.50+.52*b.b-.55*a.r+.32*d.g);
float stripe=smoothstep(.43,.51,a.b+.1*b.g);
vec3 stone=mix(vec3(.285,.255,.315),vec3(.075,.097,.198),night)+vec3(.083,.1,.152)*stripe;
vec3 green=mix(vec3(.19,.37,.268),vec3(.071,.203,.248),night);
col=mix(stone,green,moss)*(.65+.27*b.r+.41*d.g+.28*(a.r-.5)+k*.45);
col*=.71+.53*C;
col+=vec3(.38,.8,.9)*smoothstep(.905,.99,d.g)*moss;
col+=vec3(.07,.1,.103)*power(rim,2.);
`
export const ground=`
vec4 a=cloud(P.xz*.058),b=cloud(P.xz*.21),f=cloud(P.xz*.91);
float s=clamp(n.y*.9+.6*a.r+.22*b.r-.44,.12,1.);
vec3 loam=mix(vec3(.21,.16,.19),vec3(.1,.065,.17),night);
vec3 moss=mix(vec3(.22,.44,.29),vec3(.038,.157,.2),night);
float shingle=clamp(.5+.58*sin(.43*P.x+.2*P.z+7.*a.b)+.41*(f.g-.5),0.,1.);
float green=smoothstep(.48,.84,b.r*.8+.47*f.r+P.y*.05);
col=mix(loam,moss,green)*(.27+.84*b.g+.61*f.g)*s;
col+=vec3(.16,.135,.12)*shingle*(1.-night);
col=mix(col,vec3(.085,.265,.275),1.-smoothstep(-.11,.26,P.y));
col*=A.x;
col+=C*(.42+.58*night)*(f.g+.5);
col*=.44+.56*texture2D(contacts,.5+P.xz/120.).r;
`
export const botanical=`
float v=clamp(n.y*.37+.53,0.,1.);
float vein=.8+.2*abs(sin(18.*U.x+U.y*4.));
col=C*vein*(.52+.56*v+.11*U.y)*mix(vec3(1.),vec3(.43,.62,.91),night);
col+=.13*power(U.y,5.)*(C+vec3(.02,.04,.05));
`
export const gleam=`
col=C*(1.12+.12*sin(t*2.+P.y*3.+P.z))+.16;
`

