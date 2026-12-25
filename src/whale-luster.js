// The body, eyelids and fins share a clock, a touch response and the current
// sky. Swap only the pigment stage, so Three still handles the sky and fog.
export function enamel(s,tide,moon){
 s.uniforms.tide=tide
 s.uniforms.moon=moon
 const header='uniform vec2 tide; uniform float moon;\n'
 s.fragmentShader=header+s.fragmentShader
 s.vertexShader=header+s.vertexShader
}

// A few branching folds run from the corners out onto the actual cheek.
// Lid and hull share object-space coordinates, so the cuts cross the seam
// without an extra decal and stay anchored as the animal turns.
const corners=`
varying vec2 orbitPoint;
float crease(vec2 p,float pitch,float curl,float lengthX,float thickness,float phase){
 float t=p.x;
 float wave=sin(16.*t+phase)+.36*cos(35.*t-2.*phase)+.18*sin(73.*t+phase);
 float y=p.y-t*(pitch+curl*t)-.007*wave;
 float edge=1.-smoothstep(.46*lengthX,lengthX,t);
 float z=y/(thickness*(.68+1.17*t));
 float line=exp(-z*z);
 float shoulder=exp(-.45*(z-2.1)*(z-2.1));
 return (.54*shoulder-line)*edge;
}
vec3 fanColor(vec3 col,vec2 q){
 float t=abs(q.x)-.466;
 if(t<-.115||t>.728||abs(q.y)>.53)return col;
 float left=1.-step(0.,q.x);
 vec2 p=vec2(t,q.y+.024*sign(q.x));
 p.y+=.016*sin(14.*p.y+3.*t+.67);
 float central=crease(p,-.058-.24*left,.386,.633,.024,2.);
 float a=crease(p+vec2(.017,-.045),.42+.016*left,-.718,.454,.019,.5);
 float b=crease(p+vec2(.012,.067),-.68+.23*left,.74,.601-.12*left,.021,3.7);
 float c=crease(p+vec2(.013,.118),-.78+.27*left,-.241,.352,.012,1.2);
 float d=crease(p+vec2(.061,-.214),.5+left*.14,-.32,.533,.024,1.9);
 float curve=central+.67*a+.74*b+.38*c+.49*d;
 float edge=smoothstep(-.095,.123,t);
 float depth=clamp(curve*edge,-1.,1.);
 col*=1.+min(0.,depth)*.83;
 col+=vec3(.061,.121,.157)*max(0.,depth);
 return col;
}
`

export function skinLight(s,tide,moon){
 enamel(s,tide,moon)
 // g records the underside of the throat. Movement there can never shift the
 // saddle, eye, metalwork, or the feet of a traveller standing on the back.
 s.vertexShader='varying vec2 orbitPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  orbitPoint=position.xy+vec2(4.86,-.842);
  float breath=sin(tide.x*.61-uv.x*5.);
  transformed.y-=color.g*(breath*.077+.062*tide.y);
  transformed.z*=1.+.019*breath*color.g;
  float arch=smoothstep(5.7,9.4,position.x);
  transformed.y+=arch*.244*sin(tide.x*.563-.52);
  transformed.z+=arch*.093*sin(tide.x*.331-.72);
 `)
 s.fragmentShader=corners+s.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`
  vec2 p=vMapUv;
  vec3 grain=texture2D(map,vec2(p.x*1.84,p.y*.93)).rgb;
  vec3 cloud=texture2D(map,p*.746+vec2(.35,-.1)).rgb;
  float edge=p.y-vColor.r;
  float wave=.005*sin(p.x*192.+cloud.b*4.)+.004*sin(77.*p.x)+.003*sin(313.*p.x)+.018*(grain.b-.22);
  float r=sin(3.1*p.x+8.*p.y+grain.g);
  float mark=smoothstep(-.002,.003,edge+wave);
  float line=(1.-p.y)*17.2*(.147+.912*smoothstep(.0,.391,p.x)+.84*p.x)+.196*sin(p.y*12.+p.x*6.);
  float phase=line*6.283+.13*r+.21*grain.b;
  float fold=.5+.5*cos(phase);
  float density=(1.-smoothstep(.42,.75,p.x))*(1.-smoothstep(.93,1.,p.y));
  float crease=smoothstep(.81,.991,fold);
  // Warm porcelain ridges and cold blue hollows. A second narrow highlight
  // lights the rounded inner edge, including when seen from underneath.
  vec3 milk=mix(vec3(.27,.58,.715),vec3(1.,.804,.59),smoothstep(.023,.26,edge+.03*r));
  milk=mix(milk,vec3(.97,.87,.734),.40)+vec3(.108,.015,-.046)*sin(line*2.)*density;
  milk*=1.-vec3(.477,.338,.176)*density*crease-.132*density*fold*fold;
  milk*=.887+cloud.g*.34+grain.b*.18;
  milk+=vec3(.184,.108,.051)*max(.0,sin(phase))*density;
  milk+=vec3(.105,.157,.177)*smoothstep(.49,.82,p.y);
  vec3 blue=mix(vec3(.025,.079,.204),vec3(.036,.254,.385),smoothstep(-.21,-.008,edge));
  blue+=vec3(.018,.034,.039)*r+vec3(.019,.014,.004)*sin(23.*p.y+143.*p.x+grain.b*4.)*.46;
  blue+=grain*vec3(.48,.57,.52)+cloud*vec3(.36,.35,.28);
  blue*=.742+.23*cloud.b;
  float pearl=smoothstep(.14,.79,grain.r);
  blue+=vec3(.64,.35,.062)*pearl;
  // A band of light travels from muzzle to fluke, strongest just below
  // the lateral line. The eye and jewellery remain anchored as it passes.
  float swell=.5+.5*sin(37.*p.x-13.*p.y+cloud.b*4.-tide.x*1.53);
  float foam=smoothstep(.22,.61,grain.b+.24*cloud.b);
  float shoal=1.-smoothstep(.0,.168,abs(edge+.063));
  blue+=vec3(.006,.133,.128)*shoal*(.38+swell)*(.21+.87*foam+moon*.36);
  vec3 pigment=fanColor(mix(blue,milk,mark)*vColor.b,orbitPoint);
  vec3 N=normalize(vNormal);
  vec3 eye=normalize(vViewPosition);
  float rim=1.-abs(dot(N,eye));
  vec3 glint=reflect(-eye,N);
  float glaze=pow(max(dot(glint,vec3(-.28,.86,.425)),0.),13.);
  float metallic=pow(max(dot(glint,vec3(.594,.641,.486)),0.),27.);
  vec3 silver=mix(vec3(.903,.826,.616),vec3(.329,.734,1.),moon);
  totalEmissiveRadiance+=rim*rim*vec3(.089,.207,.23)*(.53+cloud.b+moon*.32);
  totalEmissiveRadiance+=silver*(.12*glaze+.226*metallic)*(.57+grain.b*1.16)*(1.-.78*mark)*vColor.b;
  diffuseColor.rgb=pigment;
  totalEmissiveRadiance+=pigment*mix(vec3(.172,.191,.296),vec3(.199,.24,.279),mark);
  float twinkle=.79+.21*sin(200.*p.x+70.*p.y+2.76*tide.x);
  totalEmissiveRadiance+=vec3(1.,.594,.143)*pearl*(1.-mark)*twinkle*(1.17+moon*1.8+tide.y);
 `)
}
export function cornea(s,tide,moon,skin,sky,look){
 enamel(s,tide,moon)
 s.uniforms.freckles={value:skin}
 s.uniforms.seascape=sky?.day??{value:skin}
 s.uniforms.moonrise=sky?.night??{value:skin}
 s.uniforms.watch=look
 s.vertexShader='attribute vec2 cheekUv; varying vec2 orbitPoint; varying vec3 shellUv; varying vec3 sight;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   orbitPoint=position.xy+vec2(4.86,-.842);
   shellUv=vec3(cheekUv,uv.x);
   // View direction in the eye's tangent frame, including the slope of
   // the cheek. A single geometry handles both sides of the whale.
   vec3 localEye=(cameraPosition-(modelMatrix*vec4(position,1.)).xyz)*mat3(modelMatrix);
   localEye.z*=sign(position.z);
   sight=normalize(localEye);
 `)
 s.fragmentShader=corners+`
   uniform sampler2D freckles;
   uniform sampler2D seascape;
   uniform sampler2D moonrise;
   uniform vec4 watch;
   varying vec3 shellUv;
   varying vec3 sight;
   // Scattered mottling at several physical scales. Coordinates are stored
   // in the tissue so stretching a lid carries every speckle and every furrow.
   float salt(vec2 p){
    vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
    h+=dot(h,h.yzx+19.19);
    return fract((h.x+h.y)*h.z);
   }
   float leather(vec2 p){
    vec2 a=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(salt(a),salt(a+vec2(1.,0.)),f.x),
               mix(salt(a+vec2(0.,1.)),salt(a+1.),f.x),f.y);
   }
   vec4 lidPigment(vec3 atr,vec3 hue,vec3 view,float time){
    float u=atr.x,s=atr.y,r=atr.z;
    float tip=abs(u),end=smoothstep(.71,1.,tip);
    float upper=.5+.5*s;
    float wide=1.-end;
    vec2 p=vec2(u*1.74,r*s);
    float broad=leather(p*4.63+12.07);
    float pit=leather(p*34.7+.14*broad);
    float tiny=leather(p*117.3+.67*pit);
    float saltPatch=.6*leather(p*14.7+.35)+.26*pit+.14*tiny;
    float freckles=smoothstep(.665,.90,saltPatch+.12*broad);
    // Wrinkle fields cross the crest of the fold. Outer and inner runs
    // spread apart at the corners like a fan and soften at a distance.
    float contour=r+.013*sin(11.*u+4.77*r)+.008*cos(23.*u-r*5.)+.011*(pit-.5);
    float sweep=contour*(19.8+2.74*sin(u*4.2))+3.72*u*u-.94*s*u;
    sweep+=.46*sin(16.*u+5.*r+3.72*broad)+.36*leather(12.*p);
    float crinkle=sin(6.283185*sweep+.47*tiny);
    float detail=1.-smoothstep(.22,.67,fwidth(sweep));
    float w=pow(max(0.,crinkle),2.);
    float fine=sin((u+sin(r*7.)*.009)*604.+8.*broad+2.29*pit);
    float rib=mix(crinkle,fine,.49*smoothstep(.41,.89,tip))*detail;
    // Dark crease at the root, a smaller one just behind the lashless
    // waterline. Avoid regular rings and keep a little light on the banks.
    float recess=abs(contour-.712+.032*sin(u*4.7+upper));
    float valley=exp(-recess*14.)*(1.-.62*smoothstep(.4,.88,tip));
    float inner=exp(-abs(contour-.225)*26.);
    float front=1.-smoothstep(.111,.654,r);
    float cap=exp(-pow(abs(r-.396)*3.85,2.));
    float angle=.42+.21*u*s+.26*sin(time*.217)+.34*view.x;
    float reflected=smoothstep(.52,.99,.54+.49*cos(u*4.8-angle));
    vec3 high=vec3(.052,.151,.28)+hue*vec3(.15,.22,.17);
    vec3 low=vec3(.004,.013,.048)+hue*vec3(.088,.065,.096);
    float facing=.34+.22*upper+.19*reflected+.19*view.y;
    vec3 c=mix(low,high,.48*facing+.28*cap+.14*front);
    c*=.57+.29*broad+.26*pit+.19*tiny;
    c+=freckles*vec3(.068,.108,.145)*(.21+.63*cap+.36*upper);
    c*=.97+(rib*.36-.52*detail*w)*(.52+.72*broad);
    c*=max(.035,1.-1.14*valley-.74*inner);
    c*=1.-.85*end*(1.-smoothstep(.1,.67,r));
    c*=1.-.61*exp(-abs(contour-.637)*18.);
    float split=exp(-abs(contour-.795)*21.);
    c+=vec3(.019,.04,.061)*split*(.33+reflected)*(.51+.57*pit);
    float film=exp(-abs(r-.085)*14.)*(.22+.78*reflected);
    float lip=exp(-abs(r-.049)*97.)*(.13+.96*smoothstep(.37,.71,pit*.54+tiny*.46));
    float tear=exp(-abs(contour-.155)*15.)*(.28+reflected);
    c+=vec3(.196,.316,.35)*(film*.28+tear*.23+lip*.82)*wide*(1.12-.57*upper);
    float sheen=pow(max(0.,cos(6.14*(u-view.x*.35)+s*.51+2.13*r)),7.);
    float gleam=smoothstep(.565,.946,pit*.47+tiny*.29+.19*rib+.21*sheen);
    c+=vec3(.236,.347,.385)*gleam*(.22+.69*reflected)*(.77+.23*upper)*(1.-valley);
    c*=.77+.23*watch.w;
    c*=.18+.82*smoothstep(0.,.081,r);
    float creaseEnd=exp(-abs((1.-tip)-(.033+.127*r+.029*sin(7.*r)))*22.);
    c*=1.-.61*creaseEnd*smoothstep(.09,.44,r);
    float edgeFade=(1.-smoothstep(.72,.976,r))*(1.-smoothstep(.29,.939,tip)*smoothstep(.079,.72,r));
    return vec4(c,edgeFade);
   }
   float caustic(vec2 p,vec2 center,float radius){
     vec2 v=(p-center)/radius;
     return 1.-smoothstep(.64,1.02,dot(v,v));
   }
 `+s.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  if(shellUv.z<.145){
   vec3 hue=texture2D(freckles,shellUv.xy).rgb;
   diffuseColor.rgb=diffuseColor.rgb*(.86+1.36*hue.b)+hue*vec3(.254,.253,.297);
   if(shellUv.z>=.094){
    vec4 wetSkin=lidPigment(vColor.rgb,hue,sight,tide.x);
    diffuseColor.rgb=fanColor(wetSkin.rgb,orbitPoint);
    diffuseColor.a*=wetSkin.a;
   }
   diffuseColor.rgb*=mix(vec3(1.),vec3(.626,.708,.834),moon);
  }else{
   vec2 p=(vMapUv-.5)*5.29;
   vec2 aim=vec2(.287,.215)*sight.xy+watch.xy;
   vec2 q=p-aim;
   q.y-=.048;
   q.y*=1.071;
   float d=length(q);
   float rim=1.-smoothstep(.905,1.,d);
   float light=smoothstep(-.44,.56,-q.y);
   float band=1.-smoothstep(.0,.136,abs(d-.756));
   float pupil=.703+.064*moon+.053*watch.z+.014*sin(.841*tide.x);
   pupil+=.009*sin(31.*q.x+1.871)+.007*cos(q.y*19.)-.042*max(.0,q.y)*cos(5.17*q.x);
   float indexR=.548+.452*clamp((d-pupil)/(1.-pupil),0.,1.);
   vec2 coord=q*(indexR/max(.001,d));
   vec3 pigment=texture2D(map,vec2(.5546875,.5)+coord*vec2(.35,.373)).rgb;
   float mist=leather(q*28.)*.61+leather(q*74.)*.39;
   vec3 ink=mix(vec3(.0011,.003,.014),vec3(.004,.014,.038),light);
   ink+=vec3(.006,.014,.031)*smoothstep(.32,.82,mist)*(.48+.29*light);
   float halo=smoothstep(.01,.142,d-pupil)*(1.-smoothstep(.742,.936,d));
   vec3 folds=pigment*vec3(.46,.79,1.)*(.36+light*.61)+vec3(.007,.028,.077)*light*band;
   folds+=vec3(.02,.083,.085)*light*halo;
   folds+=vec3(.193,.117,.051)*(1.-smoothstep(.014,.077,abs(d-pupil-.045)))*light;
   vec3 iris=mix(ink,folds,smoothstep(pupil-.023,pupil+.012,d));
   vec3 sclera=mix(vec3(.011,.024,.044),vec3(.042,.087,.144),light);
   sclera*=.34+.71*smoothstep(1.01,1.24,d);
   sclera+=vec3(.061,.114,.139)*smoothstep(1.19,1.37,d)*(.19+.74*mist);
   vec3 eye=mix(sclera,iris,1.-smoothstep(.988,1.034,d));
   float gap=vColor.r,open=watch.w;
   float shadow=(.21+.79*smoothstep(0.,.228,gap))*(1.-.78*smoothstep(.57,.997,gap));
   float corner=1.-smoothstep(.77,1.86,abs(p.x));
   eye*=shadow*(.32+.68*corner)*(.8+.2*open);
   // Magnified reflection of the actual world panorama over the pupil.
   vec2 bowl=p-aim*.296;
   vec2 refl=bowl*vec2(.58,.66)-sight.xy*.273;
   float horizon=refl.y-.113+.27*refl.x*refl.x+.017*sin(refl.x*7.+tide.x*.294);
   horizon+=.019*(mist-.5)+.012*sin(44.*refl.x+refl.y*6.+tide.x*.67);
   vec2 uvSky=vec2(.549-refl.x*.574,.213+horizon*1.13);
   vec3 view=mix(texture2D(seascape,uvSky).rgb,texture2D(moonrise,uvSky+vec2(.0,.065)).rgb,moon);
   float above=smoothstep(-.067,.02,horizon);
   vec3 cloud=view*(.069+.117*above+.23*moon);
   float wave=.56+.29*sin(refl.x*44.+tide.x*.95)+.15*sin(refl.x*81.+tide.x*.72);
   float crest=exp(-abs(horizon+.036)*62.)*wave*wave;
   eye+=(cloud+vec3(.117,.182,.24)*crest)*smoothstep(-.185,.063,horizon)*(.36+.64*rim)*corner*shadow;
   eye+=vec3(.044,.193,.284)*exp(-abs(d-.854)*17.)*light*rim*corner;
   // The upper glint moves more slowly than the iris. A thin film near
   // the lower eyelid picks up the reflected sky and the warm shore.
   vec2 gleam=refl+vec2(.087*watch.x,.061*watch.y);
   vec2 disc=gleam-vec2(.152,.202);
   float beam=exp(-dot(disc,disc)*42.);
   float haze=exp(-dot(disc,disc)*13.);
   float sun=1.-smoothstep(.023,.069,length(disc*vec2(.9,1.07)));
   float speck=caustic(gleam,vec2(.074,.165),.021)+caustic(gleam,vec2(.246,.219),.008);
   float secondary=caustic(gleam,vec2(-.231,-.24),.023)+.67*caustic(gleam,vec2(-.258,-.216),.009);
   vec3 glint=vec3(.66,.894,1.)*(beam*.387+haze*.112)+vec3(1.,.96,.827)*1.29*sun+vec3(.91,.973,1.)*.93*speck;
   glint+=vec3(.57,.95,1.)*secondary;
   glint+=vec3(.57,.903,1.)*.26*exp(-108.*dot(gleam+vec2(.233,.24),gleam+vec2(.233,.24)));
   float rimSun=1.-smoothstep(.0,.083,abs(length(gleam*vec2(.91,1.))-.525));
   glint+=vec3(.176,.317,.339)*rimSun*rimSun*max(0.,-.66*q.x-.88*q.y)*.59;
   float mirror=.7+.3*sin(123.*gleam.x+gleam.y*42.);
   glint+=vec3(.23,.434,.536)*mirror*exp(-74.*abs(length(gleam)-.49))*smoothstep(.286,.422,-gleam.x);
   float edgeLight=1.-smoothstep(.001,.039,abs(gap-.051+.008*sin(4.42*p.x)));
   float wet=(.56+.087*sin(p.x*22.)+.28*sin(p.x*5.+tide.x*.63))*edgeLight*corner;
   float meniscus=exp(-77.*abs(gap-.033-.006*sin(6.3*p.x)))*(.38+.62*mist);
   float shine=exp(-18.*abs(d-.955))*(.17+.83*light);
   eye+=vec3(.072,.196,.253)*shine*corner*shadow;
   eye+=glint*corner*open*shadow+vec3(.073,.152,.192)*wet*open;
   eye+=vec3(.26,.48,.53)*meniscus*open*corner;
   eye+=vec3(.35,.184,.033)*watch.z*halo*light;
   diffuseColor.rgb=eye*(1.-.22*moon);
  }
 `)
}

export function finLight(s,tide,moon){
 enamel(s,tide,moon)
 // The flexible outer edge follows the root with a short delay. Twist the
 // trailing edge as well so that each downstroke gently cups the water.
 s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  float stroke=sin(tide.x*.563-uv.x*2.73);
  float bend=uv.x*uv.x*(.346*stroke+tide.y*.335);
  float fan=sin(tide.x*.563-uv.x*2.43+.68);
  transformed.y+=bend+(uv.y-.5)*uv.x*(1.-uv.x)*fan*.917;
  transformed.z-=.15*sign(position.z)*abs(bend);
  transformed.x-=uv.x*uv.x*.23*fan;
 `)
 s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
  #include <emissivemap_fragment>
  vec2 p=vMapUv;
  float sweep=.5+.5*sin(9.*p.x-3.*p.y-2.1*tide.x);
  float gold=smoothstep(.31,.77,diffuseColor.r)*(1.-smoothstep(.14,.44,diffuseColor.b));
  float edge=1.-smoothstep(.008,.098,abs(p.y-.162));
  vec3 reflection=reflect(-normalize(vViewPosition),normalize(vNormal));
  float glaze=pow(max(dot(reflection,vec3(-.28,.86,.425)),0.),9.);
  totalEmissiveRadiance+=vec3(.091,.144,.198)*glaze;
  totalEmissiveRadiance+=vec3(.049,.19,.232)*edge*(.21+.69*sweep+.59*moon);
  totalEmissiveRadiance+=vec3(.975,.627,.163)*gold*(.23+sweep*sweep*(.65+moon)+tide.y*.56);
 `)
}
