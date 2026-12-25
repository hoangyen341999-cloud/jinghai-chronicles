// Details are built in joint space. Metal, wood and silk use the existing
// vertex batches so a decorated coat never adds a draw call for each stud.
const {PI,sin,cos,sqrt,min,max,abs}=Math,TAU=2*PI
export function castAccents({wire,ring,tuck,pin,grid,rect,p3}){
 const ivory=0xfff2ce,wood=0x713d27,black=0x261f22
 const bead=(m,pt,r,c)=>m.ball(...pt,r,r,r,c,7,5)
 const dot=(m,[x,y,z],r,c)=>m.ball(x,y,z,r,r,r*.52,c,8,5)
 function collar(b,m,p,shoulder){
  const {cut,metal,pearl,cord,enamel,base,item,armored}=p
  const tang=cut.includes('T'),fur=cut.includes('F'),hood=cut.includes('C')
  const silk=(u,v,h)=>{
   const [x,y,z]=shoulder(u,v)
   return [x*(1+h*3),y+.0012,z-h]
  }
  // One lapel slips beneath the other at the sternum. Fur wraps follow
  // the same curves over the shoulders. All overlays resize with the body.
  const low=tang?.24:armored?.234:fur?.36:.404
  for(const s of [1,-1]){
   const top=s<0
   const stop=top&&!tang&&!armored?(p.wide?.88:.74):low+.047
   const lap=(u,v)=>{
    const t=v*stop,off=t<low?.22*(1-t/low)**1.42:-(t-low)*.49
    const width=(.095+.021*sin(t*5))*(armored?.76:1)
    const x=.5+s*(off+(u-.45)*width)
    const h=.0048+(top?.006:0)+.0026*sin(PI*u)-.003*max(0,1-12*t)
    return silk(x,t,h)
   }
   grid(b,9,23,lap,(u,v)=>rect(p.cuff,u,v),0xffffff,(u,v)=>.98+.11*sin(u*PI)-.055*cos(u*TAU*2))
   for(const edge of [.035,.13,.96])tuck(m,v=>lap(edge,v),edge===.13?pearl:metal,edge===.13?.00065:.0013,21)
   const trim=(u,v)=>{
    const at=.5+s*(.261-.087*sin(v*2.2)+(u-.5)*(p.wide?.118:.082))
    const h=.008+.0037*sin(PI*u)+.002*cos(11*v+3*u)
    return silk(at,.064+v*.896,h)
   }
   if(!armored){
    grid(b,9,24,trim,(u,v)=>rect(p.cloth,.08+.84*u,v),0xffffff,u=>.73+.19*sin(PI*u)+.11*sin(10*u))
    tuck(m,v=>trim(.038,v),metal,.001,23)
    tuck(m,v=>trim(.085,v),cord,.0016,23)
    // Interlocking threadwork follows each front border.
    if(p.wide&&!tang)for(let j=0;j<2;j++)tuck(m,v=>trim(.248+.098*sin(41*v+j*PI),v),j?metal:pearl,.00067,72)
   }
   if(fur){
    // The outer pile folds over the shoulder and tapers toward the
    // breast. Individual tufts inherit the fur cap's irregular crown.
    const chief=p.code==='M02',frost=p.code==='N08'
    const panel=(u,v)=>{
     const c=(u-.5)*(.067+.029*sin(PI*v))*(1-.7*v**3)
     const width=(chief?.111:frost?.141:.105)-.043*v+.018*sin(PI*v)
     const height=.462-(chief?.133:frost?.187:.165)*v-.01*cos(8*u+6*v)
     const depth=.044+(chief?.083:.087)*sin(PI*.61*v)**.72+.013*sin(PI*u)
     return [-s*(width+c),height+.012*sin(PI*u)-.36*c,-depth+.37*c]
    }
    const shades=chief?[0x97877b,0xc0b2aa,0xd6cbc4]:frost?[0xb2a99b,0xe2d3bb,0xe8ddd0]:[0x92786b,0xcab7a0,0xeee0d0]
    grid(m,22,21,panel,null,shades[1],(u,v)=>.71+.115*sin(22*u+12*v)+.17*sin(56*u-33*v))
    for(let j=0;j<19;j++)for(let i=0;i<17;i++){
     const k=sin(i*51.28+j*13.6),g=cos(i*47.38-j*43.35)
     const a=(j+.5+.432*k)/19,c=(i+.5+.43*g)/17
     const tip=(u,v)=>{
      const [x,y,z]=panel(a+.018*k*v,c)
      return [x-s*(.012+.014*g)*v+.0037*(1-v)*(u*2-1),y-v*(.018+.012*k),z-.009*sin(PI*v*.88)-.003*g]
     }
     const col=shades[k>.48?2:g>.36?0:1]
     m.tile(tip(0,0),tip(1,0),tip(.55,1),tip(.42,.9),col)
    }
   }
  }
  if(tang){
   const panel=(u,v)=>{
    const k=.5+(u-.5)*.445
    return silk(k,.265+.66*v+.041*cos(TAU*u),.015+.0026*cos(21*u+v))
   }
   grid(b,31,16,panel,(u,v)=>rect(p.hem,u,v))
   for(const v of [.01,.048,.5,.531,.61])tuck(m,u=>panel(u,v),v===.048?pearl:v===.61?cord:metal,v===.61?.004:.0014,33)
   for(let i=0;i<9;i++)bead(m,panel((i+1)*.1,.573),i===4?.007:.0036,i===4?enamel:pearl)
   const jewel=panel(.5,.558);jewel[2]-=.003
   pin(m,jewel,.012,p)
  }
  if(armored||p.code==='N03'){
   const line=(u,v)=>silk(.5+(u-.5)*.684,.263+.103*v-.038*cos(u*TAU),.016+.003*cos(5*PI*v))
   grid(b,32,6,line,(u,v)=>rect(p.belt,u,v))
   for(const v of [.01,.135,.89,.985])tuck(m,u=>line(u,v),v===.135?pearl:metal,.0015,32)
   for(let j=0;j<12;j++)bead(m,line(.034+.084*j,.5),.0028,metal)
   const gem=line(.5,.5);gem[2]-=.007
   pin(m,gem,.016,p)
   for(let i=0;i<9;i++){
    const a=TAU*i/9
    dot(m,[gem[0]+.019*cos(a),gem[1]+.017*sin(a),gem[2]],.004,metal)
   }
  }
  if(hood||p.code==='N07'){
   // The lifted cape is left close to the back to avoid covering the
   // custom traveling cloak and the clip plane on sleeping characters.
   const span=(u,v)=>{
    const f=sin(u*PI),h=.4+.056*f-.393*v,w=.19+.037*v
    return [w*(2*u-1),h-.012*cos(5*u+v),.093+.037*f+.049*v+.008*cos(47*u+2*v)]
   }
   const hue=p.code==='F06'?0x8d1f25:base
   if(p.code==='F06')grid(m,34,9,span,null,hue,(u,v)=>.61+.3*sin(38*u)+.08*v)
   else grid(b,34,10,span,(u,v)=>rect(p.cloth,.5+.5*cos(PI*3*u),v))
   for(const v of [.936,.977])tuck(m,u=>span(u,v),v<.94?metal:cord,.0016,34)
   const cowl=(u,v)=>{
    const f=sin(u*PI)
    return [(.16+.016*v)*cos(u*PI),.423+.061*f-.082*v-.006*cos(17*u),.028+.124*f+.008*sin(35*u+5*v)]
   }
   grid(b,32,8,cowl,(u,v)=>rect(fur?p.cloth:p.cuff,.5+.5*cos(u*TAU),v))
   tuck(m,u=>cowl(u,1),metal,.0025,32)
  }
  if(['F03','F07','F10','N09','M07','N08','B04','B09'].includes(p.code)){
   const chain=u=>{
    const k=sin(u*PI)
    const [x,y,z]=silk(.5+.195*cos(u*PI),.11+.275*k,.021)
    return [x,y,z-.009*k]
   }
   tuck(m,chain,metal,.0012,32)
   for(let j=0;j<23;j++)bead(m,chain(j/22),j%4?.00185:.0036,j%4?pearl:enamel)
   const [x,y,z]=chain(.5)
   if(item==='orrery')astrolabe(m,[x,y-.038,z-.008],.039,p)
   else pin(m,[x,y,z],.011,p)
  }
  if(p.code==='M02'||p.code==='N07'){
   const swathe=(u,v)=>{
    const a=u*TAU,s=sin(a),c=cos(a),r=.096+.034*v+.004*sin(v*TAU*3+4*u)
    return [r*s,.479-.061*v-.028*cos(a+.4),-(r+.007)*c-.009]
   }
   grid(b,40,13,swathe,(u,v)=>rect(p.cuff,.5+.5*sin(u*TAU),v),0xffffff,(u,v)=>.88+.165*cos(v*PI*5))
   tuck(m,u=>swathe(u,.092),metal,.00148,37)
  }
  if(['F09','M03','M06','N03','B07','N10'].includes(p.code)){
   const strap=(u,v)=>silk(.75-.422*v+(u-.5)*.082,.083+v*.875,.017+.003*sin(u*PI))
   grid(m,7,30,strap,null,p.code==='N03'?0x382425:0x502f22,u=>.84+.18*sin(PI*u))
   for(const u of [.073,.948])tuck(m,v=>strap(u,v),metal,.00105,30)
   for(const v of [.24,.36,.86])tuck(m,u=>strap(u,v),metal,.00245,7)
  }
 }
 function astrolabe(m,at,r,p){
  const [x,y,z]=at
  for(let k=0;k<3;k++)ring(m,x,y,z-k*.001,r*(1-.135*k),k?.00095:.0021,k?p.metal:p.pearl)
  for(let j=0;j<10;j++){
   const a=TAU*j/10
   const spoke=t=>[x+t*r*cos(a),y+t*r*sin(a),z-.003]
   m.rod(spoke(.68),spoke(.91),.00084,.00084,p.metal,4)
   if(j%2===0)bead(m,spoke(.85),.00185,p.pearl)
  }
  tuck(m,t=>[x+.73*r*sin(t*TAU),y+.33*r*cos(t*TAU)+.38*r*sin(t*TAU),z-.004],p.metal,.0015,24)
  m.rod([x-r*.78,y+.83*r,z-.004],[x+r*.67,y-r*.77,z-.004],.00138,.00141,p.pearl,6)
  pin(m,[x,y,z-.004],r*.19,p)
 }
 // Carry long tools behind the shoulder. Weapons still in their scabbards
 // never occupy a hand needed for archery, the horse reins or a salute.
 function back(b,m,p){
  const {code,item,metal,pearl,cord,enamel,base}=p
  const sign=['N04','N11','F10','M06','B02','N02'].includes(code)?-1:1
  const near=p.cut.includes('C')?.223:.18
  const pt=(h,u=0,d=0)=>[sign*(.5*h-.083+.895*u),.87*h+.029-.445*u,near+d]
  const shaft=(a,h,r,s,c,u=0,z=0,n=9)=>m.rod(pt(a,u,z),pt(h,u,z),r,s,c,n)
  const band=(h,r,c=metal,w=.009)=>shaft(h,h+w,r,r,c)
  const braid=(at,l=.12,color=cord)=>{
   const [x,y,z]=at
   for(let j=0;j<9;j++){
    const a=TAU*j/9
    wire(m,t=>[x+.016*sin(t*4)+.013*cos(a)*t,y-t*l+.005*j/9,z+.009*sin(a)*t],
      t=>.0038-.0022*t,j%4?color:metal,9,4)
   }
   bead(m,[x,y-.014,z],.009,metal)
  }
  if(item==='jian'||item==='dao'){
   const isDao=item==='dao',body=code==='M01'||code==='F10'?0xb5d3ca:isDao?black:base
   shaft(-.285,.537,.019,.026,body,0,0,8)
   for(const side of [-1,1])shaft(-.278,.502,.0015,.0018,metal,.018*side,.011)
   for(const h of [-.29,-.278,-.259,.1,.119,.38,.412,.479,.493])band(h,h<0?.022:.0265,h===.38?enamel:metal)
   for(const side of [-1,1]){
    const guard=t=>pt(.52+.015*sin(PI*t)-.021*t,.084*side*t)
    wire(m,guard,t=>.016-.009*t,metal,16,8)
    bead(m,guard(1),.01,enamel)
    tuck(m,t=>pt(.515+.017*sin(PI*t)-.02*t,.084*side*t,.011),pearl,.002,12)
   }
   shaft(.521,.713,.015,.013,isDao?black:cord)
   for(const s of [-1,1]){
    tuck(m,t=>pt(.539+t*.156,.015*sin(t*TAU*7*s),.015*cos(t*TAU*7)),s<0?metal:base,.002,84)
   }
   for(const h of [.527,.541,.692,.702])band(h,.017)
   if(isDao){
    const [x,y,z]=pt(.734)
    ring(m,x,y,z,.026,.006,metal)
   }else{
    shaft(.711,.749,.025,.011,metal)
    bead(m,pt(.746),.012,enamel)
    braid(pt(.713,.023),.147,code==='N11'?0xb85ea7:cord)
   }
  }else if(item==='qiang'||item==='cane'){
   const spear=item==='qiang'
   shaft(-.518,.77,.012,.014,wood)
   for(const h of [-.516,-.491,.487,.505,.675,.717,.744])band(h,.016,h===.505?cord:metal)
   if(spear){
    shaft(.755,.81,.013,.032,black,0,0,5)
    shaft(.81,.996,.032,.0004,0xcbd4df,0,0,5)
    shaft(.766,.966,.007,.0007,metal,0,-.017)
    for(const s of [-1,0,1])braid(pt(.75,.012*s),.154+.026*s,0xbb1918)
   }else{
    wire(m,t=>pt(.759+.062*sin(t*PI),-.055+.055*cos(t*PI)),.016,enamel,18,9)
    bead(m,pt(.757,-.11),.019,metal)
   }
  }else if(item==='hammer'){
   shaft(-.07,.622,.016,.022,wood)
   for(const h of [-.074,-.04,.392,.463,.485,.607])band(h,.022)
   const iron=0x393538,steel=0x797778
   m.rod(pt(.554,-.111),pt(.554,.088),.061,.057,iron,8)
   for(const s of [-1,1]){
    m.rod(pt(.554,s*.062),pt(.554,s*.076),.061,.062,metal,8)
    m.rod(pt(.554,s*.085),pt(.554,s*.127),.062,.069,steel,8)
    m.rod(pt(.554,s*.127),pt(.554,s*.136),.069,.064,0xbdbdb9,8)
   }
   pin(m,pt(.554,0,-.057),.021,p)
   pin(m,pt(.554,0,.057),.021,p)
  }else if(item==='sticks'){
   for(const s of [-1,1]){
    const f=t=>pt(.162+.502*t,s*(.013+.035*t))
    m.rod(f(0),f(1),.009,.007,wood)
    m.rod(f(.76),f(.975),.009,.009,cord)
    m.rod(f(.93),f(.96),.011,.011,metal)
    bead(m,f(1),.018,0x941e23)
   }
  }else if(item==='parasol'){
   shaft(-.253,.825,.011,.012,wood)
   shaft(-.253,-.151,.016,.018,metal)
   const paper=code==='B02'?0xc28542:0xf6b7ad
   const pleat=(u,v)=>{
    const a=u*TAU,r=.014+(.047+.007*cos(a*16))*(1-v)
    return pt(.048+.71*v+.014*sin(a*16)*(1-v),r*cos(a),r*sin(a))
   }
   grid(m,88,7,pleat,null,paper,(u,v)=>.91-.18*cos(u*TAU*16)+.066*sin(v*34+5*u))
   for(let i=0;i<16;i++)tuck(m,v=>pleat(i/16,v),i%2?metal:pearl,.0014,6)
   for(const v of [.042,.072,.386,.412,.903,.946])tuck(m,u=>pleat(u,v),v<.1?pearl:cord,.0031,80)
   band(.751,.02,metal,.047)
   bead(m,pt(.822),.014,cord)
  }else if(item==='pipa'||item==='qin'){
   const pipa=item==='pipa',rosewood=0x572a1b
   const width=t=>pipa?.029+.112*Math.exp(-((t-.292)**2)/.035)*min(1,sqrt(13*t)):.073-.016*sin(PI*t)+.012*cos(13*t)
   const body=(u,v)=>{
    const a=u*TAU,w=width(v),r=pipa?.024+.017*sin(PI*v):.023
    return pt(-.155+v*.96,w*sin(a),.031+r*cos(a))
   }
   grid(m,28,43,body,null,rosewood,(u,v)=>.9+.13*sin(v*24+5*u))
   const board=(u,v)=>pt(-.155+v*.96,(u*2-1)*width(v),.057+(pipa?.017*sin(PI*v):0))
   grid(m,16,43,board,null,pipa?0xd49452:0x482626,(u,v)=>.93+.05*cos(u*41+v))
   for(const u of [0,1])tuck(m,v=>board(u,v),metal,.003,42)
   for(const v of [0,.17,.936,.99]){
    tuck(m,u=>board(u,v),v===0||v>.95?metal:wood,.0085,9)
    if(v===0||v>.98)grid(m,28,2,(u,r)=>p3(body(u,v),pt(-.155+v*.96,0,.031),r),null,rosewood)
   }
   for(let i=0;i<(pipa?4:7);i++){
    const off=(i-(pipa?1.5:3))*(pipa?.01:.011)
    tuck(m,t=>pt(.012+.73*t,off,pipa?.083:.067),pearl,.001,12)
    if(pipa){
     const h=.682+.041*(i>>1),s=i%2?1:-1
     m.rod(pt(h),pt(h,s*.082),.007,.016,wood)
     bead(m,pt(h,s*.082),.011,metal)
    }
   }
   if(pipa){
    for(let j=0;j<16;j++)tuck(m,u=>board(.16+.68*u,.37+.032*j),wood,.0035,4)
    for(const s of [-1,1])tuck(m,t=>board(.5+s*(.256+.041*cos(t*TAU)),.235+.071*t),black,.005,16)
   }else for(let j=0;j<13;j++)bead(m,board(.091,.11+.064*j),.004,ivory)
   braid(pt(.805),.132)
  }else if(item==='mail'||item==='scroll'){
   const long=item==='mail'
   for(const s of long?[-1,1]:[1]){
    const h=s<0?.614:.673
    shaft(.048,h,.043,.043,0xd3bb87,.041*s)
    shaft(h-.034,h+.014,.039,.039,ivory,.041*s)
    shaft(.038,h+.046,.017,.017,wood,.041*s)
    for(const v of [.06,.093,.423,.447,h-.031,h-.014])shaft(v,v+.011,.044,.044,v===.447?metal:cord,.041*s)
    bead(m,pt(h+.047,.041*s),.019,enamel)
   }
  }
 }

 function charm(b,m,p){
  const {item,metal,pearl,enamel,cord,code}=p
  const x=p.female?-.11:.112,y=-.087,z=-.164
  const pt=(u=0,v=0,w=0)=>[x+u,y+v,z+w]
  const light=0xffd464
  const suspend=(at=.048)=>{
   tuck(m,t=>[x-.017*cos(t*TAU),.023+t*(y+at-.023),-.117-.042*t],cord,.0036,17)
   ring(m,x,y+at+.004,z,.01,.002,metal)
   pin(m,[x,.014,-.106],.012,p)
  }
  if(code==='B10'){
   // The maths aide carries the same wood-framed abacus on his sash.
   const frame=0x52281f
   suspend(.062)
   for(const v of [-.053,.019,.053])m.cub(x,y+v,z,.188,.008,.017,frame)
   for(const a of [-1,1])m.cub(x+a*.09,y,z,.009,.105,.017,frame)
   for(let i=0;i<11;i++){
    const u=(i-5)*.015
    m.rod(pt(u,-.05),pt(u,.051),.0015,.0015,metal)
    for(const h of [.043,-.041,-.028,-.015,-.002])m.ball(...pt(u,h),.007,.005,.007,i%2?0x643420:0x42281c,8,4)
   }
   for(const s of [-1,1])for(const t of [-1,1])dot(m,pt(s*.089,t*.052,-.009),.003,metal)
   return
  }
  if(code==='B02'){
   // Lacquered clappers linked by a red cord.
   suspend(.052)
   for(let j=-2;j<=2;j++){
    const a=pt(.004*j,.05,.004*j),B=pt(.026*j,-.113+.006*abs(j),-.017+.007*j)
    m.rod(a,B,.009,.016,j%2?0x8d3e29:0x5e281b,5)
    bead(m,a,.0085,cord)
   }
   return
  }
  if(code==='M06'||code==='B07'){
   suspend(.061)
   for(let i=0;i<3;i++)tuck(m,t=>pt(.051*cos(TAU*t)+.013*i,.083*sin(TAU*t)-.024-.005*i,-.009*i),0x3c251b,.006,31)
   ring(m,x+.017,y-.116,z-.015,.0175,.0032,metal)
   if(code==='B07'){
    const edge=[-x,.028,-.108]
    const end=[-x-.033,-.212,-.184]
    m.rod(edge,end,.019,.019,0xe2c089,12)
    m.rod(p3(edge,end,.24),p3(edge,end,.29),.02,.02,cord)
    m.rod(p3(edge,end,.32),p3(edge,end,.34),.02,.02,metal)
   }
   return
  }
  if(item==='mirror'||item==='sticks'){
   const mirror=item==='mirror',r=mirror?.065:.071
   suspend(r)
   if(mirror){
    m.rod(pt(0,-.038),pt(0,-.177),.012,.01,wood)
    for(const h of [-.071,-.096,-.165])m.rod(pt(0,h),pt(0,h-.009),.013,.013,metal)
    dot(m,pt(),r,0x986435)
    dot(m,pt(0,0,-.019),r*.863,0x446b66)
    astrolabe(m,pt(0,0,-.052),r*.91,p)
   }else{
    m.rod(pt(0,0,.035),pt(0,0,-.053),r,r,0xa42c22,24)
    m.rod(pt(0,0,-.052),pt(0,0,-.055),r*.91,r*.91,ivory,24)
    for(const dz of [.034,-.051,-.057])ring(m,x,y,z+dz,r,.0031,dz<-.052?wood:metal)
    for(let i=0;i<17;i++)bead(m,pt(.065*sin(i*TAU/17),.065*cos(i*TAU/17),-.056),.0035,metal)
    for(let j=0;j<2;j++)tuck(m,t=>pt(.042*sin(t*TAU*1.5+j*PI)*t,.042*cos(t*TAU*1.5+j*PI)*t,-.058),0xb02c1f,.0021,30)
   }
  }else if(item==='lantern'){
   const festival=code==='B12'||code==='B11'
   suspend(.062)
   const skin=(u,v)=>{
    const a=u*TAU,r=.038+.017*sin(PI*v)+.002*cos(14*a)
    return pt(r*sin(a),.062-.125*v,r*cos(a))
   }
   grid(m,42,11,skin,null,festival?0xd93619:light,(u,v)=>.64+.47*sin(PI*v)-.09*cos(14*u*TAU))
   for(let j=0;j<14;j++)tuck(m,t=>skin(j/14,t),metal,.0019,11)
   for(const s of [-1,1]){
    m.rod(pt(0,s*.06),pt(0,s*.074),.042,.035,wood,14)
    m.rod(pt(0,s*.065),pt(0,s*.07),.043,.043,metal,14)
   }
   m.rod(pt(0,-.075),pt(0,-.165),.007,.013,cord)
   bead(m,pt(0,-.095),.012,metal)
   pin(m,pt(0,0,-.057),.017,p)
  }else if(item==='stones'||code==='N15'){
   suspend(.061)
   m.cub(x,y,z,.126,.126,.028,wood)
   m.cub(x,y,z-.014,.116,.116,.006,0xd49d58)
   for(let i=-3;i<=3;i++){
    const k=i*.016
    m.rod(pt(k,-.05,-.018),pt(k,.05,-.018),.00065,.00065,black,4)
    m.rod(pt(-.05,k,-.018),pt(.05,k,-.018),.00065,.00065,black,4)
   }
   const moves=code==='N13'?[[0,0],[1,1],[0,1],[-1,-1],[0,-1]]:code==='N14'?[[1,-1],[0,1],[1,0],[-1,1],[1,1],[1,2],[1,-2]]:[[0,0],[-1,-2],[1,1],[1,-1],[-1,-1],[2,0],[-2,-2],[0,1],[2,2]]
   moves.forEach(([u,v],i)=>dot(m,pt(.016*u,.016*v,-.02),.0078,i%2?black:ivory))
   for(const s of [-1,1])for(const d of [-1,1])bead(m,pt(s*.055,d*.055,-.018),.003,metal)
  }else if(['flute','brush','horn'].includes(item)){
   const horn=item==='horn',brush=item==='brush',tone=horn?metal:brush?wood:0xbf8147
   const stick=t=>pt(-.026+.067*t,.122-.364*t,.036-.086*t)
   suspend(.064)
   m.rod(stick(.03),stick(.96),.013,.012,tone,12)
   for(const t of [.044,.075,.224,.277,.85,.914])m.rod(stick(t),stick(t+.018),.014,.014,t<.3?cord:metal,12)
   if(horn){
    wire(m,t=>stick(.62+t*.39),t=>.013+.037*t**3,metal,16,14)
    m.rod(stick(1),stick(1.015),.05,.051,pearl,16)
    m.rod(stick(1.014),stick(1.018),.044,.044,0x4c331c,16)
    wire(m,t=>pt(.033+.056*sin(t*PI),.04-.217*t,.011-.042*t),.006,metal,16,7)
   }else if(brush){
    wire(m,t=>stick(.96+.23*t),t=>.012+.008*sin(t*PI)-.011*t,ivory,14,10)
    m.rod(stick(1.117),stick(1.19),.011,.001,black)
   }else{
    for(let j=0;j<7;j++){
     const at=stick(.379+.058*j)
     at[2]-=.012
     dot(m,at,.0049,black)
    }
   }
  }else if(item==='pouch'||item==='tea'){
   suspend(.057)
   const tea=item==='tea'
   m.ball(x,y,z,.052,.052,.045,tea?0x70968a:0xc4ae82,15,9)
   if(tea){
    m.rod(pt(0,.036),pt(0,.055),.044,.018,metal,14)
    bead(m,pt(0,.059),.009,enamel)
    ring(m,x+.053,y,z,.028,.0055,metal)
    wire(m,t=>pt(-.035-.058*t,-.012+.066*t*t),t=>.018-.01*t,enamel,14,8)
   }else{
    m.rod(pt(0,.03),pt(0,.071),.022,.033,ivory,10)
    m.rod(pt(0,.035),pt(0,.048),.028,.028,cord,10)
    for(let j=0;j<8;j++){
     const a=TAU*j/8
     tuck(m,t=>pt(.05*sin(a)*sin(t*PI),.054*cos(t*PI),.044*cos(a)*sin(t*PI)),metal,.0015,16)
    }
    pin(m,pt(0,0,-.048),.017,p)
   }
  }else if(item==='yan'){
   suspend(.017)
   m.ball(x,y,z,.016,.039,.014,metal)
   bead(m,pt(0,.031),.016,metal)
   for(const s of [-1,1]){
    dot(m,pt(.009*s,.033,-.012),.004,enamel)
    m.rod(pt(0,-.027),pt(.036*s,-.082),.009,.001,metal,5)
    for(let j=0;j<6;j++){
     const wing=t=>pt(s*(.005+(.091-.009*j)*t),.023-.008*j+(.047-.011*j)*t*t,-.01*sin(t*PI))
     wire(m,wing,t=>.0068*(1-.97*t**3),j%2?metal:pearl,12,5)
    }
   }
  }else if(['wildflower','leaves','brooch','pearl','seal'].includes(item)){
   suspend(.036)
   const seal=item==='seal',shell=item==='pearl'
   if(seal){
    m.cub(x,y,z,.076,.097,.019,metal)
    m.cub(x,y,z-.012,.063,.086,.012,black)
    for(const s of [-1,1])for(let i=0;i<3;i++)tuck(m,t=>pt(.029*s*t,.032-i*.031-.012*sin(t*PI),-.022),metal,.003,11)
   }else if(shell){
    bead(m,pt(),.041,0x9edbd4)
    ring(m,x,y,z,.047,.004,metal)
    dot(m,pt(.017,.02,-.033),.009,ivory)
   }else{
    for(let j=0;j<8;j++){
     const a=j*PI/4
     const blossom=(u,v)=>{
      const r=.008+.051*u
      return pt(r*sin(a)+.015*cos(a)*sin(PI*u)*(v*2-1),r*cos(a)-.015*sin(a)*sin(PI*u)*(v*2-1),-.015*cos(PI*v)-.026*sin(PI*u))
     }
     grid(m,8,4,blossom,null,item==='wildflower'?ivory:enamel)
     tuck(m,t=>blossom(t,.58),metal,.0015,8)
    }
    pin(m,pt(0,0,-.023),.019,p)
   }
  }
 }

 return {collar,back,charm}
}

