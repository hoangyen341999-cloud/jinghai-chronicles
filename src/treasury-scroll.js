import {bar,fanout,gem,group,ring,series,sides,tau,weave,wire} from './treasury-metal.js'
const {PI,cos,sin}=Math

// Hammered silver foil below translucent enamel. Only gold wire stands
// proud of the joined panels; on the lid every line follows the shell.
function leaf(q,at,m,metal,x,y,angle,h,w,depth=.013){
 const map=(u,v)=>{
  const wide=w*sin(u*PI)**.69
  const reach=h*u,side=wide*(v*2-1)+.19*wide
  return at(x+cos(angle)*reach-sin(angle)*side,y+sin(angle)*reach+cos(angle)*side,depth+.014*sin(u*PI)*sin(v*PI))
 }
 weave(q,m,map,10,4)
 for(const v of [0,1])wire(q,metal,series(11,u=>map(u,v)),.006,false,11)
}
function curl(q,at,metal,x,y,angle,radius,side){
 const path=series(29,f=>{
  const t=angle+f*side*tau*1.21,r=radius*(1-.89*f)
  return at(x+r*cos(t),y+r*sin(t),.019)
 })
 wire(q,metal,path,.012,false,30)
 gem(q,metal,...path.at(-1),.018,.018,.018,8)
}
function pearlwork(q,at,a,jewel,panel,light,diameter){
 // Radial cloisonné petals have a different fill on either side of the ridge.
 const k=diameter*.5
 const map=(t,r,d)=>at(k*r*cos(t),k*r*sin(t),d)
 for(const [r,d,w,metal] of [[.35,.032,.018,a.light],[.41,.027,.009,a.bronze],[.91,.017,.013,a.gold],[1,.019,.01,a.gold]]){
  wire(q,metal,series(62,u=>map(u*tau,r,d)),w,false,62)
 }
 weave(q,panel,(u,v)=>map(u*tau,v,.005),55,8)
 fanout(10,t=>{
  leaf(q,at,light,a.gold,.426*k*cos(t),.426*k*sin(t),t,k*.401,k*.137,.021)
  gem(q,a.light,...map(t,.963,.025),.022,.022,.022,8)
  const s=t+PI/10
  gem(q,jewel,...map(s,.842,.025),.029,.027,.027,9)
 })
 gem(q,a.gold,...at(0,0,.014),.34*k,.039,.34*k,18)
 gem(q,jewel,...at(0,0,.046),.28*k,.096,.28*k,24)
}
export function ornamentLid(hinge,inside,a,jewel,panel,flower,arch){
 const at=(x,y,d=.01)=>arch(.5-y/2.7,x,.962+d)
 pearlwork(hinge,at,a,jewel,panel,flower,.954)
 for(const s of sides){
  // Petal boss on the cylindrical end, above the bail handle.
  const q=group(hinge,s*1.682,.305,.945)
  q.rotation.y=s*PI/2
  for(const r of [.149,.221,.256])ring(q,r<.216?a.light:a.gold,0,0,0,r,.011,34)
  gem(q,jewel,0,0,.007,.084,.084,.031,14)
  fanout(10,t=>{
   const c=cos(t),n=sin(t)
   const b=gem(q,flower,c*.18,n*.18,0,.032,.021,.015,9);b.rotation.z=t
  })
  for(const t of sides){
   const local=(x,y,h)=>at(x*s,y*t,h)
   const rail=[[.077,1.219],[.746,1.219],[.795,1.102],[.988,1.058],[1.016,.9],[1.016,.061]]
   wire(hinge,a.gold,rail.map(([x,y])=>local(x,y,.011)),.013,false,28)
   const run=(x,y,d)=>at(x*s,y*t,d)
   wire(hinge,a.light,[[.05,1.309],[.757,1.309],[.902,1.185],[1.002,1.167]].map(([x,y])=>run(x,y,.017)),.008,false,14)
   curl(hinge,run,a.gold,.636,.719,-1.97,.288,1)
   wire(hinge,a.gold,[[.032,.438],[.244,.531],[.397,.478],[.527,.453]].map(([x,y])=>run(x,y,.02)),.014,false,18)
   leaf(hinge,run,jewel,a.light,.41,.492,1.91,.31,.06)
   leaf(hinge,run,flower,a.gold,.232,.529,1.208,.414,.078)
   leaf(hinge,run,jewel,a.gold,.514,.956,.246,.214,.037)
   leaf(hinge,run,flower,a.light,.869,.633,-1.83,.29,.083)
   const flat=(x,y,h)=>[s*x,t*y,h]
   leaf(inside,flat,flower,a.gold,.754,.499,.414,.299,.074,.024)
   leaf(inside,flat,jewel,a.gold,1.188,.609,.097,.19,.043,.024)
   curl(inside,flat,a.gold,1.363,.216,-2.86,.128,1)
   for(let j=0;j<6;j++){
    const point=flat(1.352-.151*j,.765,.024)
    if(j<2)point[1]*=.87
    gem(inside,a.light,...point,.013,.013,.016,8)
   }
  }
 }
}
export function ornamentBase(base,a,jewel,flower){
 for(const s of sides){
  const at=(x,y,h)=>[x*s,y,h+1.031]
  for(const t of sides){
   const g=(x,y,z)=>at(x,.613+t*y,z)
   leaf(base,g,flower,a.light,.304,.037,.85,.168,.041)
   leaf(base,g,jewel,a.gold,.461,.049,.013,.105,.022)
   leaf(base,g,flower,a.gold,.901,.071,.74,.144,.036)
  }
  gem(base,jewel,...at(.753,.615,.027),.044,.044,.026,10)
  const side=group(base,s*1.665,.602,0)
  side.rotation.y=PI*s/2
  for(const t of sides){
   const map=(x,y,z)=>[t*x,y,z]
   wire(side,a.gold,[[.201,.306],[.579,.306],[.69,.156],[.69,-.156],[.579,-.306],[.201,-.306]].map(([x,y])=>map(x,y,.011)),.016)
   curl(side,map,a.gold,.476,.046,-1.978,.189,1)
   leaf(side,map,jewel,a.light,.338,-.147,-.148,.232,.042)
  }
  ring(side,a.gold,0,-.034,.055,.212,.013,36)
  for(const t of sides){
   const x=s*1.53,z=t*.969
   for(const y of [.371,.827]){
    bar(base,a.bronze,[x,y,z],[s*1.667,y,z],.08,.058,8)
    gem(base,a.light,s*1.664,y,z,.022,.039,.039,9)
   }
   for(let j=0;j<7;j++)gem(base,j%2?a.light:flower,s*1.321,.323+j*.089,1.011*t,.029,.026,.023,8)
  }
 }
}
// Lock pin lifts free first. Its suspended jade drop swings independently.
export function pendant(badge,a,jewel){
 const pivot=group(badge,0,-.318,.153)
 for(const j of [0,1,2]){
  const loop=ring(pivot,j===1?a.bronze:a.gold,0,-.041*j,.002*j,.032,.008,15)
  loop.rotation.y=j===1?1.23:.16
 }
 gem(pivot,jewel,0,-.171,.015,.048,.083,.044,14)
 for(const y of [-.129,-.219])gem(pivot,a.gold,0,y,.019,.043,.017,.043,12)
 return pivot
}
