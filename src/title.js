import {clamp} from './atlas.js'
const {sin,cos,PI,abs,min,max,hypot}=Math, tau=2*PI
const still=matchMedia('(prefers-reduced-motion:reduce)').matches
let seed=621
const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
function star(c,x,y,r,a,color='#fffdd0'){
 if(a<.025)return
 c.globalAlpha=clamp(a,0,1);c.fillStyle=color
 c.beginPath();c.moveTo(x-r,y);c.quadraticCurveTo(x,y,x,y-r*1.3);c.quadraticCurveTo(x,y,x+r,y)
 c.quadraticCurveTo(x,y,x,y+r*1.3);c.quadraticCurveTo(x,y,x-r,y);c.fill()
 c.globalAlpha=1
}
function bird(c,x,y,r,t){
 let h=(sin(t*3.3)*.53-.37)*r
 c.beginPath();c.moveTo(x-r,y+h*.8);c.quadraticCurveTo(x-r*.34,y+h-r*.4,x,y);c.quadraticCurveTo(x+r*.5,y+h-r*.38,x+r,y+h);c.stroke()
}
const dust=seq(300,()=>[rnd(),rnd(),rnd()*7,.3+rnd()])
function resize(canvas,c){
 let w=innerWidth,h=innerHeight,r=min(devicePixelRatio,2,Math.sqrt(4100000/w/h))
 if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){
  canvas.width=Math.round(w*r);canvas.height=Math.round(h*r)
  c.setTransform(r,0,0,r,0,0)
 }
 return [w,h]
}
export function titleFx(canvas){
 const c=canvas.getContext('2d');let old=''
 return t=>{
  const id=innerWidth+'x'+innerHeight+'-'+devicePixelRatio
  if(still&&id===old)return
  old=id
  let [w,h]=resize(canvas,c)
  if(still)t=2.2
  c.clearRect(0,0,w,h)
  for(let [x,y,ph,n] of dust){
   const yy=y<.68?(y*h-8*t*n%h+h)%h:h*(.79+(y-.68)*.66)
   const s=sin(ph*4+t*n*2.3)
   star(c,x*w+12*sin(t*.3+ph),yy,(ph+1)*(y<.68?.68:1),y<.68?.42*s:.85*s)
  }
  c.strokeStyle='#fffbdd';c.lineWidth=1.6;c.lineCap='round'
  for(let i=0;i<5;i++){
   let a=t*.025+i*.028
   bird(c,(a+.28)%1.2*w-.1*w,h*(.13+.022*i+.027*sin(i+t*.74)),6+i*.9,t*.83+i)
  }
 }
}
