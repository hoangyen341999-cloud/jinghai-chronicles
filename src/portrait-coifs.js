import {downHair} from './portrait-weaves.js'
// Each record is keyed to a named portrait. Local +X is image left; distances are
// relative to the head joint (millimetres). A braid and a pin remain independent.
const people=[
 // male candidates
 ['M01','open','crane','mist','ice',false,-2],
 ['M02','comb','war','bunch','oxblood',true],
 ['M03','tuft','swallow','bunch','ochre',false,-20],
 ['M04','open','dragon','mist','marine',false,3],
 ['M05','open','bamboo','fall','jade',false,-2],
 ['M06','tuft','ronin','mist','iron',false,10],
 ['M07','open','rings','fall','violet',false,-4],
 ['M08','sweep','cord','bunch','oxblood',false,-16],
 ['M09','sweep','quill','fall','iron',false,-8],
 ['M10','comb','emperor','short','ochre',true],
 // female candidates
 ['F01','part','fern','waves','jade',false,-10],
 ['F02','tuft','ruby','lash','oxblood',false,4],
 ['F03','part','coral','waves','marine',false,-3],
 ['F04','curl','indigo','nest','ice',false,12],
 ['F05','part','phoenix','wreath','ochre',false,-1],
 ['F06','open','guard','fall','iron',false,1],
 ['F07','sweep','stars','waves','violet',false,16],
 ['F08','part','orchid','nest','lilac',false,0],
 ['F09','curl','glow','plait','marine',false,9],
 ['F10','open','egret','mist','ice',false,0],
 // four witnesses of the siege
 ['N01','sweep','bronze','fall','iron',true,14],
 ['N02','part','plum','loops','oxblood',false,0],
 ['N03','sweep','flame','bunch','ochre',false,-13],
 ['N04','sweep','frost','mist','ice',false,12],
 // island hosts
 ['N05','tuft','ocean','pony','marine',false,6],
 ['N06','curl','comb','nest','ochre',false,-17],
 ['N07','open','wood','fall','wood',true,4],
 ['N08','sweep','camellia','wreath','jade',true,28],
 ['N09','part','zodiac','nest','ochre',false,6],
 // the three sword seats
 ['N10','tuft','straw','bunch','jade',false,10],
 ['N11','sweep','amethyst','bunch','violet',false,-21],
 ['N12','open','wings','mist','ice',false,-3],
 // chess players
 ['N13','curl','leaf','bunch','jade',false,-11],
 ['N14','sweep','scholar','short','iron',false,22],
 ['N15','comb','sage','short','wood',true],
 // guests of the water pavilion
 ['B01','part','pear','nest','jade',false,0],
 ['B02','tuft','antler','fall','wood',false,-6],
 ['B03','sweep','beads','nest','wood',true,21],
 ['B04','sweep','crescent','wreath','ochre',false,24],
 ['B05','comb','reed','mist','wood',true],
 ['B06','open','sakura','fall','lilac',false,1],
 ['B07','tuft','traveler','pony','wood',false,-13],
 ['B08','comb','official','short','iron'],
 ['B09','sweep','pearl','nest','ochre',false,20],
 ['B10','sweep','cloud','fall','ice',false,-13],
 ['B11','open','wrap','bunch','marine'],
 ['B12','curl','begonia','plait','oxblood',false,6]
].map(([name,front,pin,back,stone,streaks=false,part=0],i)=>({name,id:i+16,front,pin,back,stone,streaks,part}))
export const portraitCoif=id=>people[id-16]

const palette={
 ice:[0xcdd6ef,0x61719b,0xf1f9ff,0x87bed3],
 marine:[0xb6c9ce,0x355777,0xe9eded,0x11acb0],
 jade:[0xd6b564,0x4d6d4d,0xffebae,0x77ae84],
 iron:[0xbfa275,0x423939,0xfce0ad,0x67606a],
 wood:[0xbc8a49,0x452825,0xffd895,0x80522d],
 violet:[0xdeae63,0x61426f,0xffe4a8,0x8e57ce],
 ochre:[0xe4ae52,0x8a4821,0xffeab0,0xb05328],
 oxblood:[0xe0af63,0x79382e,0xffeaba,0xbb272b],
 lilac:[0xead6ce,0x936681,0xfff5dd,0xe29ec4]
}
const {PI,sin,cos,pow,abs,max}=Math,TAU=PI*2
const snowBraid=[[0,223,53],[-28,241,100],[-120,154,152],[-192,92,171],[-268,50,187],[-351,36,211],[-430,2,212],[-491,-43,213]]
// Local height, depth, half width, half height, depth radius and tilt.
// Taller styles leave room for the horizontal pin to pass through the knot.
const knots={
 crane:[231,56,55,41,58,.08],war:[257,51,61,64,63,.02],
 swallow:[250,51,68,54,61,-.21],dragon:[251,55,67,74,64,.11],
 bamboo:[242,53,63,56,55,.05],ronin:[247,53,59,55,55,-.13],
 rings:[232,60,50,45,56,.12],quill:[244,53,67,56,61,.15],
 ruby:[248,52,70,58,63,-.17],guard:[250,48,68,64,63,.07],
 egret:[224,57,67,51,63,.24],frost:[251,62,65,63,66,.22],
 ocean:[257,51,61,69,64,.11],wood:[243,48,59,58,56,-.04],
 flame:[246,52,69,60,61,.14],antler:[237,58,61,52,59,.15],
 sakura:[239,59,71,55,68,.09],traveler:[252,49,71,57,63,.13],
 cloud:[248,57,69,67,68,-.09]
}
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1),i))
export const combPalette=coif=>palette[coif.stone]

// Build knots from interleaved coils carried over the real head silhouette.
export function updo(style,{lock,spline,v3,noise,rng,s}){
 const {pin,back,front,part,streaks}=style
 const hat=['sage','scholar','official','straw'].includes(pin)
 const soft=['curl','tuft'].includes(front)
 const half=['mist','fall','waves'].includes(back)
 const loose=['mist','waves'].includes(back)
 const high=['bunch','pony','lash'].includes(back)
 const low=['fern','indigo','orchid','pearl'].includes(pin)
 const bun=(x,y,z,K,H,d,twist=2,turn=0,count=19)=>{
  for(let i=0;i<count;i++){
   const a=TAU*i/count
   lock(t=>{
    const an=a+t*twist,r=pow(sin(PI*t),.68)*(1+.048*sin(a*4+t*6)+.036*cos(a*7-t*4))
    const u=K*r*sin(an),v=H*cos(PI*t)+.08*H*r*sin(2*an)
    return v3(x+u*cos(turn)-v*sin(turn),y-u*sin(turn)-v*cos(turn),z+d*r*cos(an))
   },t=>.26*K*(1-.32*t),{n:13,m:5,value:.48+rng()*.52})
  }
 }
 function ringlet(cx,cy,cz,r,sign){
  for(let j=0;j<14;j++){
   const phase=j*2.4
   lock(t=>{
    const a=PI*(.66+1.74*t),d=r+9*cos(a*2+phase)
    return v3(sign*(cx+cos(a)*d),cy-sin(a)*d*.99,cz+sin(a*2+phase)*14-11*cos(a))
   },t=>8+3*sin(PI*t),{n:28,m:6,value:.45+rng()*.61})
  }
 }
 if(knots[pin]){
  const [y,z,k,h,d,roll]=knots[pin]
  bun(0,y,z,k,h,d,2.96,roll,23)
  if(!['crane','egret','rings'].includes(pin)){
   for(let j=0;j<6;j++){
    const phase=j*TAU/6
    lock(t=>{
     const a=TAU*t,dr=4.6*cos(phase+7*a)
     return v3((k+6+dr)*sin(a),y+15+15*cos(a-.3)+4*sin(phase+7*a),z-(d+4+dr)*cos(a))
    },t=>3.9,{n:42,m:5,value:.73+.35*rng()})
   }
  }
 }else if(back==='loops'){
  for(const sign of [-1,1])ringlet(84,209,28,49,sign)
  bun(0,194,75,55,35,43)
 }else if(back==='nest'||back==='wreath'){
  if(!low){
   const big=['phoenix','zodiac','pear','crescent'].includes(pin)
   bun(0,big?249:227,59,big?93:72,big?81:58,71,3.38,.08)
   for(let k=0;k<(big?3:2);k++){
    const y=(big?223:215)+k*21
    for(let j=0;j<5;j++){
     const phi=j*TAU/5
     lock(t=>{
      const a=TAU*t,h=85-k*6+7*sin(phi+7*a)
      return v3(h*cos(a),y+18*cos(a+.7)+7*cos(phi+7*a),h*.92*sin(a)+47)
     },t=>5.1,{n:51,m:5,value:.64+rng()*.45})
    }
   }
  }
  bun(low?-3:0,low?68:104,143,low?86:81,low?83:65,71,4,-.6)
  for(const sg of [-1,1]){
   bun(105*sg,low?49:115,53,41,69,80,3.5,.38*sg,13)
   if(back==='nest')bun(83*sg,35,101,40,62,60,3,.7*sg,12)
  }
 }else if(back!=='plait'&&!hat){
  if(!low){
   const small=['crane','egret'].includes(pin)
   const scale=small?.8:1
   const crown=pin==='emperor'||pin==='bronze'
   const y=crown?246:small?202:high?242:228
   bun(0,y,high?44:crown?45:55,scale*(soft?62:53),scale*(high?67:53),(crown?40:56)*scale,2.43,soft?.16:0,21)
  }else bun(0,56,122,69,57,58,3.6)
 }else if(pin==='straw')bun(0,98,116,55,49,53,2.4)
 if(pin==='glow')bun(-13,193,73,66,64,62,3.2,.52)
 // An underlay of alternating grouped and free strands. Individual filaments
 // follow each group with spring variation, easing toward the free end.
 const styled=downHair(style,{lock,spline,rng,noise,s})
 if(!styled&&(half||back==='loops'||back==='pony'||pin==='straw')){
  const drifting=back==='mist'||back==='pony'
  const count=drifting?40:back==='fall'?30:27
  const swing=back==='loops'?.38:drifting?.68:.46
  const sway=back==='pony'?-50:back==='waves'?27:part*1.1
  for(let j=0;j<count;j++){
   const fly=j>=count*.57,edge=(j%Math.ceil(count*.57))/(Math.ceil(count*.57)-1)*2-1
   const x=edge*(loose||back==='pony'?139:100)+noise()*13
   const z=noise()*53,phase=rng()*TAU
   const end=-465-rng()*188+(back==='loops'?150:0)
   const wave=(drifting?44:16)*noise()
   const top=back==='pony'?[[x*.17,204,54+z],[x*.21,258,90+z],[x*.53,229,162+z*.9]]:
    [[x*.36,pin==='straw'?126:181,85+z*.7],[x*.64,118,135+z*.66]]
   const q=spline([...top,
    [x*.96,40,163-abs(x)*.45+z],[x*1.03,-67,150-abs(x)*.26+z],
    [x*1.12+sway*.5,-160,195-abs(x)*.28+z],
    [x*1.18+sway,-250,208-abs(x)*.03+z],
    [x*1.25+sway+wave,-360,224+z*1.2],
    [x*1.19+sway+wave,end,238+z*1.35]
   ])
   const w=fly?.52+.77*rng():17+11*rng()
   lock(t=>{
    const v=q.getPoint(t),mag=s(t*4)*(drifting?12:7)
    v.x+=mag*(.8*sin(t*12+phase)+.75*sin(18*t)+.26*sin(t*39+phase))
    v.z+=mag*cos(t*14+phase)
    return v
   },t=>w*(.58+.42*s(t*3))*max(.003,1-pow(t,2.6))**.84,
    {n:fly?26:29,m:fly?3:6,swing,value:fly?1.55:.42+rng()*.77})
  }
 }
 // Shoulder fall, including the two separating silver locks.
 if(!styled&&(loose||pin==='fern'||pin==='ronin')){
  const sides=pin==='fern'?[1]:[1,-1]
  for(const side of sides){
   const scale=pin==='fern'?1.8:.87
   for(let j=0;j<14;j++){
    const a=TAU*j/14,x=cos(a)*19*scale,z=sin(a)*13*scale,fly=j>7
    const phase=rng()*TAU
    const q=spline([[side*(90+x*.4),74,69+z],[side*(110+x*.6),-25,48+z],
     [side*(117+x*.7),-83,-4+z],[side*(131+x*.74),-140,-60+z],
     [side*(151+x),-194,-123+z],[side*(176+x),-290,-162+z],[side*(160+x*1.2),-400,-179+z],
     [side*(173+x*1.5),-434-rng()*172,-186+z]])
    lock(t=>{
     const v=q.getPoint(t),l=loose?14:21
     v.x+=s(t*3)*l*(sin(t*18)+.6*sin(t*25+phase))
     v.z+=cos(t*23+phase)*8
     return v
    },(fly?.7:12)*scale,{n:29,m:fly?3:6,value:fly?1.46:.58+rng()*.61,swing:.066})
   }
  }
 }
 // The direction of the weave alternates as three tresses exchange sides.
 if(pin==='indigo'||pin==='swallow'||pin==='ronin'||pin==='traveler'){
  const sg=pin==='swallow'?1:-1
  for(let j=0;j<9;j++){
   const u=noise()*7
   const ends=pin==='indigo'?81:pin==='swallow'?59:20
   lock([[sg*32,149,-96],[sg*(31+u),121,-134],
      [sg*(18+u),93,-133+u],[sg*(13+u),ends+7,-139+u],
      [sg*(7-u),ends,-125+u]],j<3?2.1:.73,{n:15,m:4,swing:.065,value:1.02})
  }
 }
 if(back==='lash'||back==='plait'){
  const lash=back==='lash'
  const line=lash?snowBraid:
    [[68,64,86],[97,-47,41],[115,-103,12],[136,-153,-53],[155,-221,-114],[168,-324,-158],[165,-402,-177]]
  const q=spline(line)
  const strands=lash?6:pin==='begonia'?5:3
  for(let j=0;j<strands;j++){
   const phase=j*TAU/strands
   lock(t=>{
    const v=q.getPoint(t),a=t*PI*10+phase,r=(lash?25:pin==='begonia'?26:18)-8*t
    const dir=q.getTangent(t),axis=(lash?v3(0,0,1):v3(1,0,0)).projectOnPlane(dir).normalize()
    return v.addScaledVector(axis,sin(a)*r).addScaledVector(dir.cross(axis),sin(2*a)*r*.62)
   },t=>(lash?19:17)-7*t,{n:74,m:7,value:.65+rng()*.45})
  }
  const [a,b,c]=line.at(-1)
  for(let j=0;j<14;j++){
   const d=noise()*28
   lock([[a+d,b+19,c],[a+d,b,c],[a+1.18*d+(lash?16:0),b-35,c+5],[a+2*d+(lash?5:0),b-90+3.8*d,c+9]],j>7?.68:9,{m:5,n:11,swing:lash?.32:.044})
  }
  if(!lash){
   bun(0,120,119,71,72,60)
   bun(-91,118,74,52,82,49,3,.36,12)
  }
 }
 // A few unruly bangs cross the hairline and fall clear of the irises.
 if(soft){
  const seeds=front==='tuft'?[1,-1]:[-1,1]
  for(const sg of seeds){
   for(let j=0;j<10;j++){
    const d=j/10,w=noise()*7
    const c=sg*part
    lock([[sg*(c+5),134,-95],[sg*(c+17+d*31),147,-122],
     [sg*(46+c*.76+d*16),114,-133+w],
     [sg*(46+c*.49+d*24),77+w,-135+w],
     [sg*(56+c*.34+d*21+w),45+w,-131+w],
     [sg*(68+c*.34+d*16),22+noise()*76,-124+w]],
     j<3?2.2+rng()*1.7:.29+.68*rng(),{n:16,m:j<5?5:3,value:.48+rng()*.89,swing:.13})
   }
  }
 }
 if((streaks&&pin!=='sage'&&pin!=='bronze'&&pin!=='wood')||pin==='flame'){
  for(const side of [-1,1])for(let j=0;j<15;j++){
   const k=j/15,o=noise()*7
   const silver=['bronze','emperor','sage'].includes(pin)
   const bright=silver?5.3:streaks?(pin==='camellia'?2.4:1.6):1.3
   lock([[side*(100+k*12),34+k*17,-48-o],[side*(118-7*k),69+k*6,-74+30*k-o],
    [side*(131+7*k),94+k*14+o,-42+34*k],[side*132,109+k*21,23+o],
    [side*(76-20*k),162+k*18,76+o],[side*38,198,82]],.65+rng()*1.23,{n:16,m:4,value:bright*(.71+.62*rng())})
  }
 }
}


// Separate cloth, gold and nacre so fabric keeps a matte sheen in direct light.
// For hairpins, +X is the viewer's left and negative Z faces the camera.
export function regalia(style,{b,gem,fabric,wire,mount,pearl,blossom}){
 const [gold,deep,light,teal]=combPalette(style)
 const {pin,back}=style
 const sides=[-1,1]
 const white=0xf7f1e7
 function band(y,r,w,k,h=0,z=47){
  wire(seq(41,t=>[r*sin(t*TAU),y+h*cos(9*TAU*t),z-r*cos(t*TAU)]),w,k,5)
 }
 function pinBar(y,z=40,k=gold,slant=0,length=157){
  wire([[-length*.88,y+slant,z],[38,y,z],[length*.78,y-slant*.76,z],[length,y-slant,z]],[.18,2.7,3.6,.6],k,7)
  pearl(length*.82,y-slant*.8,z,5.4,k)
 }
 function droplet(x,y,z,len=51,k=teal){
  wire([[x,y,z],[x+3,y-len*.5,z-4],[x-2,y-len,z-2]],.83,light,4)
  for(let i=0;i<5;i++)pearl(x+2*sin(i*.8),y-i*len*.2,z-3,i===0?4:2,i%2?gold:white)
  gem.rod([x-2,y-len+4,z-2],[x-2,y-len-7,z-2],1,4,k,9)
  pearl(x-2,y-len-7,z-2,4.2,k)
 }
 function spray(x,y,z,len,k=light){
  const q=t=>[x+len*t,y+24*t+6*sin(PI*t),z+9*t]
  wire(seq(9,q),1.2,gold)
  for(let j=0;j<5;j++){
   const [a,d,c]=q(j*.19+.15)
   const sy=j%2?1:-1
   wire([[a,d,c],[a+len*.05,d+sy*6,c-3],[a+len*.11,d+sy*12,c-4]],1.1,gold)
   pearl(a+len*.11,d+sy*12,c-4,3.4,k)
  }
 }
 function flowers(x,y,z,size,k,dark){
  for(let j=0;j<8;j++){
   const a=j*TAU/8
   const x1=x+size*cos(a)*.7,y1=y+size*sin(a)*.7
   gem.rod([x,y,z],[x1,y1,z-size*.44],.15*size,.32*size,j%2?k:dark,7,false)
   gem.ball(x1,y1,z-size*.44,.32*size,.32*size,.23*size,j%2?k:dark,7,5)
   gem.ball((x+x1)*.5,(y+y1)*.5,z-size*.49,.19*size,.17*size,.15*size,j%2?dark:k,7,5)
  }
  pearl(x,y,z-size*.52,.24*size,light)
 }
 // Tapered feather vanes. A thin raised quill catches a distinct highlight.
 function feather(x,y,z,w,h,rise,k,edge=light){
  const point=t=>[x+w*t,y+h*t-rise*sin(t*PI),z+18*t]
  wire(seq(15,point),1.16,edge,5)
  const len=Math.hypot(w,h)
  for(let i=1;i<21;i++){
   const t=i/22
   const root=point(t),[a,v,d]=point(t+.093)
   for(let side of sides){
    const q=pow(sin(PI*t),.77)*.084*len*(i%6===0?.8:1)
    gem.rod(root,[a-q*side*h/len,v+q*side*w/len,d-2],len*.022,.15,i%3?k:edge,5,false)
   }
  }
 }
 // High silhouettes have their own headband rather than a disconnected
 // crest. The interior of a cage remains visibly open on turning.
 function cage(y,r,height,cap=deep){
  b.pole(0,y-8,47,18,r,cap,r+1,31)
  band(y-8,r,2.3,gold);band(y+10,r+1,2.9,gold)
  band(y,r,1.8,light,5)
  for(let j=0;j<14;j++){
   const a=j*TAU/14
   pearl(r*sin(a),y,47-r*cos(a),3.4,j%2?teal:gold)
  }
  if(!height)return
  for(let j=0;j<10;j++){
   const a=j*TAU/10
   wire(seq(13,t=>{
    const a1=a+.16*sin(PI*t),d=r*(1-t**4)+sin(t*PI)*9
    return [sin(a1)*d,y+10+height*t,47-d*cos(a1)]
   }),j%2?2.3:3.3,j%3===0?light:gold)
  }
  band(y+height*.59,r+6,1.7,gold)
 }
 function scroll(s,x,y,z,r=18,k=light){
  wire(seq(17,t=>{const a=t*PI*2.26-.9
   return [s*(x+sin(a)*r*(1-.79*t)),y+cos(a)*r*(1-.79*t),z+4*t]
  }),1.77,k,5)
 }
 function frontpiece(y,z,r=17){
  mount(0,y,z,r)
  for(const s of sides){
   wire([[0,y-r*1.4,z],[s*23,y-r*.59,z+3],[s*43,y-16,z+9],[s*52,y+9,z+20],[s*64,y+21,z+32],[s*29,y+14,z+3],[0,y+2*r+3,z]],
    [3.7,2.1,3.9,2.8,.31,2.7,.59],gold)
   scroll(s,33,y,z-1,14)
   pearl(s*33,y,z-3,4.2,teal)
  }
 }
 function circle(cx,cy,cz,r,ax,ay,w,k){
  wire(seq(49,t=>{
   const a=t*TAU,v=cos(a),u=sin(a)
   return [cx+r*(v*cos(ax)+u*sin(ax)*sin(ay)),cy+r*u*cos(ay),cz+r*(v*sin(ax)-u*cos(ax)*sin(ay))]
  }),w,k,5)
 }
 if(pin==='straw'){
  // Diagonal ribs intersect a concentric hand woven straw lattice. The top
  // shell is shallow in the back and tips up in front, preserving the eyes.
  const straw=0xb78e58
  const at=(t,a,f=0)=>[246*t*sin(a),300-171*t+30*t*cos(a)-45*t*sin(a)+f,18-246*t*cos(a)]
  const slats=48
  for(let j=0;j<slats;j++){
   const a=j*TAU/slats,d=(j+1)*TAU/slats
   for(let k=0;k<4;k++){
    const t=k*.25,u=(k+1)*.25
    fabric.tile(at(t,a),at(t,d),at(u,d),at(u,a),j%2?0xaf8651:0x906b42)
   }
   fabric.rod(at(.03,a,2),at(1,a,2),.84,2.2,j%4?straw:0x986939,5)
   fabric.rod(at(.55,a,-1),at(1,a,-1),1.5,2.1,0x61472a,5)
  }
  for(let j=1;j<=26;j++){
   wire(seq(49,t=>at(j/26,t*TAU,2)),j===26?4.6:1.4,j===26?deep:j%2?0xe3bc7b:0xb8874d,5)
  }
  for(let s of sides){
   wire([[s*153,191-s*28,-23],[s*151,39,-32],[s*124,-76,-60],[s*83,-138,-72],[0,-154,-78]],2.16,deep,5)
   pearl(s*147,18,-37,4,teal);pearl(s*124,-76,-60,4,teal)
  }
  gem.ball(0,302,18,10,11,10,teal)
  gem.ball(0,-154,-78,6,5,6,deep)
  wire([[0,-154,-78],[7,-187,-87],[3,-205,-96]],[2.1,1.7,.66],deep)
  return
 }
 if(['scholar','official','sage'].includes(pin)){
  const scholarly=pin==='scholar',formal=pin==='official',ink=0x17151b,cloth=formal?0x21202a:0x261f1f
  const at=(x,y,z)=>[x,y,z+19]
  const h=[[formal?78:scholarly?121:124,134,145],[145,134,146],[177,129,134],[188,121,126],[212,101,105],[230,98,98]]
  h.push([formal?304:scholarly?327:273,formal?91:scholarly?112:62,formal?97:scholarly?96:66])
  const phi=(j,a)=>{
   const [y,u,v]=h[j]
   const f=t=>Math.sign(t)*abs(t)**(formal?.81:scholarly?.64:.71)
   return at(u*f(sin(a)),y+6*sin(a*2)*(.5+j*.14),-v*f(cos(a))+3*j)
  }
  for(let j=0;j<6;j++){
   for(let i=0;i<40;i++){
    const a=i*TAU/40,c=(i+1)*TAU/40
    fabric.tile(phi(j,a),phi(j,c),phi(j+1,c),phi(j+1,a),j===1?ink:cloth,undefined,i%5?.72:1)
    if(j===5)fabric.tile(phi(j+1,a),phi(j+1,c),at(0,h[6][0],12),at(0,h[6][0]-1,10),ink)
    if(j<3||j>4)fabric.rod(phi(j,a),phi(j,c),2.1,2.1,j===0?ink:0x37302e,5,false)
    if(i%5===3)fabric.rod(phi(j,a),phi(j+1,a),2.26,2.26,ink,5)
   }
  }
  for(let i=0;i<40;i++)fabric.rod(phi(6,i*TAU/40),phi(6,(i+1)*TAU/40),3,3,ink,5,false)
  for(let s of sides){
   if(!formal&&!scholarly){
    const q=[[s*101,169,82],[s*111,84,110],[s*128,17,129],[s*147,-61,117],[s*152,-96,133]]
    for(let k=1;k<q.length;k++){
     const a=q[k-1],d=q[k]
     fabric.tile(a,d,[d[0]+36*s,d[1],d[2]+4],[a[0]+36*s,a[1],a[2]+4],ink)
    }
    continue
   }
   const hg=formal?33:72
   const c=[[118*s,148,23],[218*s,129,86],[231*s,117+hg,96],[133*s,141+hg,32]]
   fabric.tile(...c,ink);for(let j=0;j<4;j++)fabric.rod(c[j],c[(j+1)%4],2,2,cloth,6)
   for(let k=1;k<7;k++)fabric.rod([s*(119+16*k),147-k*3,26+k*10],[s*(130+16*k),144+hg-k*4,32+k*10],1,1,0x332d2c,4)
  }
  if(!formal){
   b.cub(0,155,-124,62,28,7,gold)
   fabric.cub(0,155,-130,58,25,6,0xcfccb5)
   scroll(1,7,155,-134,8,0x98927b);scroll(-1,7,155,-134,8,0x98927b)
  }else pearl(0,142,-126,7,0x434753)
  return
 }
 if(pin==='emperor'||pin==='bronze'){
  const tall=pin==='emperor'
  cage(234,62,0)
  const h=tall?90:72,w=tall?72:65
  const point=(t,a,r=0)=>[(w+(t-.7)*12+r)*sin(a),231+h*t+(tall?t**3*7*sin(a*7):0),48-(56+t*7+r)*cos(a)]
  for(let j=0;j<32;j++){
   const a=j*TAU/32,c=(j+1)*TAU/32
   for(let k=0;k<5;k++){
    b.tile(point(k/5,a),point(k/5,c),point((k+1)/5,c),point((k+1)/5,a),tall?0x332421:0x39332d)
   }
   b.tile(point(1,a),point(1,c),[0,232+h,46],[0,232+h,45],0x322730)
   if(j%(tall?4:8)===0){
    wire(seq(9,t=>point(t,a,1)),tall?4:2.1,gold)
    pearl(...point(.9,a,5),4.3)
   }
  }
  for(let j of [.13,.19,.87,1])wire(seq(41,t=>point(j,t*TAU,3)),j===1?3.52:1.77,gold)
  pinBar(229,21,gold,tall?2:-8,tall?168:138)
  frontpiece(tall?254:259,-26,tall?19:12)
  if(tall){
   b.cub(0,288,-21,36,95,7,0x674827)
   for(let s of sides){
    wire([[s*19,231,-26],[s*15,321,-26],[0,344,-26]],2.66,light)
    scroll(s,10,307,-26,8)
   }
   mount(0,330,-29,9)
   mount(0,261,-32,15)
  }
  return
 }
 if(pin==='rings'){
  cage(228,61,0)
  const p=TAU/21
  for(let i=0;i<3;i++)circle(0,262,47,136-i*7,i*2,1.3-i*.12,1.92,i===0?light:gold)
  for(let j=0;j<21;j++){
   const a=j*p
   pearl(136*cos(a),262+136*sin(a)*cos(1.3),47-136*sin(a)*sin(1.3),j%3?2.4:6,j%3?light:teal)
  }
  frontpiece(251,-12,22)
  return
 }
 if(pin==='crane'||pin==='egret'||pin==='wings'){
  const high=pin==='crane',cold=pin==='wings'
  cage(228,51,0)
  if(cold){
   frontpiece(232,-31,14)
   wire([[0,290,-3],[0,306,-4],[0,324,-1]],[3.1,4.5,.2],light)
   pearl(0,304,-6,4.2)
   for(const s of sides){
    for(let j=0;j<3;j++){
     feather(102*s,103+23*j,-57+8*j,(46+17*j)*s,68+36*j,32,0xe5f7ff,j%2===0?0xbadfeb:0x78a7c5)
    }
    scroll(s,23,266,-9,17)
    wire([[s*52,222,2],[s*33,254,0],[s*41,281,4],[0,312,-2]],[3.4,4.2,2.2,.73],light)
   }
   mount(0,283,-3,12)
   return
  }
  const d=high?1:-1,y=high?252:211,z=high?-33:-53,x=high?0:-53
  gem.ball(x,y+16,z,37,16,12,white,14,9)
  wire([[x+d*16,y+16,z],[x+d*39,y+29,z],[x+d*27,y+56,z],[x+d*46,y+76,z]],
   [9,7,5.5,5.1],white,8)
  gem.ball(x+d*49,y+76,z,12,8,7,white)
  pearl(x+d*51,y+79,z-6,1.9,0x221711)
  b.rod([x+d*57,y+75,z],[x+d*87,y+56,z],3.6,.17,gold)
  for(let k=0;k<4;k++)feather(x,y+19,z-4,-d*(86-k*7),9+k*26,10,white,k%2?gold:0xd5dbe2)
  if(high){frontpiece(y,-37,12);pinBar(237,31,light,-4,137)}
  else {
   wire([[-41,y+13,-48],[-93,y+11,-61],[-119,y+23,-69]],2.2,light)
   droplet(-119,y+23,-69,55)
  }
  return
 }
 if(pin==='coral'||pin==='antler'||pin==='dragon'){
  const acid=pin==='coral',deer=pin==='antler'
  const primary=acid?0xffd5c8:deer?0xa57342:0xa5dbcf
  const y=acid?189:deer?230:241,z=acid?-100:deer?-28:-54
  for(const s of sides){
   const cx=acid?8:23,reach=acid?116:deer?72:88
   for(let j=0;j<2;j++){
    const k=j?primary:acid?0xef6754:gold
    const p=t=>[s*(cx+reach*t+5*sin(t*17)),y+(j?acid?47:86:acid?27:50)*t+sin(4*t)*11,z+33*t+23*j]
    wire(seq(19,p),seq(19,t=>2.1+(1-t)*(acid?4:6)),k)
    for(let i=0;i<5;i++){
     const [x,a,f]=p(.22+i*.176),r=i%2===0?1:-1
     const top=[x+s*r*(9+r*5),a+(i%2?19:28),f+5]
     wire([[x,a,f],[x+s*r*3,a+9,f+5],top],[3.2,2.3,.78],k)
     if(acid)pearl(...top,3.4,i%2?teal:k)
    }
   }
   if(acid){
    for(let j=0;j<6;j++){
     const ox=56+j*7,v=j*1.413
     const fan=t=>[s*(ox+26*t+5*sin(11*t+v)),201+t*(47+11*sin(v))+3*sin(t*13),-74+29*t+sin(v)*12]
     wire(seq(16,fan),seq(16,t=>4.16-2.8*t),j%2?0xe47668:0xf09787)
     for(let k=1;k<5;k++){
      const [x,y,z]=fan(.2*k),d=k%2===1?1:-1
      const tip=[x+s*11*d,y+11+3*cos(v+k),z+4*d]
      wire([[x,y,z],[x+s*9*d,y+4,z+4*d],tip],[2.4,2.1,1.37],0xef9085)
      pearl(...tip,1.86,0xf7c9b2)
     }
    }
    flowers(s*45,207,-95,15,0xffeace,white)
    flowers(s*86,202,-72,17,0xeac4b6,white)
    wire([[s*70,194,-78],[s*113,189,-60],[s*135,172,-58]],2,gold)
    droplet(s*135,172,-58,83,white)
    for(let i=0;i<9;i++){
     const t=i/9
     pearl(s*128*t,y+5-13*t+13*sin(t*PI),z+45*t,5,white)
    }
   }
  }
  if(!acid)cage(222,56,0,deep)
  if(pin==='dragon'){
   for(const s of sides){
    wire([[s*51,217,-28],[s*48,253,-44],[s*54,282,-39],[s*28,311,-20],[0,321,-12]],[4,3.2,4,2.8,1.36],light)
    scroll(s,26,277,-47,21)
    pearl(s*47,256,-41,5,teal)
   }
   mount(0,293,-39,12)
  }
  if(!deer)frontpiece(y+10,z-7,acid?11:21)
  else pearl(0,226,-19,7.8,gold)
  return
 }


 if(['war','ronin','flame','guard','ruby','ocean','cloud'].includes(pin)){
  const fire=pin==='flame',cold=pin==='ocean',jewel=pin==='cloud'
  const y=pin==='war'?256:pin==='ruby'||pin==='guard'||pin==='flame'||pin==='cloud'?247:237
  const h=pin==='war'?46:fire?36:pin==='guard'?25:0
  cage(y,62,h,deep)
  pinBar(y+3,32,gold,pin==='ronin'?-7:4,pin==='ruby'?103:144)
  frontpiece(y+3,-44,pin==='ruby'?20:15)
  if(pin==='guard'){
   // Relief tiger mask, swept brows and temple hairpin.
   b.ball(0,252,-47,26,25,9,0x8b6331,11,8)
   for(const s of sides){
    wire([[0,277,-52],[s*13,270,-58],[s*28,278,-46],[s*21,254,-54],[s*15,239,-58],[0,229,-61]],[2,4.1,2.8,3.1,3,1.9],gold)
    wire([[s*3,255,-58],[s*14,262,-56],[s*22,260,-47]],[1.7,2.8,.79],light)
    b.ball(s*10,253,-58,5.9,3.5,3.3,0x452320)
    pearl(s*10,253,-61,2.2,light)
    b.ball(s*5,246,-57,6,4.5,3.8,gold)
    b.rod([s*8,243,-58],[s*7,236,-58],2.1,.35,light,5)
    wire([[s*27,248,-47],[s*53,263,-37],[s*60,279,-29],[s*77,257,-1],[s*81,228,3]],3.1,gold)
   }
   pearl(0,247,-62,4.2,deep)
   pearl(-146,239,32,8.1,gold)
  }
  if(jewel){
   for(let s of sides){
    wire([[s*57,245,-30],[s*63,266,-28],[s*35,280,-35],[s*17,292,-33],[0,299,-24]],4.6,light)
    scroll(s,16,275,-38,16,light)
   }
   pearl(0,288,-32,6.5,white)
  }
  if(fire||cold||jewel){
   for(let side of sides){
    scroll(side,43,y+21,-19,14)
    scroll(side,57,y+4,-12,16)
    wire([[side*26,y+19,-13],[side*53,y+19,-16],[side*83,y+21,-16],[side*101,y+39,-15]],[6,3,.95,.35],light)
   }
  }
  if(cold)droplet(82,y,-76,113,teal)
  if(pin==='ruby'){
   b.pole(-491,-56,213,25,16,teal,17,12)
   // red thread interlaced into the dark braid.
   const arc=snowBraid
   for(let j=0;j<7;j++){
    const a=arc[j],v=arc[j+1]
    wire(seq(22,t=>a.map((c,k)=>c+(v[k]-c)*t+[22*sin((j+t)*PI*2),30*cos((j+t)*PI*2),-33*sin((j+t)*PI*2)][k])),7,0xb51d32,6)
   }

  }
  return
 }
 if(['swallow','cord','leaf','wrap','traveler','quill','wood','bamboo','reed','frost','amethyst','stars','beads'].includes(pin)){
  const c=pin==='reed'||pin==='wood'||pin==='quill'
  const silk=['cord','leaf','wrap','swallow','traveler'].includes(pin)
  const y=pin==='swallow'?249:silk?243:back==='bunch'?225:pin==='stars'?251:['bamboo','wood','frost','quill'].includes(pin)?248:231
  if(!c){
   const hue=({leaf:0xb1bb73,wrap:0x234676,swallow:0xcf8025,traveler:0xa39660,cord:0xa81b21})[pin]||deep
   if(silk){
    const l=pin==='wrap'?39:26
    fabric.pole(0,y-l*.5,45,l,77,hue,79,36)
    for(let j=0;j<4;j++){
     const q=t=>[79*sin(TAU*t),y+12-j*7+6*cos(TAU*t+j),45-79*cos(TAU*t)]
     for(let i=0;i<32;i++)fabric.rod(q(i/32),q((i+1)/32),2.8,2.8,hue,5,false)
    }
   }else{
    b.pole(0,y-11,45,26,60,hue,62,27)
    band(y-9,61,1.7,light)
    band(y+14,62,1.7,light)
    band(y+2,63,1.6,gold,3)
   }
  }
  if(silk){
   const clasp=({leaf:0xb1bb73,wrap:0x234676,swallow:0xcf8025,traveler:0xa39660,cord:0xa81b21})[pin]
   fabric.ball(54,y+1,13,15,11,13,clasp)
   for(let j=0;j<2;j++){
    const q=t=>[62+t*(139-j*33),y-181*t+16*sin(6*t+j),26+139*t+j*21]
    const f=t=>{const [x,y,z]=q(t);return [x+17*cos(t*4),y+17,z+27*sin(t*5)]}
    for(let i=1;i<=16;i++)fabric.tile(q((i-1)/16),f((i-1)/16),f(i/16),q(i/16),clasp)
   }
   if(pin==='swallow'){
    wire([[36,y+2,-23],[108,y+12,-10]],2.4,gold)
    feather(50,y+9,-21,69,36,2,gold)
    feather(55,y+5,-18,79,14,-3,gold)
   }else pearl(1,y+3,-20,3.4,light)
  }else if(pin==='beads'){
   fabric.pole(0,y-13,49,27,79,0x513833,79,31)
   band(y-12,80,1.8,gold)
   band(y+14,80,1.6,deep)
   for(let i=0;i<15;i++){
    const a=i/14
    pearl(81*cos(a*PI),y-4+sin(a*PI)*8,47-80*sin(a*PI),i===7?10:4.5,i%2?white:light)
   }
  }else{
   const color=pin==='bamboo'?0x67813e:c?0x533728:gold
   pinBar(y,31,color,pin==='wood'?8:pin==='quill'?-4:0,c?142:176)
   if(pin==='bamboo'){
    for(let j=0;j<4;j++)pearl(125+j*11,y+1,31,3.7,0xc2bb77)
    spray(94,y+1,30,47,teal)
   }else if(c){
    b.rod([98,y-4,31],[144,y-7,31],4.6,5.8,0x774728)
    pearl(143,y-6,31,3,0xb97934)
   }else{
    const stars=pin==='stars'
    for(let j=0;j<(stars?2:1);j++){
     if(j)pinBar(y-16,26,light,3,144)
     const sx=stars?-1:1
     pearl(sx*(138-j*18),y-j*16,31,8,teal)
     droplet(sx*(138-j*18),y-j*16,31,j?51:74,j?gold:teal)
    }
    for(let s of sides)scroll(s,17,y,-18,16)
    if(pin==='frost')wire([[-151,y,31],[107,y,31],[154,y,31]],[.2,3.5,6],0xabcdbf)
   }
  }
  return
 }
 if(pin==='plum'){
  for(let s of sides){
   wire([[s*57,147,-33],[s*96,177,-29],[s*155,156,-41]],[6,4,1],gold)
   scroll(s,123,162,-45,23)
   droplet(s*141,162,-52,101,teal)
   droplet(s*113,149,-66,73,teal)
   flowers(s*91,174,-62,27,0xa3142c,0xc5382b)
   flowers(s*116,187,-47,15,0xda3c28,0x912017)
   pearl(s*131,139,-53,7,teal)
  }
  blossom(0,221,-29,17)
  mount(0,217,-28,9)
  return
 }
 if(pin==='phoenix'){
  // A relief bird above the fringe, flame-like tail sweeping to the side.
  const y=238,z=-84
  gem.ball(-10,y,z,26,11,10,0xeab459,14,8)
  wire([[-27,y,z],[-46,y+21,z],[-32,y+32,z],[-39,y+49,z]],[8,5,4,3],gold)
  pearl(-38,y+47,z,8,gold)
  pearl(-39,y+49,z-7,1.7,0x211927)
  wire([[-39,y+46,z],[-55,y+34,z]],[3,.21],light)
  for(let j=0;j<5;j++)feather(-4,y+1,z-3,76+j*5,8+j*17,15,gold,light)
  for(let j=0;j<3;j++)feather(-18,y+8,z-5,-(37+j*13),16+j*21,6,gold)
  flowers(98,171,-97,41,0xde6648,0xc93a29)
  flowers(68,178,-96,23,0xec8862,0xe26b48)
  flowers(94,173,-115,22,0xdc472b,0xe04d2c)
  for(let side of sides){
   spray(side*58,179,-43,side*64)
   droplet(side*151,182,-56,108,teal)
   droplet(side*138,174,-54,78)
  }
  return
 }
 if(pin==='glow'){
  for(const s of sides){
   const point=t=>[s*(37+110*t),184-92*t+35*sin(t*PI),-95+43*t]
   wire(seq(19,point),1.1,teal)
   for(let j=0;j<9;j++){
    const q=point(j/9)
    pearl(...q,j%2?2.5:4,j%3===0?0xfec258:0x3dbcbb)
   }
   mount(s*119,153,-66,9)
  }
  b.pole(165,-410,-177,16,14,gold,15,10)
  return
 }
 if(pin==='zodiac'||pin==='crescent'){
  const z=-92,x=82,y=204
  if(pin==='zodiac'){
   for(let i=0;i<3;i++)circle(x,y,z,42-i*2,i*1.85,.7+i*.09,1.8,i%2?light:gold)
   pearl(x,y,z,9,light)
   for(let j=0;j<8;j++){
    const a=PI*j/4
    b.rod([x,y,z],[x+44*cos(a),y+44*sin(a),z],1.9,.34,gold,5)
   }
   for(let i=0;i<3;i++)droplet(125+9*i,193-i*16,-68,115+i*28,light)
  }else{
   const arc=t=>[x+28*cos(t*PI*1.51+2.14),y+28*sin(t*PI*1.51+2.14),z]
   wire(seq(29,arc),seq(29,t=>.34+9.6*sin(PI*t)),gold,7)
   blossom(74,y-10,z,15)
   droplet(131,163,-48,107,white)
   droplet(123,166,-46,57,white)
  }
  wire([[47,194,39],[x,y,z],[158,174,z-1]],2.2,gold)
  spray(x,y,z,64)
  return
 }
 if(pin==='comb'){
  const left=x=>[110+45*x,163+22*x,-56+9*x]
  for(let i=0;i<11;i++){
   const q=i/10,[x,y,z]=left(q)
   b.rod([x-16,y-33,z],[x,y,z],.8,1.9,gold)
   wire(seq(13,t=>[x-8+12*sin(PI*t),y+31*sin(PI*t),z-19*cos(PI*t)]),1.36,light)
  }
  wire(seq(12,left),4,gold)
  droplet(138,163,-56,68)
  pearl(132,168,-67,5.6,teal)
  return
 }
 const cool=pin==='indigo',red=pin==='begonia',high=pin==='sakura'
 const cx=(pin==='orchid'||pin==='camellia'||high)?-1:1
 const x=high?31:98,y=high?211:pin==='fern'?77:158,z=high?-38:pin==='fern'?-54:-82
 const bloom=red?0xb5271e:cool?0x426d9d:pin==='fern'?0x6aa454:pin==='orchid'?0xd2adcf:pin==='sakura'?0xf6c6d3:white
 const accent=red?0xf3793f:cool?0xa1d5d8:pin==='fern'?0x98b34e:light
 if(pin==='pear'){
  wire([[130,147,-68],[83,199,-72],[43,239,-54],[-30,213,-49],[-132,189,-21]],2,gold)
  b.rod([38,227,8],[-125,210,-4],3,6,0xafd0a1,9)
  gem.ball(-127,210,-4,8,8,7,0xc1e2ad)
  for(let j=0;j<5;j++)flowers(55+15*j,226-j*15,-68,11-j*1.1,white,0xe9dcc0)
  for(let j=0;j<3;j++)droplet(-124-j*8,160-j*10,-51,65+j*18,0xc8d9a4)
 }
 if(pin==='fern'){
  wire([[83,98,40],[123,86,-37],[189,110,-32]],1.6,gold)
  for(let j=0;j<3;j++)spray(117+j*7,91+j,-69,43-j*9,j%2?bloom:accent)
  for(let j=0;j<9;j++){
   const a=j/8
   gem.rod([124+54*a,87+21*a,-32],[122+52*a,98+20*a+7*cos(6*a),-37],4.5,.3,bloom)
   gem.rod([124+54*a,87+21*a,-32],[128+55*a,73+31*a,-37],3.1,.6,accent)
  }
  pearl(123,90,-41,8,gold)
  for(let j=0;j<7;j++){
   const x=136+j*9,y=95+j*5
   b.rod([x,y,-43],[x-2,y+16-j,-47],4,.25,0x62853b,6)
   b.rod([x,y,-43],[x+9,y-8+j,-47],4,.25,0x78944c,6)
  }
  wire([[121,80,-45],[199,130,-39]],1.8,0x78944c)
  b.rod([82,67,6],[175,79,-14],2.5,5.2,0x694226,9)
 }else{
  wire([[cx*54,166,36],[cx*x,y,z+1],[cx*(x+73),y+23,z+27]],[4,3,.3],cool?0x4675aa:gold)
  spray(cx*x,y,z,cx*65,red?0xb83924:light)
  if(!cool)flowers(cx*x,y,z,red?31:24,bloom,accent)
  else {
   const hue=0x4287ac
   wire([[cx*(x+7),y+4,z],[cx*(x+41),y+19,z+18],[cx*(x+77),y+25,z+26]],[2.6,5.8,2.1],hue,8)
   mount(cx*(x+41),y+19,z+18,11)
   gem.ball(cx*(x+69),y+23,z+23,11,6,6,hue,12,7)
   pearl(cx*(x+76),y+26,z+19,3,0xc5e8ef)
  }
  if(!cool){
   for(let j=0;j<4;j++){
    const d=j%2===0?-1:1
    const a=x+(.3+j*.12)*d*55
    const h=y+10+d*8+sin(j*15)*19
    const depth=z+.24*(a-x)
    wire([[cx*x,y,z],[cx*a,h,depth]],1.2,gold)
    flowers(cx*a,h,depth,10-j,bloom,accent)
   }
   droplet(cx*(x+29),y+13,z+5,high?27:66,red?teal:white)
   if(pin==='pear'||pin==='pearl'||pin==='camellia'){
    droplet(cx*(x+41),y+12,z+12,high?48:92)
    for(let j=0;j<7;j++){
     const t=j/6
     pearl(cx*(x-37*t),y+41*t,z+16*t,5,white)
    }
   }
  }
 }
}

