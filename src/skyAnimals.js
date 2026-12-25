import * as T from 'three'
import {Batch,gold} from './craft.js'
import {TAU,mix,clamp,smooth} from './atlas.js'
import {mounts} from './mounts.js'
const {sin,cos,hypot,PI,atan2,max,min}=Math
const chalk=0xfff8e9,snow=0xe8effd,ink=0x16273b,ruby=0xbf221d,jade=0x179692,mint=0x8cf0ce,honey=0xffcc69,pale=0xffefb5
function part(parent,b,x=0,y=0,z=0){
 const o=b?b.mesh(null,true,false):new T.Group()
 o.position.set(x,y,z)
 parent.add(o)
 return o
}
// Rounded, tapered paths form curling antlers, manes and crane necks.
export function cord(b,pts,radii,k,n=7,flat=1){
 // Subdivide longer locks with a Hermite spline. Interpolate radii
 // monotonically so the smallest whiskers taper without folding.
 if(pts.length>=4){
  const P=[],R=[]
  for(let j=0;j<pts.length-1;j++){
   const a=pts[max(0,j-1)],c=pts[j],d=pts[j+1],e=pts[min(j+2,pts.length-1)]
   P.push(c,c.map((x,i)=>(9*(x+d[i])-a[i]-e[i])/16))
   R.push(radii[j],(radii[j]+radii[j+1])*.5)
  }
  P.push(pts.at(-1));R.push(radii.at(-1));pts=P;radii=R
 }
 const a=new T.Vector3(),u=new T.Vector3(1,0,0),v=new T.Vector3()
 for(let j=0;j<pts.length;j++){
  const p=pts[j],prev=pts[max(0,j-1)],next=pts[min(j+1,pts.length-1)]
  a.set(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]).normalize()
  if(Math.abs(a.dot(u))>.996)u.set(0,1,0)
  v.crossVectors(a,u).normalize();u.crossVectors(v,a).normalize()
  const base=b.pos.length/3,r=radii[j]
  for(let i=0;i<n;i++){
   const t=i*TAU/n,s=r*sin(t),c=r*cos(t)*flat
   const q=b.dot(p[0]+u.x*s+v.x*c,p[1]+u.y*s+v.y*c,p[2]+u.z*s+v.z*c,k,0,0,.96-.17*sin(t*.5))
   const d=base+(i+1)%n
   if(j)b.ix.push(q-n,q,d,q-n,d,d-n)
  }
 }
}

// Overlapping curved flight feathers. A split vane and a pale central rachis
// catch the light as each of the two wings pitches through its downstroke.
export function wing(parent,d,horse,ridden=false){
 const b=new Batch()
 for(let layer=0;layer<3;layer++){
  const count=ridden?(layer?24:31):layer?15:21
  for(let i=0;i<count;i++){
   const k=i/(count-1),primary=k>.53,along=k*(.85-.085*layer)
   const x0=.006+along*.79,z0=.038-.104*sin(k*2.9)
   const span=(.27+.22*k)*(1-layer*.233)*(ridden?1.16:1)
   const x1=x0+span*(k*1.14-.065),z1=z0+(.45-.17*k+.19*sin(k*3.1))*(1-layer*.335)
   const angle=atan2(z1-z0,x1-x0)
   const edge=horse?(layer===0?i%3?snow:chalk:layer===1?0xb5dfe8:chalk):(!layer&&primary?ink:layer===1?0xe4e3d7:chalk)
   function at(t,f){
    const width=(.041+.013*sin(k*3))*sin(t*2.94+.092)**.64*(1-.95*t**7)*(ridden?.804:1)
    const x=mix(x0,x1,t)-f*width*sin(angle)+.014*sin(PI*t)
    const z=mix(z0,z1,t)+f*width*cos(angle)
    const y=.15*sin(min(1,x*.85)*PI)-.084*x*x+.024*layer-.048*t+.015*sin(PI*t)-.009*Math.abs(f)
    return [d*x,y,z]
   }
   const rows=ridden?10:5
   for(let j=0;j<rows;j++)for(const side of [-1,1]){
    const u=j/rows,v=u+1/rows
    b.tile(at(u,0),at(u,side),at(v,side),at(v,0),edge,undefined,(side===1?.88:1)*(.92+.14*v+.044*cos(i*7)))
    if(ridden){
     const raised=(t,f,up=.0018)=>{const p=at(t,f);p[1]+=up;return p}
     const shaft=horse?0xffe4aa:primary&&!layer?0x909ba4:0xc6c7bf
     b.tile(raised(u,0),raised(v,0),raised(v,side*.045),raised(u,side*.05),shaft)
     if(j>1&&j<rows-1){
      b.tile(raised(u,.09*side),raised(u+.057,.83*side),raised(u+.064,.83*side),raised(u+.008,.09*side),shaft,undefined,.92)
     }
    }
   }
   if(!layer&&horse){
    b.tile(at(.66,-.92),at(.71,-.89),at(.71,.88),at(.66,.91),gold)
    b.rod(at(.1,0),at(.92,0),.005,.001,pale,4,false)
   }
  }
 }
 for(let j=0;j<2;j++)cord(b,[[0,.006,.033+j*.071],[.19*d,.091,-.013+j*.061],[.46*d,.11,-.061+j*.058],[.67*d,.103,.03+j*.062],[.82*d,.08,.074]],
 [.064,.081,.054,.036,.014],horse&&!j?honey:chalk)
 let obj
 if(ridden){
  // Each outer wing folds about a carpal joint. Blended weights across the
  // coverts let the long primaries lag the shoulder without tearing.
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.69,metalness:.058})
  const geometry=b.mesh(material).geometry,attribute=geometry.attributes.position
  const indices=[],weights=[]
  for(let j=0;j<attribute.count;j++){
   const q=smooth((Math.abs(attribute.getX(j))-.319)/.472)
   indices.push(0,1,0,0);weights.push(1-q,q,0,0)
  }
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  obj=new T.SkinnedMesh(geometry,material)
  const base=new T.Bone(),wrist=new T.Bone()
  wrist.position.set(.522*d,.106,.032)
  obj.add(base);base.add(wrist)
  obj.bind(new T.Skeleton([base,wrist]))
  obj.castShadow=true;obj.frustumCulled=false
  obj.userData.wrist=wrist
  parent.add(obj)
 }else obj=part(parent,b)
 obj.position.set(d*(horse?.206:.063),horse?1.36:.06,horse?-.368:-.13)
 if(horse)obj.scale.setScalar(ridden?2.014:1.81)
 return obj
}

export function crane(parent,grounded=false,ridden=false){
 const o=part(parent),b=new Batch(),neck=new Batch()
 o.name='丹顶鹤'
 b.ball(0,.005,0,.134,.147,.359,chalk,ridden?28:16,ridden?16:9)
 b.ball(0,.018,-.17,.109,.132,.184,snow)
 for(const d of [-1,1]){
  cord(b,[[.055*d,.033,.15],[.071*d,.021,.31],[.083*d,-.046,.434],[.06*d,-.137,.473]],[.082,.061,.034,.001],ink)
  if(ridden)for(let j=0;j<9;j++){
   const f=j/8,x=d*(.014+.088*f)
   cord(b,[[x,.061,.169],[x*1.08,.083,.298],[x*1.17,.02,.433],[x*1.23,-.076*f,.566-.112*f]],[.019,.022,.016,.001],j%2?0xe1e5e4:chalk,7,.52)
  }
  if(grounded){
   cord(b,[[.076*d,.032,-.181],[.124*d,.074,.037],[.113*d,.077,.204],[.067*d,.016,.411]],[.05,.111,.093,.022],chalk,10)
   for(let j=0;j<9;j++){
    const z=j*.034-.1
    cord(b,[[.141*d,.111,z],[.18*d,.066,z+.084],[.125*d,.003,z+.184]],[.022,.039,.001],j%2?0xd9dfdf:chalk)
   }
   const x=.049*d,z=.13*d,ankle=[x,-.374,z+.041]
   b.rod([x,0,.01],ankle,.022,.012,ink)
   b.ball(...ankle,.021,.027,.022,ink,5,4)
   b.rod(ankle,[x,-.751,z],.012,.01,ink)
   for(const k of [-1,0,1])b.rod([x,-.75,z],[x+k*.066,-.762,z-.093],.012,.003,ink,4)
  }else{
   cord(b,[[.055*d,-.088,.12],[.056*d,-.071,.52],[.057*d,-.092,.86],[.089*d,-.129,.93]],[.02,.011,.011,.001],ink,5)
  }
 }
 part(o,b)
 const h=grounded?.635:ridden?.089:.06,z=grounded?-.328:ridden?-.825:-.88
 const spine=grounded?[[0,0,0],[0,.116,-.075],[0,.237,-.158],[0,.369,-.109],[0,.528,-.163],[0,h,z+.031]]:[[0,0,0],[0,.025,-.124],[0,.056,-.336],[0,.051,-.554],[0,.036,-.74],[0,h,z+.01]]
 if(!grounded){
  // Smooth oval sections join the breast, arched nape and crown. The black
  // bib and ivory stripe meet on the same surface, avoiding a sharp seam.
  const N=ridden?28:15,M=ridden?34:12,base=neck.pos.length/3
  for(let j=0;j<=M;j++)for(let i=0;i<N;i++){
   const u=j/M,t=i*TAU/N,r=.039+.062*(1-u)**2+.003*cos(6*t)
   const bend=.059*sin(2.23*PI*u+.014)*(1-u*.34)
   const x=r*.87*sin(t),y=h*u+bend+r*cos(t),w=z*u
   const lum=.83+.189*cos(t)+.054*sin(17*u+sin(5*t))
   const index=neck.dot(x,y,w,cos(t)>.55-.37*u?chalk:ink,0,0,lum)
   const next=base+j*N+(i+1)%N
   if(j)neck.ix.push(index-N,index,next,next,next-N,index-N)
  }
  for(const d of [-1,1])for(let j=0;j<9;j++){
   const u=j/9
   cord(neck,[[.063*d,.014,-.091-u*.034],[.077*d,.026-u*.062,-.108],[.089*d,-.005-u*.046,-.017],[.076*d,-.023-u*.051,.124]],
   [.011,.014,.009,.0001],j<5?chalk:0xcad3d7,6,.51)
  }
 }else{
  cord(neck,spine,[.092,.079,.066,.053,.044,.037],ink)
  cord(neck,spine.map(([x,y,z])=>[x,y+.018,z+.012]),[.072,.064,.056,.043,.034,.029],chalk)
 }
 neck.ball(0,h,z,.066,.067,.104,ink,20,13)
 neck.ball(0,h+.048,z-.016,.057,.028,.073,ruby,20,11)
 neck.rod([0,h-.006,z-.076],[0,h-.032,z-.369],.024,.001,0xd6ae73,12)
 for(const d of [-1,1]){
  neck.ball(.054*d,h+.011,z-.031,.013,.016,.016,honey,14,8)
  cord(neck,[[.038*d,h-.005,z-.071],[.062*d,h-.01,z-.024],[.063*d,h-.007,z+.025],[.05*d,h+.016,z+.082],[.037*d,h+.032,z+.147]],
    [.001,.005,.012,.017,.001],chalk,9)
  neck.ball(.063*d,h+.011,z-.032,.008,.011,.009,ink)
  neck.ball(.069*d,h+.016,z-.037,.003,.004,.003,chalk,7,4)
  cord(neck,[[.032*d,h+.035,z-.067],[.059*d,h+.042,z-.034],[.067*d,h+.033,z+.006],[.05*d,h+.034,z+.074]],[.002,.008,.009,.002],chalk)
  if(ridden){
   for(let j=0;j<11;j++){
    const k=j/10,x=.032+.08*k,l=.085+.069*cos(k*3)
    cord(b,[[x*d,.053,.179],[x*d,.064,.335],[x*.82*d,-.004,.366+l],[x*.65*d,-.089,.41+l]],[.027,.022,.016,.001],j%3?chalk:0xc2d8dc,7,.52)
   }
   for(let j=-1;j<=1;j++){
    b.rod([.058*d,-.092,.844],[(.084+.014*j)*d,-.119+j*.014,.984],.008,.001,ink,5)
   }
   neck.rod([.012*d,h+.005,z-.094],[.002*d,h-.026,z-.344],.007,.001,0xb37939)
   neck.rod([.008*d,h-.018,z-.093],[.001*d,h-.032,z-.354],.007,.001,ink)
   cord(neck,[[.056*d,h-.017,z+.108],[.048*d,h+.008,z+.112],[.031*d,h+.041,z+.123],[0,h+.053,z+.127]],[.008,.012,.012,.006],gold)
  }
 }
 const head=part(o,neck,0,.031,-.211)
 const wings=grounded?[]:[wing(o,-1,false,ridden),wing(o,1,false,ridden)]
 return {o,wings,head,step(t,q){
  head.rotation.x=grounded?.05*sin(t*1.97)-q*.83:(ridden?.124:0)+.028*sin(t*3)
  head.rotation.y=(ridden?.066:.22)*sin(t*1.14)
  for(let i=0;i<wings.length;i++){
   wings[i].rotation.z=(i?1:-1)*(.124+.71*sin(t*4.12)*(.67+.32*sin(t*.85)))
   wings[i].rotation.x=.17*cos(t*4.12)
  }
 }}
}

// A turquoise qilin. Scalloped scales follow the barrel, the head pivots
// separately from the chest, and the tail plume sways from its root.
export function guardian(parent,ridden=false){
 const o=part(parent),body=new Batch(),head=new Batch(),tail=new Batch()
 o.name='青麟'
 const legs=[]
 const blue=0x176d79,deep=0x123e57,bronze=0xa96429
 body.ball(0,1.031,0,.34,.359,.818,jade,20,13)
 body.ball(0,1.012,.493,.304,.301,.357,blue,14,9)
 body.ball(0,.945,-.047,.292,.293,.67,0xebe4bb,16,10)
 cord(body,[[0,.976,-.384],[0,1.24,-.458],[0,1.41,-.57],[0,1.58,-.73],[0,1.71,-.81]],[.317,.287,.236,.19,.176],jade,16)
 for(const d of [-1,1]){
  for(const front of [true,false]){
   const x=.216*d,z=front?-.482:.49,sign=front?-1:1
   const leg=new Batch(),shin=new Batch(),toe=new Batch()
   leg.pivot(-x,-1.068,-z)
   const a=[x,1.068,z],knee=[x,.531,z]
   leg.ball(...a,.149,.224,.209,blue,13,9)
   cord(leg,[a,[x,.913,z-.052*sign],[x,.781,z-.04*sign],[x,.62,z-.004],knee],[.131,.153,.127,.092,.084],jade,13)
   leg.ball(...knee,.099,.111,.099,blue,11,6)
   leg.pole(x,.54,z,.031,.099,gold,.099,12)
   shin.pivot(-x,-.531,-z)
   cord(shin,[knee,[x,.432,z],[x,.301,z+.026*sign],[x,.215,z+.013*sign],[x,.143,z]],[.078,.069,.042,.048,.062],jade,12)
   for(let j=0;j<3;j++){
    const y=.339+j*.062
    cord(shin,[[x,y,z],[x+.062*d,y+.052,z+.133],[x+.042*d,y+.171,z+.221],[x+.042*d,y+.184,z+.285]],
     [.051,.047,.025,.001],j===1?honey:mint,7,.52)
   }
   toe.pivot(-x,-.143,-z)
   for(const dx of [-1,1]){
    toe.rod([x+.037*dx,.003,z-.046],[x+.024*dx,.118,z-.007],.057,.051,deep,10)
    toe.rod([x+.037*dx,.003,z-.046],[x+.036*dx,.032,z-.039],.057,.054,bronze,10)
   }
   toe.pole(x,.108,z,.068,.079,honey,.061,13)
   toe.pole(x,.137,z,.013,.075,0x9c542b,.074,13)
   const thigh=part(o,leg,...a),calf=part(o,shin),hoof=part(o,toe)
   legs.push({thigh,calf,hoof,x,z,front,d})
  }
  // Golden rims mark each overlapping scale.
  for(let i=0;i<9;i++)for(let j=0;j<5;j++){
   const z=(i-4)*.134+(j%2)*.055,t=(j-1.85)*.35+.31
   const r=Math.sqrt(1-(z/.853)**2),x=(.022+.342*r*cos(t))*d,y=1.043+.345*r*sin(t)
   body.ball(x,y,z,.045,.084,.126,(i+j)%3?blue:jade,8,5)
   const scales=[]
   for(let k=0;k<7;k++){
    const v=(k-3)*.461
    scales.push([x+.034*d,y+.07*sin(v),z+.09*cos(v)])
   }
   body.path(scales,.008,(i+j)%4?0x79d2ba:honey,3)
  }
  for(let i=0;i<10;i++){
   const y=1.04+i*.082,z=-.49-i*.027
   cord(body,[[.085*d,y,z],[.19*d,y+.072,z+.16],[.26*d,y+.168,z+.28],[.29*d,y+.126,z+.389],[.31*d,y+.253,z+.476]],
    [.11,.107,.081,.047,.001],i%3?i%2?blue:mint:honey,10,.68)
   for(let j=0;j<3;j++){
    const h=y+.024*j
    cord(body,[[.159*d,h,z],[.281*d,h+.091,z+.16],[.328*d,h+.143,z+.266],[.335*d,h+.112,z+.391],[.321*d,h+.24,z+.481]],
     [.004,.008,.005,.005,.0001],j===1?pale:mint,5,.67)
   }
  }
  cord(body,[[0,1.015,-.79],[.197*d,1.124,-.702],[.274*d,1.214,-.55],[.237*d,1.37,-.35]],
   [.032,.038,.039,.023],honey)
 }
 body.ball(0,1.038,-.802,.103,.139,.042,honey)
 body.ball(0,1.048,-.843,.077,.111,.039,ruby)
 body.ball(.019,1.092,-.876,.024,.028,.011,pale)
 for(let i=0;i<12;i++){
  const z=.67-i*.109
  if(ridden&&Math.abs(z)<.473)continue
  cord(body,[[0,1.231,z],[0,1.467,z+.081],[0,1.552,z+.203],[0,1.622+.036*cos(i),z+.232]],[.087,.079,.045,.001],i%2?honey:mint)
 }
 part(o,body)
 // Muzzle, eyebrows, ears, whiskers and bifurcated antlers.
 head.ball(0,.025,0,.246,.26,.277,jade,16,11)
 head.ball(0,-.087,-.215,.187,.152,.225,0xdeb881,15,9)
 head.ball(0,-.125,-.33,.168,.086,.129,0xf7dfb2)
 head.ball(0,-.074,-.372,.144,.061,.083,deep)
 head.ball(0,-.199,-.271,.149,.059,.143,0xffedcd)
 head.ball(0,.168,-.211,.061,.099,.033,honey)
 head.ball(0,.174,-.241,.032,.057,.016,ruby)
 for(const d of [-1,1]){
  head.ball(.166*d,.028,-.18,.079,.084,.076,bronze)
  head.ball(.172*d,.034,-.197,.074,.072,.071,ink)
  head.ball(.206*d,.042,-.24,.037,.044,.031,0x89ad98,14,8)
  head.ball(.213*d,.041,-.253,.029,.039,.023,0x131a2b,15,8)
  head.ball(.216*d,.057,-.271,.012,.015,.009,chalk)
  head.ball(.226*d,.031,-.268,.006,.008,.004,chalk)
  head.ball(.061*d,-.053,-.432,.029,.017,.019,ink)
  cord(head,[[.086*d,.084,-.251],[.184*d,.123,-.203],[.258*d,.157,-.135],[.311*d,.211,-.089]],[.025,.045,.027,.001],honey)
  cord(head,[[.14*d,.077,.051],[.243*d,.12,.106],[.346*d,.265,.165]],[.066,.085,.001],jade,8,.49)
  cord(head,[[.157*d,.097,.029],[.253*d,.142,.096],[.337*d,.249,.151]],[.017,.053,.001],bronze,9,.42)
  for(let j=0;j<5;j++){
   const y=.198+.028*j
   head.rod([d*(.112+.007*j),y,.069+.008*j],[d*(.117+.008*j),y+.011,.071+.01*j],.081-j*.003,.078-j*.003,j%2?pale:bronze,12)
  }
  cord(head,[[.113*d,.176,.056],[.142*d,.303,.1],[.198*d,.432,.22],[.231*d,.581,.228],[.288*d,.711,.314],[.286*d,.812,.43]],
   [.089,.072,.053,.041,.026,.001],honey)
  cord(head,[[.183*d,.4,.197],[.26*d,.465,.33],[.305*d,.512,.458],[.349*d,.597,.546]],[.048,.032,.024,.001],gold)
  cord(head,[[.248*d,.586,.247],[.232*d,.691,.149],[.241*d,.757,.115]],[.031,.025,.001],pale)
  cord(head,[[.136*d,-.122,-.372],[.251*d,-.072,-.389],[.383*d,-.029,-.311],[.492*d,.037,-.211],[.536*d,.117,-.248],[.49*d,.129,-.296]],
   [.023,.019,.015,.011,.008,.001],gold)
  for(let i=0;i<4;i++){
   const y=-.169+i*.068
   cord(head,[[.14*d,y,-.111],[.266*d,y,-.026],[.37*d,y+.041,.063],[.436*d,y+.133,.089]],
    [.041,.053,.029,.001],i%2?pale:mint,6,.59)
  }
 }
 for(let j=-2;j<=2;j++){
  const x=j*.039
  cord(head,[[x,-.206,-.321],[x*1.18,-.279,-.353],[x*1.3,-.358,-.296],[x*.82,-.45+.027*j*j,-.301]],
   [.038,.032,.02,.001],j%2?chalk:honey)
 }
 const nod=part(o,head,0,1.661,-.827)
 for(let i=-7;i<=7;i++){
  const u=i*.036
  cord(tail,[[0,0,0],[.12,.06,.198],[.256+u*.46,-.093,.328],[.35+u,-.218,.594],[.343+u,-.114,.829],[.266+u*.84,.018+u,.919],[.16+u,.094+u,1.062]],
    [.046,.05,.054,.052,.046,.026,.001],i%3?i%2?jade:mint:gold,8,.79)
  cord(tail,[[0,.032,0],[.136,.119,.207],[.292+u*.46,-.065,.347],[.376+u,-.17,.59],[.379+u,-.093,.81],[.321+u*.84,.071+u,.93],[.124+u,.19+u,1.124]],
    [.009,.013,.014,.009,.007,.005,.0001],i%2?pale:mint)
 }
 const plume=part(o,tail,0,1.19,.711)
 return {o,nod,legs,step(t,near,look,v=0,air=0){
  for(const {thigh,calf,hoof,x,z,front,d} of legs){
   const swing=front?(d>0?.41:.58):(d>0?0:.15)
   const phase=(t*1.84+swing)%1,flight=clamp((phase-.414)/.586)
   const stride=phase<.414?2*phase/.414-1:cos(flight*PI)
   const lifted=sin(PI*flight)
   const dz=.487*v*stride+(front?.294:.23)*air
   const dy=.923-.261*v*lifted-(front?.35:.237)*air
   const len=hypot(dz,dy),stretch=max(1,len/.944)
   const A=.537*stretch,B=.388*stretch
   const flex=Math.acos(clamp((A*A+len*len-B*B)/(2*A*len),-1,1))
   const angle=atan2(dz,dy)+(front?-1:1)*flex
   thigh.rotation.x=-angle;thigh.scale.y=stretch
   calf.position.set(x,1.068-A*cos(angle),z+A*sin(angle))
   calf.rotation.x=-atan2(z+dz-calf.position.z,calf.position.y-1.068+dy);calf.scale.y=stretch
   hoof.position.set(x,1.068-dy,z+dz)
   hoof.rotation.x=-.55*air-.4*v*lifted
  }
  plume.rotation.x=.163*sin(t*1.66)
  plume.rotation.y=.46*sin(t*1.51+.63)-v*.28
  nod.position.y=1.668+.024*sin(t*2.2)-.131*near
  nod.rotation.x=.036*sin(t*2.1)-near*(.24+.13*sin(t*2.56))-.117*v+.043*v*sin(t*11.56)
  nod.rotation.y=.116*cos(t*1.2)+(ridden?.62:near)*look
 }}
}

export function spiritAnimals(parent,a,light){
 const root=part(parent)
 const q=guardian(root)
 q.o.position.set(3.37,.039,-3.36);q.o.rotation.y=2.43;q.o.scale.setScalar(1.076)
 const watch=crane(root,true)
 watch.o.position.set(-1.93,.916,-4.16);watch.o.rotation.y=-2.45;watch.o.scale.setScalar(1.12)
 const shade=new T.MeshBasicMaterial({color:0x182628,map:light.halo,transparent:true,opacity:.72,depthWrite:false})
 for(const [o,w,l] of [[q.o,2.53,3.91],[watch.o,1.39,1.71]]){
  const patch=new T.Mesh(new T.PlaneGeometry(w,l),shade)
  patch.position.set(o.position.x,.043,o.position.z)
  patch.rotation.set(-PI/2,o.rotation.y,0,'YXZ');root.add(patch)
 }
 const cranes=Array.from({length:4},(_,i)=>{
  const c=crane(root);c.o.scale.setScalar(1.38-i*.083)
  return c
 })
 const horse=mounts(1),obj=horse.group;obj.name='天马'
 root.add(obj);obj.scale.setScalar(1.23)
 const wings=[wing(obj,-1,true),wing(obj,1,true)]
 return (t,dt,still,p)=>{
  root.visible=parent.userData.near
  if(!root.visible)return
  const x=p.x-a.x,z=p.z-a.z
  const close=(o,r)=>1-smooth((hypot(x-o.position.x,z-o.position.z,p.y-a.y)-1.2)/r)
  const angle=atan2(q.o.position.x-x,q.o.position.z-z)-q.o.rotation.y
  q.step(t,close(q.o,3.49),clamp(atan2(sin(angle),cos(angle)),-.83,.83))
  watch.step(t,close(watch.o,2.34))
  for(let i=0;i<cranes.length;i++){
   const bird=cranes[i],u=t*.241+i*.24+.214,r=9.2+1.74*i
   bird.o.position.set(sin(u)*r,5.82+2.26*sin(u*1.8+i*.18)+i*.51,cos(u)*r-1.4)
   bird.o.rotation.set(.116*cos(u*1.8),u-PI/2,.135*sin(u+.331),'YXZ')
   bird.step(t+i*2.49,0)
  }
  const u=t*.219+.73
  const h=11.21+3.22*cos(2*u)+.23*sin(t*3.91)
  obj.position.set(16.35*sin(u),h,14.7*cos(u)-.27)
  obj.rotation.set(-.39*sin(u*2),u-PI/2,.106*sin(u),'YXZ')
  horse.step(t,dt,'horse',.42,.12,.92,still)
  for(let i=0;i<2;i++){
   wings[i].rotation.z=(i?1:-1)*(.23+.79*sin(t*3.91))
   wings[i].rotation.x=.24*cos(t*3.91)
  }
 }
}
