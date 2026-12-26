import * as T from 'three'
import {ocularRig} from './portrait-eyes.js'
import {plateScans} from './photo-forms.js'
import {measured,cells} from './portrait-fit.js'
import {portraitImage,portraitId} from './portrait-atlas.js'
import {sourceFor} from './portrait-atlas.js'
import {tintSet,scans} from './cast-map.js'
import {woman,broad} from './cast.js'
import {clamp,random,mix} from './atlas.js'
import {longitude,latitudes,decodeBrush,mold} from './clay-data.js'
const {abs,sin,cos,exp,min,max,PI,floor,sqrt}=Math
const fall=x=>exp(-x*x),soft=x=>{x=clamp(x);return x*x*(3-2*x)}
const fits=new Map()
function norm(id,pts=measured[id]||scans[id]){
 const l=pts[468],r=pts[473]
 const unit=Math.hypot(r[1]-l[1],r[0]-l[0])/102,roll=Math.atan2(r[1]-l[1],r[0]-l[0])
 const a=cos(roll),b=sin(roll),ox=(r[0]+l[0])*.5,oy=(r[1]+l[1])*.5
 const marks=pts.map(([x,y,z])=>[((x-ox)*a+(y-oy)*b)/unit,((y-oy)*a-(x-ox)*b)/unit,z/unit])
 const vertical=id>=16?clamp(184/marks[152][1],.90,1.09):1
 if(id>=16)for(const pt of marks)pt[1]*=vertical
 return {a,b,unit,ox,oy,marks,vertical}
}
// Dense depth field in eye-local coordinates. Bridge missing samples in the
// eyelid and mouth apertures, then fair the triangles before resampling.
function heightField(id,marks){
 const n=248,h=302,buf=new Float32Array(n*h).fill(NaN)
 for(let j=0;j<cells.length;j+=3){
  const [a,b,c]=[marks[cells[j]],marks[cells[j+1]],marks[cells[j+2]]]
  const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],area=dx*ey-dy*ex
  if(abs(area)<.001)continue
  for(let y=Math.ceil(min(a[1],b[1],c[1]));y<=max(a[1],b[1],c[1]);y++){
   for(let x=Math.ceil(min(a[0],b[0],c[0]));x<=max(a[0],b[0],c[0]);x++){
    const u=((x-a[0])*ey-(y-a[1])*ex)/area,v=((y-a[1])*dx-(x-a[0])*dy)/area
    if(u<0||v<0||u+v>1)continue
    if(x< -124||x>=124||y< -98||y>=h-98)continue
    const i=x+124+n*(y+98)
    const d=a[2]+(b[2]-a[2])*u+(c[2]-a[2])*v
    if(!Number.isFinite(buf[i])||d<buf[i])buf[i]=d
   }
  }
 }
 for(let x=0;x<n;x++){
  let last=-1
  for(let y=0;y<h;y++){
   const i=x+y*n
   if(!isFinite(buf[i]))continue
   if(last===-1)for(let k=0;k<y;k++)buf[x+k*n]=buf[i]
   else for(let k=last+1;k<y;k++)buf[x+k*n]=mix(buf[x+last*n],buf[i],(k-last)/(y-last))
   last=y
  }
  if(last>=0)for(let y=last+1;y<h;y++)buf[x+y*n]=buf[x+last*n]
 }
 for(let y=0;y<h;y++){
  for(let x=123;x>0;x--)if(!isFinite(buf[y*n+x-1]))buf[y*n+x-1]=buf[y*n+x]
  for(let x=124;x<n-1;x++)if(!isFinite(buf[y*n+x+1]))buf[y*n+x+1]=buf[y*n+x]
 }
 const copy=buf.slice()
 for(let step=0;step<12;step++){
  copy.set(buf)
  for(let i=n+1;i<buf.length-n-1;i++)buf[i]=(copy[i]*2+copy[i-1]+copy[i+1]+copy[i-n]+copy[i+n])/6
 }
 function sample(u,v){
  const x=clamp(u+124,1,n-2),y=clamp(v+98,1,h-2),i=floor(x)+n*floor(y)
  return mix(mix(buf[i],buf[i+1],x%1),mix(buf[i+n],buf[i+n+1],x%1),y%1)
 }
 return (u,v)=>{
  const depth=sample(u,v)*.62+sample(-u,v)*.38
  return -103+(depth-(broad(id)?.108:.232)*v)*(broad(id)?.79:.735)
 }
}
// The full cranium, underside of the jaw and temples extend behind the
// measured surface. Keep the original sculpt grid and brush index symmetry.
// The close portrait supplies color coordinates. Register the full pose to
// the same pupil axis, then drive the surface from its landmark depths and
// bilateral silhouette. Remove yaw from a 3/4 pose before blending.
function register(id,m){
 if(!plateScans[id])return null
 const p=norm(id,plateScans[id]).marks
 const yaw=a=>(a[454][2]-a[234][2])/(a[454][0]-a[234][0])
 const slope=yaw(p)-yaw(m)
 const center=(p[468][2]+p[473][2]-m[468][2]-m[473][2])*.5
 const surface=m.map(([x,y,z],i)=>[x,y,z+.62*clamp(p[i][2]-center-slope*p[i][0]-z,-18,18)])
 const delta=(a,b,k)=>clamp((p[b][k]-p[a][k]-(m[b][k]-m[a][k]))*.5,-10,10)
 const lift=i=>clamp(p[i][1]-m[i][1],-9,9)
 const jaw=[[127,356],[234,454],[93,323],[132,361],[58,288],[172,397],[136,365],[150,379],[149,378],[176,400],[148,377]].map(([a,b])=>[(p[a][1]+p[b][1])*.5,(p[b][0]-p[a][0])*.5])
 const radius=(v,r)=>{
  if(v< -55||v>=178)return r
  let weight=0,width=0
  for(const [y,w] of jaw){
   const t=fall((v-y)/(v>120?13:26))
   weight+=t;width+=t*w
  }
  return r+soft(weight)*clamp(width/max(weight,.001)-r,-9,9)*.61
 }
 return {surface,radius,lip:delta(61,291,0),ala:delta(98,327,0),eye:(delta(33,133,0)+delta(362,263,0))*.5,mouth:lift(13),tip:lift(4),brow:(lift(105)+lift(334))*.5,cheek:delta(234,454,0)}
}
function build(id){
 const fit=norm(id),m=fit.marks,full=register(id,m),field=heightField(id,full?.surface||m)
 const chin=m[152][1],large=broad(id),female=woman(id)
 const spread=id<16?1:clamp((m[454][0]-m[234][0])/225,.957,1.04)
 const faceWidth=(female?.938:.99)*(large?1.035:1)*spread
 const faceH=female?.889:.884
 const levels=[
  [-222,.4,2,17],[-207,52,61,18],[-180,82,98,17],[-147,102,115,12],[-105,111,121,8],
  [-75,113,124,4],[-38,113,124,2],[0,113,122,0],[32,113,117,-3],[58,110,110,-6],
  [88,large?109:105,105,-9],[110,large?105:99,97,-13],[132,large?95:88,86,-21],
  [151,large?78:68,63,-39],[167,large?56:47,40,-60],[180,large?34:28,22,-72],[186,16,13,-82],[188,.45,1,-90]]
 if(full)for(const level of levels){
  level[1]=full.radius(level[0],level[1])
  level[2]+=full.cheek*.21*fall((level[0]-26)/94)
 }
 const curve=new T.CatmullRomCurve3(levels.map(p=>new T.Vector3(...p)),false,'catmullrom',.48)
 const curve2=new T.CatmullRomCurve3(levels.map(p=>new T.Vector3(p[0],p[3],0)),false,'catmullrom',.48)
 const size=(latitudes+1)*longitude,uv=new Float32Array(size*2),base=new Float32Array(size*3)
 const coords=[]
 for(let j=0;j<=latitudes;j++){
  const frac=1-j/latitudes
  const {x:v,y:w,z:depth}=curve.getPoint(frac)
  const centre=curve2.getPoint(frac).y
  const Y=v<0?v:v*chin/188
  for(let col=0;col<longitude;col++){
   const i=j*longitude+col
   const phi=col<=96?PI*(col/96-.5):PI*(.5+(col-96)/(longitude-96))
   const f=cos(phi),U=-w*sin(phi),X=abs(U)
   const g=(x,y,r,s)=>fall((X-x)/r)*fall((Y-y)/s)
   let z=centre-depth*Math.sign(f)*abs(f)**.83
   if(f>0){
    const t=soft((f-.13)/.59)*soft((v+117)/58)*soft((188-v)/9)
    const eyes=g(51,1,19,12)
    const lips=Y-m[13][1]
    const seal=fall((lips-1)/2.8)*fall(X/38)
    const nose=3.7*g(1,m[4][1],14,11)+2.5*g(0,m[6][1]+18,9,39)
    const s=field(U,Y)-nose-2.9*eyes-3.25*g(0,m[17][1]-4,29,7)-1.8*g(0,m[0][1]-2,27,6)+1.7*seal
     -1.5*g(21,m[2][1]-6,6,5)+2.8*g(13,m[2][1]-2,5,3)-2.8*g(0,chin-13,25,13)
    z=mix(z,s,t)
   }
   const tx=U*(1+.041*soft((X-76)/36)),ty=Y
   // Shape the mandibular angle at the ear and blend the nape into the neck.
   const back=soft((.27-f)/1.17)
   const throat=soft((v-42)/101)
   const rise=(22*back+5*soft((.53-f)/.52))*throat*soft((188-v)/35)
   z-=back*throat*16*soft((187-v)/42)
   let xx=U,yy=Y
   if(full&&f>0){
    const q=soft((f-.2)/.62)*.61
    const mouth=g(0,m[13][1],48,21),nose=g(0,m[4][1],31,36)
    xx+=q*(full.lip*U/32*mouth+full.ala*U/22*nose+full.eye*Math.sign(U)*(X-51)/23*g(51,0,34,16))
    yy+=q*(full.mouth*mouth+full.tip*nose+full.brow*g(54,m[105][1],38,17))
   }
   base.set([-xx*faceWidth*.001,.015-yy*faceH*.001+rise*.001,z*.001],3*i)
   uv.set([.5+tx/320,1-(ty+126)/320],i*2)
   if(f<0)uv[i*2]=U<0?.005:.995
   coords.push({U,X,Y,f})
  }
 }
 return {...fit,coords,base,uv,id,chin,registered:!!full}
}
export function fitFor(id){
 if(!fits.has(id)){
  if(fits.size>=9)fits.delete(fits.keys().next().value)
  fits.set(id,build(id))
 }
 return fits.get(id)
}
function sculptShape(fit,s,points,expr,shut){
 const ref=sourceFor(fit.id).face,m=fit.marks,base=fit.base
 const change=k=>(s[k]-ref[k])*.02
 const d=Object.fromEntries(Object.keys(ref).filter(k=>Number.isFinite(ref[k])).map(k=>[k,change(k)]))
 const joy=expr==='joy'?1:0,wow=expr==='wonder'?1:0
 const my=m[13][1],ny=m[4][1],by=m[105][1]
 for(let i=0;i<fit.coords.length;i++){
  const {U,X,Y,f}=fit.coords[i],sign=Math.sign(U),v=i*3
  const face=soft((f+.07)/.7),g=(cx,cy,rx,ry)=>face*fall((X-cx)/rx)*fall((Y-cy)/ry)
  const q=g(51,0,30,16),lip=g(0,my,47,18),nose=g(0,ny,27,34),brow=g(54,by,46,12)
  const side=(.119*d.width*fall((Y-50)/108)+.193*d.jaw*fall((Y-137)/47)+.085*d.full*fall((Y-73)/40)+.045*d.bone*fall((Y-133)/32))
  const dx=sign*((d.spacing*11+(X-51)*.37*d.eyeWidth)*q+X*.31*d.mouthWidth*lip+X*.42*d.ala*nose+X*d.root*.16*g(0,25,18,40)+joy*4*g(35,my,19,16))
  const dy=(d.length*17*soft((Y+48)/230)+d.chin*15*soft((Y-115)/74))
   +q*(-d.eyeY*13+(Y-1)*.55*d.eyeHeight-(X-51)*d.tilt*.32+wow*(Y-1)*.41+shut*1.5)
   +brow*(-13*d.browY-7*d.eyeY+(Y-by)*.65*d.browSize-(X-55)*d.browTilt*.38-8*d.arch*fall((X-62)/18)-wow*7-joy*2)
   +nose*(14*d.noseLen-7*d.noseUp)
   +lip*(-12*d.mouthY+(Y-my)*(Y<my?d.upper:d.lower)*.5-3*d.bow*fall((X-10)/10)+wow*(Y-my)*.56)
   -(d.smile*11+joy*8)*g(40,my-3,17,17)-d.cheeks*9*g(85,43,39,33)-joy*3*g(70,40,34,27)
  const dz=-d.bridge*10*g(0,45,14,41)-d.noseTip*10*nose-d.tip*9*g(0,fit.chin-14,35,21)
   -d.full*8*g(69,62,29,36)+d.socket*7*g(51,0,32,20)-d.bone*4*g(57,by,42,20)-joy*3*g(64,45,34,24)
  points[v]=base[v]*(1+side)-.001*dx
  points[v+1]=base[v+1]-.0009*dy
  points[v+2]=base[v+2]+.001*dz
 }
 if(s.clay)mold(points,points,s.clay.base,decodeBrush(s.clay.d))
}

const skinTints={0:'#bd8060',7:'#9b583e',8:'#c68b77',9:'#cc907c'}
function local(c){
 const k=c.canvas.width/320
 c.setTransform(k,0,0,k,160*k,126*k)
}
function veil(c,x,y,w,h,tint,alpha){
 c.save()
 c.translate(x,y);c.scale(w,h)
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,tint);g.addColorStop(1,tint+'00')
 c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
// Stay just inside the hair line and cheeks, tracing both sides of the measured chin.
function jawline(m,chin){
 const pairs=[[127,356],[234,454],[93,323],[132,361],[58,288],[172,397],[136,365],[150,379],[149,378],[176,400],[148,377]]
 const list=[[96,-126],[98,-54]]
 for(const [l,r] of pairs){
  const [a,y]=m[l],[b,z]=m[r],w=clamp((b-a)/2-5,11,105),v=(y+z)*.5
  if(v>list[list.length-1][1])list.push([w,v])
 }
 list.push([9,chin+2])
 return list
}
function paint(c,fit,pic,s){
 const {ox,oy,a,b,unit,id,marks:m,chin}=fit,ref=sourceFor(id).face
 local(c)
 c.clearRect(-160,-126,320,320)
 c.save()
 if(s.personal)c.drawImage(pic,-160,-126,320,320)
 else{
 c.transform(a/unit,-b/unit*fit.vertical,b/unit,a/unit*fit.vertical,0,0)
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 c.drawImage(pic,-ox,-oy)
 }
 c.restore()
 c.save()
 c.globalCompositeOperation='destination-out'
 // Feather inside the measured silhouette so strands, shoulder plates
 // and objects outside the jaw cannot stretch across the side of the face.
 const contour=id>=16?jawline(m,chin):id===7?[[101,-125],[108,0],[106,64],[100,100],[95,120],[80,149],[45,175],[20,188]]:
 id===8?[[94,-125],[101,0],[101,61],[91,91],[76,118],[58,140],[36,160],[14,174]]:
 id===9?[[93,-125],[100,0],[99,60],[88,91],[75,115],[57,139],[34,160],[18,174]]:
 [[95,-125],[105,0],[98,66],[92,98],[83,118],[63,143],[37,172],[17,185]]
 c.fillStyle='#000'
 for(let j=0;j<=26;j++){
  c.beginPath()
  c.rect(-160,-126,320,320)
  c.moveTo(-contour[0][0]+j,-125)
  for(let side of [-1,1])for(const [x,y] of side===1?contour.slice().reverse():contour){
   c.lineTo(side*(x-j*soft(x/75)*.96),y)
  }
  c.closePath();c.globalAlpha=j===0?1:1/(j+1);c.fill('evenodd')
 }
 c.globalAlpha=1
 for(const [start,stop] of [id===58?[-43,-62]:[-68,-114],[chin-7,chin+4]]){
  const g=c.createLinearGradient(0,start,0,stop)
  g.addColorStop(0,'#0000');g.addColorStop(1,'#000')
  c.fillStyle=g;c.fillRect(-160,-126,320,320)
 }
 c.globalCompositeOperation='destination-over'
 const edge=c.createLinearGradient(0,-65,0,chin)
 const tint=skinTints[id]||tintSet[id][0],beard=[7,25,36,38,42,50,55].includes(id)
 edge.addColorStop(0,tint);edge.addColorStop(.62,tint);edge.addColorStop(.8,beard?(id===42||id===55?'#aa9283':'#653f35'):tint);edge.addColorStop(1,beard?(id===42||id===55?'#786960':'#302522'):'#895440')
 c.fillStyle=edge;c.fillRect(-160,-126,320,320)
 c.restore()
 for(const side of [-1,1]){
  veil(c,side*118,16,35,68,'#4c241e',.55)
  veil(c,side*113,96,31,72,'#63352b',.28)
  veil(c,side*104,55,14,32,'#885133',.2)
 }
 if(s.rouge!==ref.rouge){
  c.save();c.globalCompositeOperation='color'
  veil(c,1,m[13][1]-1,43,17,s.rouge,1);veil(c,0,m[13][1]+6,35,12,s.rouge,.8)
  c.restore()
 }
 for(const k of [-1,1]){
  const blush=(s.blush-ref.blush)/100,shadow=(s.shadow-ref.shadow)/100
  veil(c,69*k,43,36,26,blush>0?'#bb263a':s.tone,abs(blush)*.53)
  veil(c,53*k,-10,35,11,shadow>0?'#623338':s.tone,abs(shadow)*.6)
  if(s.lash>ref.lash){
   c.save();c.scale(k,1);c.beginPath()
   c.moveTo(30,6);c.bezierCurveTo(42,-11,57,-10,78,-4)
   c.strokeStyle='#1a0e11';c.globalAlpha=.73;c.lineWidth=.068*(s.lash-ref.lash);c.stroke();c.restore()
  }
 }
 if(s.freckles){
  const r=random(472)
  for(let i=0;i<s.freckles*2;i++){
   const x=(r()*54+24)*(i%2?1:-1),y=r()*24+23
   veil(c,x,y,.55+r()*1.35,.95+r(), '#662f21',.18+r()*.43)
  }
 }
 if(s.mole!==ref.mole&&s.mole){
  const [x,y]=[[0,0],[69,21],[51,122],[0,-37]][s.mole]
  veil(c,x,y,2.3,2.1,'#291419',1)
 }
}
function lids(c,fit,amount,joy){
 const v=amount
 if(!v)return
 local(c)
 const t=fit.id,female=woman(t)
 for(const sign of [-1,1]){
  c.save()
  c.scale(sign,1)
  c.translate(0,sign===1?-1:0)
  const bottom=9-(t===7?2:0),mid=bottom-20*(1-v),line=mid-joy*2
  const col=broad(t)?['#512a1d','#995736','#693520']:t===0?['#72412c','#b77e5d','#864d39']:['#8d5141','#ce957e','#97594b']
  const g=c.createLinearGradient(0,-12,0,bottom)
  col.forEach((k,i)=>g.addColorStop(i*.5,k))
  c.beginPath();c.moveTo(25,11);c.bezierCurveTo(33,-21,65,-21,79,-4)
  c.bezierCurveTo(73,2,65,line+5,49,line+2);c.quadraticCurveTo(35,line+1,25,11)
  c.fillStyle=g;c.fill()
  if(v>.83)veil(c,51,5,29,10,col[1],.9)
  c.beginPath();c.moveTo(26,9);c.bezierCurveTo(40,line+6,61,line+3,78,-3)
  c.lineWidth=female?2.3:1.6;c.lineCap='round';c.strokeStyle='#251514';c.stroke()
  c.beginPath();c.moveTo(37,2);c.quadraticCurveTo(52,line-7,70,-4)
  c.strokeStyle='#57281e99';c.lineWidth=.76;c.stroke()
  c.restore()
 }
}
function signature(mat){
 const state={lidShadow:{value:0},gaze:{value:0},tone:{value:new T.Color()},iris:{value:new T.Color()},radius:{value:1},wet:{value:1},enabled:{value:0}}
 const base=mat.onBeforeCompile
 mat.onBeforeCompile=shader=>{
  base(shader)
  Object.assign(shader.uniforms,state)
  shader.fragmentShader=`uniform float gaze,radius,wet,enabled,lidShadow;
   uniform vec3 tone,iris;
   `+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 facial=vec2(vMapUv.x*320.-160.,194.-320.*vMapUv.y);
   vec2 eyePos=vec2(abs(facial.x)-51.,facial.y);
   float gate=wet*(1.-smoothstep(9.,16.,length(eyePos*vec2(.67,1.3))));
   vec2 tracked=vec2(abs(facial.x-gaze*gate)-51.,facial.y);
   vec2 offset=(tracked*(1./radius-1.)*vec2(sign(facial.x),-1.)-vec2(gaze,0.))*gate;
   vec4 ink=texture2D(map,vMapUv+offset/320.);
   if(lidShadow>.001){
    // Cover the painted wing beyond the outer corner with skin from both sides of the socket.
    float eyeMask=smoothstep(-34.,-22.,eyePos.x)*(1.-smoothstep(30.,40.,eyePos.x))*(1.-smoothstep(6.7,16.,abs(eyePos.y)));
    vec2 eyeUv=vec2(vMapUv.x,(194.+14.-.23*eyePos.y)/320.);
    vec3 lidSkin=mix(texture2D(map,eyeUv).rgb,texture2D(map,eyeUv-vec2(0.,30./320.)).rgb,smoothstep(-14.,14.,eyePos.y));
    ink.rgb=mix(ink.rgb,lidSkin,eyeMask*lidShadow);
   }
   float disc=gate*(1.-smoothstep(7.,10.,length(tracked)/radius));
   ink.rgb*=mix(vec3(1.),tone,enabled)*mix(vec3(1.),iris,disc);
   diffuseColor*=ink;
   `).replace('#include <opaque_fragment>',`
    if(enabled>.5){
     vec3 E=normalize(vViewPosition);
     float rim=pow(1.-clamp(dot(normal,E),0.,1.),3.);
     vec3 key=reflect(-E,normal);
     float sparkle=pow(max(0.,dot(normalize(vec3(-.31,.46,.81)),key)),28.);
     float sheen=pow(max(0.,1.-abs(facial.y-115.)*.053),3.)*exp(-abs(facial.x)*.036);
     vec3 skin=diffuseColor.rgb;
     vec3 bounced=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
     outgoingLight=skin*.44+bounced*.56+reflectedLight.directSpecular*.23;
     outgoingLight+=skin*vec3(.28,.17,.12)*rim+vec3(1.,.78,.61)*sparkle*(.017+.05*sheen);
     float glint=length(tracked-vec2((-2.3+E.x*3.)*sign(facial.x),-2.9+E.y*2.));
     float limbus=length(tracked)/radius;
     float arc=exp(-pow(abs(limbus-7.4)*.98,2.))*smoothstep(1.8,7.,tracked.y);
     float catchlight=exp(-dot(tracked-vec2(1.7*sign(facial.x),3.1),tracked-vec2(1.7*sign(facial.x),3.1))*1.7);
     outgoingLight+=disc*(.43*exp(-glint*glint*.91)+.004+vec3(.056,.038,.02)*arc+.078*catchlight);
     outgoingLight+=gate*.082*vec3(.95,.89,.72)*exp(-pow(abs(tracked.y-7.)*.96,2.));
     outgoingLight+=skin*(fract(sin(dot(floor(facial*2.9),vec2(82.127,19.51)))*412.68)-.5)*.036;
    }
    #include <opaque_fragment>`)
 }
 mat.customProgramCacheKey=()=> 'portrait-skin-55'
 return state
}
export function portraitHead(mesh,map,canvas,baseCanvas){
 const eyes=ocularRig(mesh,map)
 const geo=mesh.geometry,points=geo.attributes.position,uv=geo.attributes.uv,classicUV=uv.array.slice()
 const c=canvas.getContext('2d'),base=baseCanvas.getContext('2d'),fx=signature(mesh.material)
 let fit,s,stamp='',expression='',follow=null,alive=true,localFace=null
 mesh.material.addEventListener('dispose',()=>{alive=false})
 function setFace(f,onReady){
  follow=null
  eyes.hide()
  const id=portraitId(f)
  let pic=portraitImage(id)
  if(pic&&f.personal){
   if(!localFace||localFace.src!==f.personal){
    localFace=new Image();localFace.src=f.personal
   }
   if(localFace.complete&&!localFace.naturalWidth)f={...f,personal:undefined}
   else pic=localFace
  }else localFace=null
  if(!pic||!pic.naturalWidth){
   if(pic&&!pic.complete){
    const loaded=()=>{if(alive&&loaded===follow)onReady()}
    follow=loaded;pic.addEventListener('load',loaded,{once:true})
   }
   if(fit) {uv.array.set(classicUV);uv.needsUpdate=true}
   fit=null;fx.enabled.value=fx.wet.value=fx.lidShadow.value=0
   return false
  }
  fit=fitFor(id);s=f;stamp=expression=''
  fx.enabled.value=1
  const ref=sourceFor(id).face
  for(const [uniform,key] of [['tone','tone'],['iris','iris']]){
   const a=new T.Color(f[key]),b=new T.Color(ref[key])
   fx[uniform].value.setRGB(...a.toArray().map((x,i)=>clamp((.01+x)/(.01+b.toArray()[i]),.11,uniform==='iris'?5.5:1.85)))
  }
  fx.radius.value=1+.006*(s.pupil-ref.pupil)
  uv.array.set(fit.uv);uv.needsUpdate=true
  paint(base,fit,pic,s)
  return true
 }
 function animate(expr,blink,look,plum,ornaments,vertical=0){
  if(!fit)return false
  // A personal patch has five registered landmarks, not individual eyelid
  // contours. Keep its own eyes intact instead of imposing another shape.
  const independent=!s.personal
  const shut=independent?0:Math.round(blink*6)/6
  fx.lidShadow.value=independent?blink:0
  fx.gaze.value=independent?0:look*.31
  fx.wet.value=independent?0:1-shut
  if(expression!==expr){
   expression=expr
   sculptShape(fit,s,points.array,expr,0)
   points.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere()
   if(independent)eyes.place(fit,s,points.array,fx.tone.value,fx.radius.value,fx.iris.value)
  }
  if(independent)eyes.draw(blink,look,vertical)
  const key=expr+'/'+shut+'/'+plum
  if(key!==stamp){
   stamp=key
   c.setTransform(1,0,0,1,0,0);c.drawImage(baseCanvas,0,0)
   lids(c,fit,shut,expr==='joy')
   local(c);c.save();c.scale(-.7,.7);c.translate(0,-20)
   ornaments(sourceFor(fit.id).face)
   c.restore()
   map.needsUpdate=true
  }
  return true
 }
 return {setFace,animate}
}
