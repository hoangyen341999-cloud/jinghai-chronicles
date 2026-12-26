// The shoulder joint is the origin. The three overlapping shells continue
// around the deltoid. Their ends tuck underneath the front and back facings.
const {PI,cos,sin,abs,max,min}=Math
export function drapery({grid,rect,tuck,wire}){
 function pauldrons(b,m,p,d){
  for(let i=0;i<3;i++){
   const cap=i===0
   const plate=(u,v)=>{
    const angle=(u-.5)*(cap?4.91:4.33),c=cos(angle),s=sin(angle)
    const swell=sin(v*PI),t=cap?.17+.83*sin(1.28*v):.89+.16*v
    const w=(.092-.004*i+.004*swell)*t
    const x=w*c-(cap?.012*(1-v):0)
    const z=(.104-i*.005)*t*s
    const y=(cap?.09:.055-.034*i)-v*(cap?.058:.054)-.035*max(0,c)*t+.009*cos(4*angle+.45*i)*v-.024*v*max(0,-c)
    return [d*x,y,z]
   }
   const uv=(u,v)=>rect(p.shell,.5-.48*cos(2*PI*u),v)
   grid(b,48,10,plate,uv,0xffffff,(u,v)=>.72+.23*v-.13*cos(2*PI*v)+.11*sin(u*PI*9))
   if(cap)grid(b,42,5,(u,v)=>{
    const [x,y,z]=plate(u,0)
    return [x*(1-v)-d*.012*v,y+.006*v,z*(1-v)]
   },uv)
   const rolled=(u,v)=>{
    const [x,y,z]=plate(u,1)
    return [x*(1-.13*v),y-.004*sin(PI*v),z*(1-.13*v)]
   }
   grid(m,44,3,rolled,null,p.cord)
   tuck(m,u=>plate(u,1),p.metal,.0018,52)
   tuck(m,u=>plate(u,.937),p.pearl,.0009,52)
   if(cap)for(const sign of [-1,1]){
    for(const k of [0,1])wire(m,t=>{
     const a=1.54+.51*cos(t*PI*1.41)+.29*t
     const pt=plate(.5+sign*a/4.91,.32+.43*t+.131*sin(7*t+k*.44))
     pt[2]+=sign*.002
     return pt
    },t=>.0004+.0018*sin(PI*t),k?p.metal:p.pearl,19)
   }
  }
 }
 function scales(b,m,p,shoulder){
  // Rows of convex overlapping scales. Sample a single uninterrupted piece
  // of enamel and let the actual edges and raised lips catch the key light.
  for(let j=0;j<6;j++)for(let i=0;i<9;i++){
   const a=.5+(i-4+(j%2)*.5)*.074
   const h=.133+j*.077
   const scale=(u,v)=>{
    const bell=sin(PI*u)
    const [x,y,z]=shoulder(a+(u-.5)*.077,h+v*(.067+.023*bell))
    return [x*1.034,y,z-.004-.008*v-.002*bell]
   }
   grid(b,7,5,scale,(u,v)=>rect(p.hem,.026+.193*u,.04+.143*v),0xffffff,(u,v)=>.36+.63*v+.16*sin(u*PI))
   tuck(m,u=>scale(u,1),p.metal,.00083,8)
  }
 }
 function crossover(b,m,p,shoulder){
  const sea=p.code==='M04'
  if(sea)scales(b,m,p,shoulder)
  // Inner silk rises only along the sides of the throat, leaving a V.
  for(const side of [-1,1]){
   const wrap=(u,v)=>{
    const a=.5+side*(.37-.37*v)
    const [x,y,z]=shoulder(a,.016+.045*v)
    const lift=.006+.016*sin(PI*v)+.012*v
    return [x*(1-.14*u),y+lift*u,z-.003*sin(PI*u)-.006*v]
   }
   grid(b,6,31,wrap,(u,v)=>rect(p.cuff,u,v),0xfff9f4,(u,v)=>.92+.2*sin(PI*u))
   tuck(m,t=>wrap(.971,t),p.pearl,.0011,28)
  }
  for(const sign of [1,-1]){
   const outer=sign===-1
   const stop=outer?.647:.294
   const lap=(u,v)=>{
    const t=v*stop
    const taper=outer?1:min(1,(1-v)*3.1)
    const a=.5+sign*(.288*(1-t/.294)/(1+2.02*t)+(u-.5)*(.106-.028*t)*taper)
    const [x,y,z]=shoulder(a,t)
    const roll=.003*sin(u*PI*3)+.004*sin(PI*u)
    const rollOff=outer?min(1,max(0,(.601-t)*20)):min(1,(1-v)*6.8)
    return [1.026*x,y+.003,z-(.005+(outer?.007:0)+roll+(sea?.008:0)*min(1,7*t))*rollOff]
   }
   grid(b,14,36,lap,(u,v)=>rect(p.cuff,u,v),0xffffff,(u,v)=>.85+.18*sin(PI*u)-.11*cos(4*PI*u))
   for(const edge of [0,1]){
    const turn=(u,v)=>{
     const [x,y,z]=lap(edge,v)
     return [x,y-u*.005,z+.014*u]
    }
    grid(m,2,32,turn,null,p.cord,u=>.75-.28*u)
    tuck(m,v=>lap(edge,v),p.metal,.00135,32)
   }
   tuck(m,v=>lap(.122,v),p.pearl,.0009,32)
   const facing=(u,v)=>{
    const t=.046+v*.601
    const a=.5+sign*(.351-.124*sin(v*1.62)+(u-.5)*.13)
    const [x,y,z]=shoulder(a,t)
    const rollOff=min(1,max(0,(.609-t)*20))
    return [x*(1+.046*rollOff),y+.007*(1-v),z-(.012+.008*sin(PI*u)+.004*sin(PI*u*3+v*3))*rollOff]
   }
   grid(b,14,31,facing,(u,v)=>rect(p.cloth,u,v),0xffffff,u=>.81+.16*sin(PI*u)+.12*sin(3*PI*u))
   for(const edge of [.01,.067])tuck(m,t=>facing(edge,t),edge<.04?p.metal:p.pearl,.00118,32)
  }
 }
 return {pauldrons,crossover,scales}
}
