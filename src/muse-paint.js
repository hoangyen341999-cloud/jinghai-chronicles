import {halo,diamond,type,stroke,dot,ring} from './muse-stage.js'
import {clamp} from './muse-sound.js'
import {melodyStart,maskFor,drumLeft,drumRight} from './muse-orchestra.js'
import {keys,names} from './muse-score.js'
const {abs,min,max,floor,sin,PI}=Math,tau=PI*2
export const inks=['#ffdc85','#74eed9','#ff9cac','#ccb0ff','#ff9a68']
export function grid(view,page,length){
 const columns=length
 const left=view.compact?.116:.102,right=.963,width=(right-left)/columns
 return {
  fraction(j){return left+(j+.5)*width},
  pick(u){return u<left||u>=right?-1:page*length+floor((u-left)/width)},
  edge:left,width,columns
 }
}
export function drawScore(stage,race,t,accent){
 const {w,h,c,gap,point}=stage,{sheet,pos}=race
 const width=Math.min(1.1,max(.76,w/960))
 const u=w<520?.219:.198,visible=clamp(8.5*sheet.unit,1.83,3.41)
 const top=point(6,u),bottom=point(0,u)
 const front=sheet.notes[pos]
 const v=clamp((t-sheet.lead)/sheet.unit*-.5,0,2)
 const breathe=sin(t*(PI/sheet.unit)-PI/2)*.5+.5
 c.save()
 // The judgement band occupies the real timing window.
 const a=sheet.tight/visible*(.971-u)
 const l=point(6,u-a),r=point(6,u+a),x=point(0,u+a),y=point(0,u-a)
 c.fillStyle='#ffe59128';c.beginPath()
 c.moveTo(l.x,l.y-gap*.45);c.lineTo(r.x,r.y-gap*.45);c.lineTo(x.x,x.y+gap*.32);c.lineTo(y.x,y.y+gap*.32);c.fill()
 c.shadowColor='#ffe8af';c.shadowBlur=9
 stroke(c,top.x,top.y-gap*.41,bottom.x,bottom.y+gap*.38,'#ffe9a9',2.14)
 c.shadowBlur=0
 const radius=clamp(gap*.361,7,19)
 for(let k=0;k<7;k++){
  let p=point(k,u)
  const hot=front&&front.k===k&&front.at-t<sheet.unit*2.14
  if(hot)halo(c,p.x,p.y,radius*2.4,'#ffe6a779')
  dot(c,p.x,p.y,radius*.78,'#241927ad')
  ring(c,p.x,p.y,radius*.78,hot?'#fff6be':'#ffe8aeab',1.68)
  if(hot&&t<front.at)ring(c,p.x,p.y,radius*(.79+clamp((front.at-t)*1.65)*.92),'#ffdc8eaf',2)
 }
 for(let j=pos;j<sheet.notes.length;j++){
  const {at,k,i}=sheet.notes[j],s=at-t
  if(s>visible)break
  if(s< -sheet.tight)continue
  const u2=u+(s/visible)*(.971-u)
  const p=point(k,u2)
  const hot=abs(s)<=sheet.tight,r0=radius*(j===pos?1.09:.92)
  const col=hot?'#ffe593':j===pos?'#bffef2':i%4===0?accent:'#95e0da'
  const fade=clamp((visible-s)/.23)
  c.globalAlpha=fade
  const trail=min(86*width,point(k,.976).x-p.x)
  if(trail>0){
   const g=c.createLinearGradient(p.x,p.y,p.x+trail,p.y)
   g.addColorStop(0,col+'b7');g.addColorStop(1,col+'00')
   c.fillStyle=g;c.beginPath()
   c.moveTo(p.x,p.y-r0*.51);c.lineTo(p.x+trail,p.y)
   c.lineTo(p.x,p.y+r0*.51);c.fill()
  }
  halo(c,p.x,p.y,2.11*r0,col+'8b')
  dot(c,p.x,p.y,r0*.9,hot?'#ffe89a':'#133e47')
  ring(c,p.x,p.y,r0*.91,col,1.74)
  if(j===pos)ring(c,p.x,p.y,r0+1.72+breathe*.66,col+'97',1)
  const label=w>620?keys[k]:names[k].at(-1)
  if(sheet.tier>0)type(c,label,p.x,p.y,max(10,r0*1.16),hot?'#453019':'#f5ffe6',720,false)
  else diamond(c,p.x,p.y,r0*.76,hot?'#92552f':'#fdf3c1')
 }
 c.globalAlpha=1
 const tag=point(6,u),textY=tag.y-gap*.698
 if(textY>stage.top-42)type(c,'落弦',tag.x,textY,clamp(gap*.412,11,17),'#ffe6a9')
 const sy=clamp(h*.207,stage.top-10,top.y-23)
 if(v>.01){
  const val=Math.min(2,Math.ceil(v))
  const offset=abs(v-.5-val+1)
  type(c,offset>.43?'•':String(val),w*.5,sy,clamp(gap*.656,16,38),'#ffedbe')
 }
 c.restore()
}
export function drawEditor(stage,draft,page,columns,voice,cursor,progress,pen){
 const {w,h,c,gap,point,compact}=stage
 const g=grid(stage,page,columns)
 const rad=clamp(min((point(6,.96).x-point(6,.11).x)/columns,gap)*.265,4.98,14.8)
 const part=page*columns
 const playing=cursor>=part&&cursor<part+columns
 c.save()
 for(let j=0;j<=columns;j++){
  const u=g.edge+g.width*j,a=point(6,u),b=point(0,u)
  stroke(c,a.x,a.y-gap*.403,b.x,b.y+gap*.37,j%4===0?'#f8de9573':'#f3df981e',j%4===0?1.51:1)
 }
 // Link the melodic contour. Each voice remains readable on top of the others.
 for(let v=3;v>=0;v--){
  let prev=null
  for(let j=0;j<columns;j++){
   const mask=draft.notes[j+part]>>>melodyStart[v]
   for(let k=6;k>=0;k--)if(mask&(1<<k)){
    const p=point(k,g.fraction(j))
    if(prev&&j-prev.j<=4){
     c.beginPath()
     c.moveTo(prev.x,prev.y)
     c.bezierCurveTo((prev.x+p.x)*.5,prev.y,(prev.x+p.x)*.5,p.y,p.x,p.y)
     c.strokeStyle=inks[v]+(v===voice?'cc':'67');c.lineWidth=1.82;c.stroke()
    }
    prev={...p,j};break
   }
  }
 }
 if(!playing&&pen>=part&&pen<part+columns){
  const u=g.fraction(pen-part),a=point(6,u),b=point(0,u)
  const width=Math.max(3,(b.x-point(0,u-g.width).x)*.79)
  stroke(c,a.x,a.y-gap*.39,b.x,b.y+gap*.37,inks[voice]+'18',width)
  diamond(c,b.x,b.y+gap*.4,clamp(gap*.17,4,8),inks[voice])
 }
 if(playing){
  let u=g.fraction(cursor-part)+g.width*(progress%1-.5)*.89
  const a=point(6,u),b=point(0,u)
  c.shadowColor='#ffffb0';c.shadowBlur=10
  stroke(c,a.x,a.y-gap*.39,b.x,b.y+gap*.37,'#ffebad',2.94)
  c.shadowBlur=0
 }
 for(let j=0;j<columns;j++){
  const mask=draft.notes[part+j],u=g.fraction(j)
  const ph=point(6,u)
  const active=cursor===part+j
  const drum=!!(mask&(1<<21))
  if(active){
   for(let k=0;k<7;k++){let q=point(k,u);halo(c,q.x,q.y,rad*2.18,'#ffdc8757')}
  }
  const num=String((part+j)/2+1)
  if(!((part+j)%2)){
   type(c,num,ph.x,ph.y-gap*.73,clamp(gap*.33,10,15),active?'#ffebae':'#e5dbab',740,false)
  }
  if(drum)diamond(c,ph.x,ph.y-gap*.414,5.7,'#fff7d1')
  if(mask&drumLeft)diamond(c,ph.x-5,ph.y-gap*.414,5,'#ffb583')
  if(mask&drumRight)diamond(c,ph.x+5,ph.y-gap*.414,5,'#ffb583')
  for(let k=0;k<7;k++){
   let p=point(k,u),n=0
   for(let v=0;v<4;v++)if(mask&maskFor(v,k))n++
   if(!n){
    dot(c,p.x,p.y,rad*.483,'#281919cc')
    ring(c,p.x,p.y,rad*.483,j%2===0?'#ffdab77d':'#ddd2bd47',.92)
    continue
   }
   let offset=0
   for(let v=0;v<4;v++)if(mask&maskFor(v,k)){
    let size=rad*(v===voice?1.12:.918)*(n===1?1:n===2?.73:.566)
    const x=p.x+(offset-(n-1)*.5)*size*1.67
    const col=inks[v]
    halo(c,x,p.y,size*2.2,col+'ae')
    dot(c,x,p.y,size*.93,col)
    ring(c,x,p.y,size*.93,'#fff8df',1)
    if(v===voice)ring(c,x,p.y,size*.56,'#66484989',1.31)
    if(active||v===2)diamond(c,x,p.y,size*.86,'#ffffdc')
    offset++
   }
  }
 }
 c.restore()
}


export function drawEcho(stage,r,syllables){
 const {w,h,c,gap,point}=stage
 const {echo}=r
 const a=point(6,.5)
 const span=clamp(w*.069,29,65),rad=clamp(span*.37,11,20)
 const y=Math.max(stage.top+rad+4,a.y-gap*1.59)
 c.save()
 const n=syllables.length
 for(let j=0;j<n;j++){
  const x=w*.5+(j-(n-1)*.5)*span
  const struck=echo.said[j]!==undefined,held=echo.listening&&j===echo.cue,hot=!echo.listening&&j===echo.said.length
  if(held||hot)halo(c,x,y,rad*1.85,'#ffe0aa97')
  dot(c,x,y,rad,held?'#ffdfa6':struck?'#205952':'#142839d1')
  ring(c,x,y,rad,held||hot?'#fff2ad':struck?'#8efddd':'#e9d7a7a5',held||hot?2.34:1.35)
  const label=held||struck?(w>640?keys[syllables[j]]:names[syllables[j]].at(-1)):String(j+1)
  type(c,label,x,y,clamp(rad*.93,11,17),held?'#361b16':'#fff0c0',670,false)
  if((held||struck)&&syllables[j]>=5&&w<=640)dot(c,x,y-rad*.69,1.2,held?'#361b16':'#ffe39a')
 }
 if(echo.listening&&echo.cue>=0&&echo.cue<n){
  const k=syllables[echo.cue],q=point(k,.5)
  stroke(c,point(k,.083).x,q.y,point(k,.98).x,q.y,'#fcedb6',3)
  halo(c,q.x,q.y,rad*2.42,'#fff5bd96')
  diamond(c,q.x,q.y,rad*1.19,'#fff8db')
 }
 c.restore()
}

