import * as T from 'three'
import {Batch} from './craft.js'
import {TAU,random} from './atlas.js'
const {sin,cos,PI,pow,max}=Math

// Reuse the head's dye slots. Loose temple hair is independent of the
// coronet so that the feathered wisps can also be worn with the long braid.
export function wuxiaHair(part,stroke,jewel,rings){
 const rng=random(3601)
 const soot=0x191621,jet=0x251e2c,glint=0x514352,gold=0xe9b365,bronze=0x975620,pale=0xffe39a,green=0x136460
 const swept=new Batch(),loose=new Batch()
 function strand(b,points,r,shade,high=0,n=14){
  const path=new T.CubicBezierCurve3(...points.map(p=>new T.Vector3(...p))).getPoints(n).map(p=>p.toArray())
  const width=path.map((_,i)=>.00009+r*pow(sin(PI*(.009+.984*i/n)),.69)*(1-.73*(i/n)**3))
  stroke(b,path,width,shade,5,.67)
  if(high)stroke(b,path.map(([x,y,z],i)=>[x,y,z-width[i]*.73]),width.map(a=>a*.077),high,3)
 }
 for(const side of [-1,1]){
  // A raised hairline swept up to the knot, with a narrow central point.
  for(let j=0;j<=22;j++){
   const u=j/22,x=side*(.003+u*.114),v=side>0?0:.009
   const h=.101+.014*sin(PI*u)-.046*u**3+.006*rng()+.002*cos(2*PI*u+side)
   const d=-.115+.079*u**2
   strand(swept,[
    [x,h,d],[x+side*.016,h+.059,-.168+.103*u**2],
    [x+side*.009,.214-v+.013*u,-.088+.045*u],
    [.015*side+.034*u*side,.248,.042+.01*u]
   ],.012+rng()*.003,j%3?jet:soot)
   if(j%2===0)strand(swept,[
    [x,h+.001,d-.004],[x+side*.013,h+.053,-.177+.112*u**2],
    [x+side*.021,.219-v+.01*u,-.075+.031*u],
    [.012*side+.025*u*side,.248,.042+.01*u]
   ],.0016,0x393342)
  }
  for(let j=0;j<9;j++){
   const u=j/9
   strand(swept,[
    [side*(.109+.013*u),-.036+.029*u,-.041+.037*u],
    [side*(.131+.009*u),.054,-.114+.08*u],
    [side*.158,.179,-.012+.014*u],
    [side*.035,.218,.052+.051*u]
   ],.012,j%3?jet:soot,j%4?0:glint)
  }
  // A few tapered flyaways break up the boundary of the tightly swept knot.
  const fine=random(side>0?21:62)
  // Short, staggered hairs soften the scalloped edge of the larger locks.
  for(let j=0;j<33;j++){
   const u=(j+fine())/35,x=side*(.002+u*.114)
   const h=.097+.014*sin(PI*u)-.046*u**3+.008*fine()
   const d=-.116+.079*u**2
   const k=side*(.007*fine()-.004)
   strand(swept,[
    [x+k,h-.002,d],[x-k,h+.011,d-.007],
    [x+side*.016,h+.017,d-.018],[x+side*.026,h+.031,d]
   ],.00032+.00059*fine(),j%4?jet:soot,0,6)
  }
  for(let j=0;j<12;j++){
   const u=j/11,h=.103+.015*sin(u*PI)-.045*u*u
   const x=side*(.005+u*.101)
   strand(swept,[[x,h-.004*fine(),-.119+.064*u*u],
    [x-side*.018,.164,-.165+.078*u*u],[side*(.028+.12*u),.206,-.139+.116*u],
    [x*.44,.243,.021]],.00037+.00033*fine(),j%4?jet:glint,0,12)
   if(j%2===0)strand(swept,[
    [side*(.092+.006*u),.081,-.072],
    [side*(.096+.018*u),.043,-.081-.022*u],
    [side*(.123-.009*u),.01-.022*u,-.077],
    [side*(.091+.021*u),-.018-.029*fine(),-.083+.031*u]
   ],.00045+.00053*fine(),j%4?jet:soot,0,10)
  }
  // Paired, asymmetric falling locks stop short of the eyes. Separate
  // flyaways reflect the rim light and move independently from the bun.
  const d=side===1?.022:0
  for(let j=0;j<14;j++){
   const u=j/13,k=rng()*.013,w=rng()*.031
   const path=[
    [side*(.028+.043*u),.174-.03*u,-.114+.016*u],
    [side*(.056+.038*u+d),.131,-.177+.029*u],
    [side*(.127+.017*u),.014-.057*u,-.053-.052*u],
    [side*(.091+.039*u+.009*sin(2*j)),k-.109-.083*u+w+d,-.112+.061*u+.013*cos(2*j)]
   ]
   strand(loose,path,.0048+k*.21,j%4?jet:soot,j%3?0:glint)
  }
  for(let j=0;j<8;j++){
   const t=j/7
   const sign=j%2===1?1:-1
   strand(loose,[
    [.033*side,.136,-.097],[(.106+.038*t)*side,.105,-.146],
    [(.13+.028*t)*side,.042-.097*t,-.092],
    [(.094+.039*t+.014*sign)*side,-.099-.083*t,-.126+.076*t]
   ],.00062+.00059*t,j%3?jet:glint)
  }
  for(let j=0;j<5;j++){
   const t=j/5
   strand(loose,[
    [.056*side,.144,-.097],[.047*side,.094,-.18],
    [(.129+t*.015)*side,.03,-.097],[(.097+.031*t)*side,-.084-.083*t,-.113+.04*t]
   ],.00083+t*.001,jet)
  }
 }
 for(let n=0;n<5;n++){
  const u=n/4
  strand(loose,[[.023,.179,-.105],[-.021+.021*u,.094,-.176],[-.079-.009*u,.094,-.124],[-.093-.018*u,-.002-.061*u,-.124+.033*u]],.0011+.0019*rng(),n%2?jet:soot,n===3?glint:0)
 }
 // A finer off-centre lock drifting across the forehead.
 for(let j=0;j<5;j++){
  const u=j/4
  strand(loose,[[.049,.154,-.106],[.036+u*.019,.076,-.157],[.083+.018*u,.118,-.136],[.104-.021*u,.014-.031*u,-.112-.012*u]],.0009+rng()*.0015,jet)
 }
 const brushed=part(swept,'发式 · 束云'),wisps=part(loose,'额发 · 龙须')
 function crown(king){
  const b=new Batch(),r=king?.071:.056,z=.049,h=king?.281:.304
  // Twisted topknot. The jade comb wraps the actual coils of hair.
  b.ball(0,.253,z,r,.066,r,soot,24,12)
  for(let j=0;j<17;j++){
   const p=[]
   for(let i=0;i<=12;i++){
    const t=i/12,a=j*TAU/17-1.22*t,m=r*sin(t*PI)
    p.push([m*sin(a),.251-.065*cos(t*PI),z-m*cos(a)])
   }
   stroke(b,p,.008,j%3?soot:jet,5)
  }
  const w=r+.009
  rings(b,[[.21,w+.006,w+.008,z],[.223,w,w,z],[h-.02,w-.004,w-.004,z],[h-.009,w,w,z]],king?0x303549:green,40)
  for(const [y,k] of [[.217,bronze],[.224,gold],[.23,pale],[h-.018,gold],[h-.013,pale]]){
   rings(b,[[y,w+.004,w+.004,z],[y+.003,w+.004,w+.004,z]],k,40)
  }
  for(let j=0;j<18;j++){
   const a=j/18*TAU
   const path=[0,1,2].map(i=>{
    const f=a+.14*(i%2)
    return [(w+.002)*sin(f),.233+(h-.253)*i/2,z-(w+.002)*cos(f)]
   })
   stroke(b,path,[.002,.003,.0018],gold,4)
  }
  b.rod([-.139,.251,.056],[.139,.259,.041],.001,.004,gold,8)
  for(const d of [-1,1]){
   b.ball(.14*d,.255+.004*d,.048-.007*d,.009,.007,.008,green,8,5)
   b.ball(.148*d,.255+.004*d,.048-.007*d,.003,.004,.004,pale,8,5)
   // Filigree curves down along the hairline and up into a pair of wings.
   for(let i=0;i<3;i++){
    const x=.082-i*.017
    const path=[[0,.207,-.066],[x*.48*d,.213+i*.014,-.049],[x*d,.239+i*.024,-.02],[(x+.019)*d,.271+i*.022,.011]]
    stroke(b,path,[.004,.01,.006,.0006],i===1?bronze:gold,7)
    stroke(b,path.map(([x,y,z])=>[x,y+.002,z-.006]),[.0012,.0016,.0011,.0002],pale,4)
   }
   const path=[[0,.203,-.073],[d*.028,.226,-.06],[d*.032,.258,-.043],[d*.018,.285,-.035],[0,.302,-.018]]
   stroke(b,path,[.003,.006,.003,.004,.0006],gold,6)
   stroke(b,[[0,.212,-.071],[d*.014,.232,-.066],[d*.022,.258,-.047],[0,.281,-.04]],[.003,.004,.003,.001],pale,5)
  }
  jewel(b,0,.222,-.068,.016)
  if(king){
   // Seven overlapping gold leaves, a row of pearl studs and hanging rubies.
   for(let i=-3;i<=3;i++){
    const a=i*.395,peak=.36-.069*Math.abs(i/3)
    const pt=(x,y,r)=>[r*sin(a+x),y,.022-r*cos(a+x)]
    for(const d of [-1,1]){
     const path=[pt(0,.221,.093),pt(d*.201,.26,.093),pt(d*.136,peak-.035,.103),pt(0,peak,.12)]
     stroke(b,path,[.007,.006,.004,.0007],gold,6)
     stroke(b,[path[0],pt(d*.067,.26,.091),path[3]],[.005,.008,.001],i%2?bronze:0xffcd7a,6)
    }
    b.ball(...pt(0,.264,.099),.005,.009,.006,i%2?pale:0x9c1b19,9,6)
   }
   for(const d of [-1,1]){
    const pts=[[0,.168,-.128],[d*.046,.182,-.118],[d*.088,.212,-.068],[d*.11,.256,-.023]]
    stroke(b,pts,[.001,.004,.005,.001],gold,5)
    stroke(b,pts.map(([x,y,z])=>[x,y+.012,z+.01]),[.001,.003,.008,.001],bronze,5)
    for(let j=0;j<3;j++){
     const x=d*(.124+.011*j),h=.158-.021*j
     b.rod([x,.253,.035],[x,h,.019],.001,.001,gold,5)
     b.ball(x,h,.019,.006,.011,.006,0x992422,8,5)
     for(let i=0;i<4;i++)b.ball(x,h+.007+i*.019,.019+i*.003,.003,.004,.003,pale,6,4)
    }
   }
   b.ball(0,.173,-.127,.009,.018,.008,0xbe4228,9,6)
   b.ball(.002,.178,-.135,.002,.006,.002,0xffdcb0,6,4)
  }
  return part(b,king?'冠 · 云龙':'髻 · 鹤羽')
 }
 const simple=crown(false),regal=crown(true)
 const g=new Batch()
 for(let j=0;j<47;j++){
  const u=(j/46-.5)*2,x=.042*u,k=rng()
  strand(g,[[x,-.1+.004*u*u,-.101+.024*u*u],[x*.94,-.122,-.112+.021*u*u],[x*.77,-.136,-.106+.018*u*u],[x*.25,-.193+.029*u*u+.011*k,-.091+.008*u*u]],.004+k*.002,j%3?jet:soot,j%4?0:glint,8)
 }
 const beard=part(g,'胡须 · 剑髯')
 let fan,pin
 function scholar(){
  const f=new Batch(),b=new Batch()
  for(let j=0;j<22;j++){
   const t=j/22
   strand(f,[[-.061+.028*t,.181,-.096],[-.066+.044*t,.063+.064*t,-.191],[.083+.012*t,.109+.019*t,-.151],[.105+.019*t,.004-.025*t,-.082-.022*t]],.006+rng()*.002,j%3?jet:soot,j%2?0:glint)
  }
  for(let j=0;j<8;j++){
   const t=j/8
   strand(f,[[-.041,.16,-.106],[-.056,.037+.035*t,-.173],[.07+.022*t,.105+.012*t,-.161],[.079+.024*t,.012-.047*t,-.111]],.001+rng()*.001,j%3?jet:soot)
  }
  for(const d of [-1,1])for(let j=0;j<13;j++){
   const t=j/13
   strand(f,[[d*.07,.124,-.094],[d*(.11+.04*t),.059,-.141],[d*.146,-.032,-.028-.048*t],[d*(.104+.023*t),-.194+.062*sin(j)-.033*t,-.109+.083*t]],.003+rng()*.004,j%3?jet:soot,j%2?0:glint)
  }
  fan=part(f,'额发 · 拂雪')
  b.rod([.074,.13,-.079],[.15,.225,-.038],.0015,.004,gold,7)
  for(let j=0;j<4;j++){
   const x=.091+j*.013,y=.151+j*.017,z=-.097+j*.011
   const d=j%2?1:-1
   stroke(b,[[x-.016,y-.015,z],[x+.014*d,y+.007,z],[x+.034*d,y+.033,z+.021]],[.002,.01,.0004],j%2?green:0x6ea99d,7)
   stroke(b,[[x-.016,y-.015,z-.004],[x+.011*d,y+.007,z-.008],[x+.034*d,y+.033,z+.021]],.001,gold,4)
  }
  for(let j=0;j<3;j++){
   const x=.144+.01*j,y=.071-.024*j,z=-.041
   b.rod([.15,.225,z],[x,y,z],.0009,.0009,gold,5)
   for(let i=0;i<5;i++)b.ball(x,y+.023*i,z,.003,.003,.003,pale,6,4)
   b.ball(x,y,z,.005,.012,.005,green)
  }
  jewel(b,.12,.182,-.077,.014)
  pin=part(b,'簪 · 竹玉')
 }
 // Build both scholar parts before tinting the shared mesh collection.
 scholar()
 return (f,cover,t=0,run=0)=>{
  simple.visible=!cover&&f.coif===5;regal.visible=!cover&&f.coif===6
  brushed.visible=!cover&&(f.coif>=4||f.fringe>=4)
  fan.visible=!cover&&f.fringe===5
  pin.visible=!cover&&f.pin===4
  beard.visible=f.beard===3
  if(beard.visible){
   beard.position.set(0,-.019*(f.length-50)/50-.008*(f.chin-50)/50,-.006*(f.tip-50)/50)
   beard.scale.x=1+.18*(f.jaw-50)/50
   beard.rotation.x=.022*sin(1.8*t)
  }
  wisps.visible=!cover&&f.fringe===4
  wisps.rotation.z=.012*sin(2.07*t)+.013*run
  wisps.rotation.x=.028*run+.008*sin(1.76*t)
 }
}
