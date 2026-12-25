import {sides,mirror,jade,ink,gold,brass,flax,surface,palette,smooth} from './zodiac-forms.js'
import {TAU,mix} from './atlas.js'
const {sin,cos,max,pow,PI}=Math
const shell=0xffc3ac
// Each ear is a rounded shell with a deeply scooped concha and a thick fur rim.
// Position its base in head space and grow the tip along the local auricle axis.
function auricle(i,kit,s,shape,config){
 const {tone,tip,cream}=shape
 const [x,y,z,dx,dy,dz,w,taper=0,hue=tone,inner=shell,lining=cream,black=0]=config
 const {b,metal,trim,hair}=kit
 const len=Math.hypot(dx,dy),c=dy/len,a=dx/len
 const place=(t,k,h)=>[(x+dx*t+c*k)*s,y+dy*t-a*k,z+dz*t-h+.014*sin(5*t)]
 function width(t){return w*pow(max(.00001,sin(PI*t)),taper>.25?.884:.56)*(1-taper*(t-.25))}
 const fur=palette(hue,hue,black||tip),pink=palette(0x7c403a,inner,lining)
 surface(b,25,40,(angle,t)=>{
  const k=sin(angle),p=cos(angle),r=width(t)
  const hollow=smooth((t-.125)*6)*smooth((.942-t)*6)*smooth((p-.446)*4)
  const h=r*(p*.50-.57*hollow*(1-k*k))
  return [...place(t,k*r,h),fur(.18+t*.686).lerp(pink(t*.77),hollow),.79+.19*p]
 })
 for(const sign of sides){
  const path=[]
  for(let j=0;j<=7;j++){
   const t=.13+.783*j/7,r=width(t)
   path.push([...place(t,sign*r*.893,.202*r),.001+.044*sin(j/7*PI)*w/.3])
  }
  hair(path,[hue,lining,hue,black||tip],7,2)
 }
 // A turned fold and a small lock at the entrance of the ear.
 const fold=sign=>[.19,.25,.3,.42,.5].map((t,j)=>{
  const r=width(t),k=sign*r*(.71-.14*j)
  return [...place(t,k,.205*r),[.015,.051,.052,.021,.002][j]*w/.3]
 })
 if(![0,16].includes(i))hair(fold(-1),[hue,lining,lining],7,3)
 if(s===1&&[0,3,8,12,13,15].includes(i)){
  const x=.38,r=width(x),anchor=place(x,r*.88,.28*r)
  const u=anchor[0],v=anchor[1],w=anchor[2]
  const loop=[]
  for(let j=0;j<=14;j++){
   const q=TAU*j/14
   loop.push([u+.057*sin(q),v-.046+.06*cos(q),w-.02,.009])
  }
  trim(loop,gold,5,1)
  metal.ball(u,v,w,.031,.032,.036,gold)
  metal.ball(u,v-.132,w-.03,.034,.053,.024,jade,10,7)
  metal.ball(u,v-.183,w-.03,.018,.018,.018,gold)
 }
}
export function pinnae(i,kit,head){
 const {tone,tip,cream}=head
 const config=[
  [.47,.4,.065,.61,.97,.07,.431,0,tone,0xf4a1a0,0xffe0c9],
  [.56,.27,.016,.867,-.166,.26,.251,.23],
  [.59,.424,.073,.492,.733,.13,.324,.14,ink,0xffbf92,flax,ink],
  [.317,.513,.056,.211,1.515,.19,.227,.09,0xeecebd,0xff9392,shell,0xf2ece6],
  [.57,.401,.061,.813,.63,.492,.24,.61,0x1a6b71,0x6ce7c8,0xfad273],
  null,
  [.388,.596,.093,.155,.96,.159,.193,.3,tip,0xe6ae88,0xde8e6a],
  [.51,.174,.065,.85,-.198,.174,.192,.33],
  [.707,.032,.01,.674,.113,.013,.316,.08,tone,0xe7927a,0xffc7a6],
  null,
  [.47,.423,.023,.633,.796,.012,.362,.342,tone,0x804130,0xffd19a,tip],
  [.528,.476,.013,.622,.672,.027,.305,.39,0xe89483,0xd67366,0xf2b293],
  [.497,.393,.065,.531,.956,.263,.308,.614,0x6e707c,0xd77476,0xebc9b8],
  [.504,.377,.08,.506,1.113,.261,.312,.704,0xc6654a,0xf19577,0xffddcb,0x742c31],
  [.5,.477,.061,.512,1.04,.127,.303,.62,0x333344,0x8b6663,0xc4bcb0,0x252530],
  [.465,.32,-.05,.832,.62,.191,.256,.344,tone,0xc4765e,0xffd8af],
  [.49,.404,.195,.58,.721,.055,.348,.02,ink,0x433542,0x2a2230,ink]
 ][i]
 if(config)for(const s of sides){
  const [x0,y0,,dx,dy]=config
  const weight=(x,y)=>smooth(((s*x-x0)*dx+(y-y0)*dy)/(dx*dx+dy*dy)-.19)
  kit.joint(s,weight,()=>auricle(i,kit,s,head,config))
 }
}
// Pearled Tibetan horn rings, branching antlers and the cock's carmine comb.
export function crown(i,kit,shape){
 const {hair,trim,b,metal}=kit
 const {tone,tip,cream}=shape
 const goldtip=[0x75371f,0xba6f36,0xf3b659,0xffefad]
 const horn=(s,p,c=goldtip,n=14,sub=6)=>trim(mirror(p,s),c,n,sub,1,.35)
 for(const s of sides){
  if(i===1){
   horn(s,[[.497,.584,0,.247],[.849,.728,.043,.208],[1.128,.871,.106,.147],[1.302,1.104,.172,.093],[1.353,1.42,.152,.046],[1.28,1.641,.05,.002]],[0x4a3132,0xba8661,0xfde0a9,0xfff0cb],18)
   for(let j=0;j<3;j++)horn(s,[[.814+.061*j,.722+.025*j,.029,.238-j*.01],[.846+.061*j,.735+.025*j,.04,.24-j*.01]],j===1?jade:gold,18,2)
  }
  if(i===15||i===4){
   const p=i===15?1:.833
   const fork=([x,y,z,r])=>[x,(y-.55)*p+.55,z,r]
   const c=i===15?[0x7a402f,0xb57545,0xf3c276,0xffedd2]:goldtip
   horn(s,[[.345,.607,0,.159],[.431,1.00,.102,.108],[.65,1.22,.175,.092],[.77,1.58,.262,.083],[.99,1.81,.34,.059],[1.08,2.076,.44,.003]].map(fork),c)
   horn(s,[[.634,1.23,.167,.084],[.557,1.501,.129,.076],[.35,1.72,.069,.045],[.333,1.93,.042,.002]].map(fork),c)
   horn(s,[[.757,1.527,.253,.081],[1.067,1.58,.268,.056],[1.302,1.77,.232,.001]].map(fork),c)
   horn(s,[[.418,.927,.102,.106],[.305,1.156,-.036,.067],[.301,1.342,-.08,.004]].map(fork),c)
   for(let j=0;j<2;j++)horn(s,[[.374+.021*j,.819+.053*j,.057,.165-j*.015],[.383+.02*j,.846+.053*j,.062,.16-j*.015]],gold,18,2)
  }
  if(i===7){
   const p=[]
   for(let j=0;j<34;j++){
    const f=j/33,r=.544*(1-f*.62),a=f*PI*1.86-PI*.47
    const x=.899+r*sin(a),y=.574+r*cos(a),z=.066-.466*f
    p.push([x,y,z,.229*(1-f**1.41)+.004])
   }
   horn(s,p,[0x5a3632,0x9b5c43,0xc98c4b,0xfbd182],16,2)
   for(let j=4;j<30;j+=2){
    const [x,y,z,r]=p[j],[X,Y,Z]=p[j+1]
    horn(s,[[x,y,z,r+.016],[mix(x,X,.4),mix(y,Y,.4),mix(z,Z,.4),r+.012]],j===12||j===14?gold:0x935631,12,2)
   }
  }
  if(i===5){
   for(let r=0;r<4;r++){
    const h=.741-.27*r
    hair(mirror([[.37,h,.25,.147],[.79,h-.12,.346,.213],[1.17,h-.32,.47,.134],[1.265-r*.036,h-.657,.652,.001]],s),[0x2a826d,0x226164,0x1b4046],12,5,.674)
    trim(mirror([[.665,h-.024,.113,.023],[.841,h-.042,.133,.032],[1.12,h-.242,.327,.014],[1.253-r*.036,h-.568,.553,.001]],s),[brass,gold],8,4)
   }
  }
  if(i===6||i===4){
   const coats=i===6?[tip,0x362332,0x1e192b]:[0x174262,0x0e646f,0x4adbc6]
   for(let j=0;j<6;j++){
    const x=j*.09,h=.95-.021*j*j
    hair(mirror([[x,h-.12,-.16,.131],[x+.059,h+.21,-.093,.138],[x+.091,h+.227,.337,.161],[x+.15,h+.112,.79,.112],[x+.11,h-.323,1.21,.001]],s),coats,12,5,1,1)
   }
  }
 }
 if(i===6){
  for(let j=0;j<9;j++){
   const x=j*.068-.273
   hair([[x,.982,.049,.056],[x+.09,1.168,-.308,.093],[x+.16,.91,-.671,.13],[x+.23,.58,-.853,.051],[x+.124,.362+.24*sin(j*.613),-1.01,.001]],[tip,0x241c26,0x44262b],10,4,.5,.77)
  }
 }
 if(i===9){
  for(let j=0;j<5;j++){
   const z=-.496+j*.276,h=.604+.256*sin(j*.83),x=.114*(j-2)
   hair([[0,.585,z,.161],[x*.48,.953,z+.066,.19],[x*.98,.51+h,z+.211,.128],[x*1.27,.678+h,z+.307,.014]],[0x972133,0xea3b33,0xd8352d],14,5,.81)
  }
  for(const s of sides)hair(mirror([[.069,-.37,-.891,.102],[.113,-.684,-.93,.141],[.174,-.92,-.854,.123],[.136,-1.064,-.773,.013]],s),[0xc1292f,0xe5402d,0xa41c29],12,5)
 }
 if(i===7){
  for(let j=0;j<12;j++){
   const x=(j-5.5)*.082
   b.ball(x,.886-.41*x*x+.054*sin(j*1.781),-.316-.173*cos(j),.162,.189,.182,cream,13,8)
  }
 }
}
