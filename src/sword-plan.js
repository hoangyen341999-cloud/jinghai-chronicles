// Canvas-only path for devices without WebGL 2. This uses the same spatial
// state as the full scene, including range, direction and active tell time.
import {TAU} from './atlas.js'
const {sin,cos,PI,min,max}=Math
function circle(c,x,z,r,color,stroke,width=.028){
 c.beginPath();c.arc(x,z,r,0,TAU)
 if(color){c.fillStyle=color;c.fill()}
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function stroke(c,points,color,width){
 c.beginPath()
 for(const [x,z] of points)c.lineTo(x,z)
 c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
function shape(c,path,color,edge){
 const body=new Path2D(path)
 c.fillStyle=color;c.fill(body)
 c.lineWidth=.021;c.strokeStyle=edge;c.stroke(body)
}
function actor(c,a,me){
 const q=min(1,a.t/a.duration),tinge=me?'#ffdc8c':'#86e7e9'
 const slash=a.pose==='cut'||a.pose==='strike'
 c.save();c.translate(a.x,a.z);c.rotate(-a.yaw)
 circle(c,0,0,.51,'#091d3b7d',tinge)
 shape(c,'M-.22 -.18 Q-.27 -.42 -.37 -.81 Q0 -.72 .36 -.83 L.24 -.23 Z',me?'#b63835':'#237184','#fbc47a')
 circle(c,0,-.03,.337,me?'#6e2b2c':'#185264',tinge,.04)
 c.save();c.translate(-.33,.11)
 c.rotate(slash?-1.19+2.49*q:a.pose==='guard'?1.12:-.43)
 shape(c,'M-.053 .18 L0 1.48 L.053 .18 Z',slash?'#fff':tinge,'#f6faff')
 stroke(c,[[-.185,.12],[.19,.12]],'#e7ad5b',.068)
 stroke(c,[[0,.16],[0,-.19]],'#ffce77',.073)
 c.restore()
 circle(c,0,0,.22,a.flash>.2?'#fff1b1':me?'#482631':'#906535','#f4c87d')
 if(slash){
  c.beginPath();c.arc(0,0,1.59,.21,PI-.21)
  c.strokeStyle=tinge;c.lineWidth=.074;c.stroke()
 }
 if(a.pose==='moon'||a.pose==='dash')circle(c,0,0,.52+q*1.3,null,'#d6f6ff',.052)
 c.restore()
}
function project(c,attack,fraction){
 const {x,z,yaw,range,width,arc,crush}=attack
 c.save();c.translate(x,z);c.rotate(-yaw)
 c.lineWidth=.041;c.fillStyle=crush?'#ffae3355':'#ff654455'
 c.strokeStyle=crush?'#ffd272':'#ff867e'
 c.beginPath()
 if(width)c.rect(-width,0,width*2,range)
 else if(arc){c.moveTo(0,0);c.arc(0,0,range,PI*.5-arc,PI*.5+arc);c.closePath()}
 else c.arc(0,0,range,0,TAU)
 c.fill();c.stroke();c.clip()
 c.shadowColor=c.strokeStyle;c.shadowBlur=8
 const d=fraction*range
 if(width)stroke(c,[[-width,d],[width,d]],'#ffdfcf',.06)
 else circle(c,0,0,max(.001,d),null,'#fff2c4',.055)
 c.restore()
}
export function plan(c,w,h,g,t,deck){
 const {p,e}=g
 const dx=Math.abs(e.x-p.x),dz=Math.abs(e.z-p.z)
 const scale=min(w/(dx+4.9),h/(dz+6.7))
 const shade=c.createLinearGradient(0,0,0,h)
 shade.addColorStop(0,'#102745');shade.addColorStop(.67,'#235e70');shade.addColorStop(1,'#123347')
 c.save();c.fillStyle=shade;c.fillRect(0,0,w,h)
 c.translate(w*.5,h*.5);c.scale(scale,scale);c.translate(-(p.x+e.x)*.5,-(p.z+e.z)*.5)
 for(let i=0;i<48;i++){
  const x=sin(i*71.38)*11+sin(t+i)*.12,z=cos(i*42.59)*10
  stroke(c,[[x,z],[x+.76,z]],'#85c2cc52',.029)
 }
 circle(c,0,0,6.24,'#0d2534','#d3a462',.074)
 c.save();c.clip()
 c.drawImage(deck,-6.2,-6.2,12.4,12.4)
 if(g.coach&&g.lesson===0)circle(c,e.x,e.z,2.23,'#79b3ef23','#a3ecff',.036)
 if(e.pose==='wind')project(c,e.foot,e.t/e.duration)
 c.restore()
 actor(c,e,false);actor(c,p,true)
 c.restore()
}
