import {quilt} from './traveler.js'
import {drop,yoke,seam} from './brocade.js'

function surface(w,h){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 return canvas.getContext('2d')
}
// Deform the same texture as the avatar. Remap the two axes separately so
// embroidery follows the cut hem even in browsers without WebGL.
export function dressForm(canvas){
 const c=canvas.getContext('2d'),silk=surface(1024,1024),fold=surface(768,860)
 return (color,d)=>{
  quilt(silk,color,true,d)
  silk.save()
  const shade=silk.createLinearGradient(0,0,1024,0)
  for(const [x,a] of [[0,-.2],[.04,.09],[.097,-.33],[.144,.21],[.18,.04],[.235,-.38],[.29,.1],[.35,-.12],[.443,.14],[.58,-.03],[.64,.08],[.73,-.3],[.782,.2],[.82,.04],[.906,-.32],[.955,.1],[1,-.29]]){
   shade.addColorStop(x,a<0?`rgba(12,5,21,${-a})`:`rgba(255,253,230,${a})`)
  }
  silk.fillStyle=shade;silk.fillRect(0,0,1024,1024)
  silk.restore()
  fold.clearRect(0,0,768,860)
  const mid=Math.round(735*yoke(d)*seam)
  fold.drawImage(silk.canvas,0,0,1024,1024*seam,0,0,768,mid)
  for(let x=0;x<768;x++){
   const u=x/384-1,h=735*drop(d,u)+Math.cos(16*u)*7
   fold.drawImage(silk.canvas,x*4/3,1024*seam,4/3,1024*(1-seam),x,mid,1,h-mid)
  }
  c.clearRect(0,0,800,924)
  for(let y=0;y<860;y++){
   const v=Math.min(1,y/704),w=342+372*v**.92+46*Math.sqrt(Math.min(1,y/84))
   c.drawImage(fold.canvas,0,y,768,1,(800-w)/2,y+65,w,1)
  }
  // A silk yoke with double gold piping, held by a moonstone.
  c.save();c.translate(400,84)
  const ribbon=new Path2D('M-183 14 Q-167 -40 -107 -58 Q0 -12 107 -58 Q178 -36 183 14 Q102 60 0 65 Q-100 59 -183 14Z')
  c.shadowColor='#090719b5';c.shadowBlur=18;c.shadowOffsetY=13
  c.fillStyle=color;c.fill(ribbon);c.shadowColor='transparent'
  const g=c.createLinearGradient(0,-60,0,67)
  for(const [v,col] of [[0,'#fbe4b644'],[.23,'#06051a63'],[.56,'#fff1d632'],[.93,'#1b0d26a8'],[1,'#10173877']])g.addColorStop(v,col)
  c.fillStyle=g;c.fill(ribbon);c.strokeStyle=d.trim;c.lineWidth=5;c.stroke(ribbon)
  c.lineWidth=2
  c.stroke(new Path2D('M-174 3 Q0 91 174 3 M-129 -39 Q0 19 129 -39'))
  c.translate(0,40);c.fillStyle='#102836';c.strokeStyle='#ffe8a0'
  c.beginPath();c.arc(0,0,29,0,Math.PI*2);c.fill();c.lineWidth=4;c.stroke()
  c.rotate(Math.PI/4);c.strokeRect(-14,-14,28,28)
  c.fillStyle=d.thread;c.fillRect(-8,-8,16,16)
  c.restore()
 }
}
export function thumbnails(root,tab,d){
 const silk=surface(1024,1024)
 for(const canvas of root.querySelectorAll('button canvas')){
  const c=canvas.getContext('2d'),id=canvas.parentElement.dataset.option
  if(tab==='cut'){
   c.strokeStyle='#ffde9e';c.lineWidth=4;c.fillStyle='#569d9b9c'
   c.beginPath();c.moveTo(29,8);c.quadraticCurveTo(64,23,99,8)
   for(let i=32;i>=0;i--)c.lineTo(10+108*i/32,90*drop({...d,cut:id},i/16-1)+14)
   c.closePath();c.fill();c.stroke()
  }else{
   quilt(silk,'#174257',true,{...d,[tab]:id,trim:'#ffda8d',thread:'#ffda8d'})
   if(tab==='mark')c.drawImage(silk.canvas,277,216,470,464,0,0,128,128)
   else c.drawImage(silk.canvas,381,847,144,144,0,0,128,128)
  }
 }
}
