import {octants,minerals} from './compass.js'
import {records} from './curriculum-rules.js'
export function dialMarks(state){
 return octants.map(q=>q.aux?[state.found['garden/'+q.id]?3:0]:records(state.modes[q.id]).map(a=>a.stars))
}
export function dialScore(marks){
 const line=[0,2,4,3,5,7,9,5]
 return marks.map((m,i)=>{
  const count=m.filter(Boolean).length
  return {i,pitch:line[i],count,full:count===m.length,stars:m.reduce((a,b)=>a+b,0)}
 })
}
const tau=2*Math.PI
// The map engraving and the marble inlay share a single north-facing design.
export function dial(g,x,y,r,fine=false,marks=null){
 g.save();g.translate(x,y);g.scale(r/500,r/500)
 const gold='#e9c37c',ivory='#ffefc8',dark='#102d38'
 function circle(radius,fill,stroke,width=1,u=0,v=0){
  g.beginPath();g.arc(u,v,radius,0,tau)
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
 }
 function ink(...colors){
  const a=g.createLinearGradient(-205,-205,205,205)
  colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v))
  return a
 }
 circle(499,ink('#123744','#175258','#092435'),gold,4)
 circle(477,null,'#e5c685',3)
 const fish=fine?219:223,night=ink('#203c50','#102937','#215258'),sun=ink('#e5bd74','#fff4d6','#e8c784')
 circle(fish+15,dark,gold,4)
 circle(fish,night)
 g.save();g.rotate(Math.PI/4);g.beginPath();g.arc(0,0,fish,-Math.PI*.5,Math.PI*.5)
 g.arc(0,fish*.5,fish*.5,Math.PI*.5,-Math.PI*.5,true);g.arc(0,-fish*.5,fish*.5,Math.PI*.5,-Math.PI*.5)
 g.fillStyle=sun;g.fill()
 for(const t of [-1,1]){
  circle(41,t===1?sun:night,gold,4,0,t*fish/2)
  circle(32,null,t===1?'#b27939':'#719c93',2,0,t*fish/2)
 }
 g.restore();circle(fish,null,gold,3)
 for(const q of octants){
  g.save();g.rotate(q.angle)
  g.beginPath();g.arc(0,0,465,-Math.PI/2-.372,-Math.PI/2+.372)
  g.arc(0,0,256,-Math.PI/2+.372,-Math.PI/2-.372,true);g.closePath()
  g.fillStyle=q.polarity==='阳'?'#39978744':'#050b2644';g.fill()
  g.lineWidth=fine?2:5;g.strokeStyle='#e2c380aa';g.stroke()
  const sz=fine?156:174,dy=fine?32:41
  for(let j=0;j<3;j++){
   const yy=-306-dy*j
   const slices=q.yao[j]==='1'?[[0,sz]]:[[-sz*.302,sz*.396],[sz*.302,sz*.396]]
   for(const [mid,width] of slices){
    g.fillStyle='#061c26';g.fillRect(mid-width/2,yy+3,width,dy*.68)
    g.fillStyle=minerals[q.element];g.fillRect(mid-width/2,yy,width,dy*.63)
    g.fillStyle='#fff7dba6';g.fillRect(mid-width/2,yy,width,2.5)
   }
  }
  if(fine){
   const values=marks?.[octants.indexOf(q)]||[]
   values.forEach((v,i)=>{
    const u=(i-(values.length-1)/2)*18
    g.save();g.translate(0,0);g.rotate(u/270)
    if(v){g.shadowColor='#ffb338';g.shadowBlur=12}
    circle(q.aux?9:5.15,v?[null,'#e99442','#ffe9a2','#c7fff7'][v]:'#0b202e',v?'#fff7c4':'#c39962',1.8,0,-272)
    g.restore()
   })
   g.font='bold 55px "Songti SC",serif';g.textAlign='center';g.textBaseline='middle'
   g.fillStyle=ivory;g.fillText(q.gua+' '+q.art,0,-420)
   g.fillStyle=gold
   for(const k of [-1,1]){g.save();g.translate(k*120,-418);g.rotate(Math.PI/4);g.fillRect(-6,-6,12,12);g.restore()}
  }
  g.restore()
 }
 if(fine){
  for(let n=0;n<240;n++){
   g.rotate(tau/240);g.fillStyle=n%5?'#c69e5f':'#ffe7ab';g.fillRect(-1.6,480,3.2,n%5?8:15)
   if(n%3===0)circle(2.5,gold,null,0,0,247)
  }
  // Thin mineral veins, clipped to the inlaid stone.
  g.beginPath();g.arc(0,0,496,0,tau);g.clip()
  for(let j=-42;j<42;j++){
   g.beginPath()
   for(let i=-500;i<=500;i+=4)g.lineTo(i,j*16+.45*i+12*Math.sin(i*.011+j*.56)+3*Math.cos(j*.86-i*.062)+Math.sin(i*3.2))
   g.strokeStyle=j%3?'#faf2c60c':'#09273412';g.lineWidth=1+j*j%3;g.stroke()
  }
 }
 g.restore()
}

// The concealed plaza carries a tide-and-flower inlay until its eighth light.
export function bud(ctx,x,y,r,count){
 ctx.save();ctx.translate(x,y);ctx.scale(r/500,r/500)
 const fill=ctx.createRadialGradient(0,-60,20,0,0,500)
 fill.addColorStop(0,'#357e79');fill.addColorStop(.68,'#154251');fill.addColorStop(1,'#102d40')
 const ring=(u,v,n,color,w=2,bg='')=>{
  ctx.beginPath();ctx.arc(u,v,n,0,tau)
  if(bg){ctx.fillStyle=bg;ctx.fill()}
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()
 }
 ring(0,0,498,'#e7c181',4,fill)
 for(const n of [463,474,347,355])ring(0,0,n,'#ebd5a3',2.5)
 for(let j=0;j<36;j++){
  ctx.rotate(tau/36);ctx.beginPath();ctx.moveTo(0,-371)
  ctx.quadraticCurveTo(48,-421,0,-453);ctx.quadraticCurveTo(-23,-422,0,-371)
  ctx.strokeStyle='#dbbb7999';ctx.lineWidth=2.4;ctx.stroke()
  ring(0,-405,4,'#fce0a0',3,'#dfc18c')
 }
 for(let k=0;k<2;k++){
  for(let j=0;j<11;j++){
   ctx.rotate(tau/11)
   ctx.beginPath();ctx.moveTo(0,-36);ctx.bezierCurveTo(-117,-94,-92,-221,0,-315)
   ctx.bezierCurveTo(92,-221,117,-94,0,-36)
   ctx.fillStyle=k?'#37817b':'#4caba56e';ctx.fill()
   ctx.strokeStyle='#facf83';ctx.lineWidth=4;ctx.stroke()
   ctx.beginPath();ctx.moveTo(0,-30);ctx.quadraticCurveTo(-36,-149,0,-280);ctx.stroke()
  }
  ctx.rotate(Math.PI/11);ctx.scale(.73,.73)
 }
 ring(0,0,103,'#e8c689',7,'#1d5057')
 ring(0,0,88,'#efdaa9',3,'#bd934f')
 ring(0,0,70,'#eac080',6,'#ffedb6')
 ctx.restore()
 ctx.save();ctx.translate(x,y);ctx.scale(r/500,r/500)
 for(let i=0;i<8;i++){
  ctx.rotate(tau/8);ctx.shadowColor='#ffd477';ctx.shadowBlur=i<count?18:0
  ring(0,-351,15,'#ffdd94',4,i<count?'#fff5bc':'#123343')
 }
 ctx.restore()
}
