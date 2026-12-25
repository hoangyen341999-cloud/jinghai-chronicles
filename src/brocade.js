// Coordinates are on a 256-unit square in both the drawing pad and saved design.
// A small list of strokes stays editable and can be recoloured without resampling.
export const marks={whale:'鲸游',lotus:'青莲',peaks:'山月',sword:'照雪',plum:'寒梅',free:'手绘',none:'留白'}
export const hems={wave:'云浪',key:'回纹',petal:'宝相',scale:'鱼鳞',star:'星河',free:'手绘',none:'素边'}
export const cuts={round:'满月',split:'燕尾',fang:'流锋',cloud:'云瓣',short:'短衣',free:'自裁'}
export const maxDots=1500,maxLines=60
const validColor=(value,fallback)=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:fallback
const choice=(v,options,fallback)=>typeof v==='string'&&Object.hasOwn(options,v)?v:fallback
const bounded=(value,min,max,fallback)=>Number.isFinite(value)?Math.max(min,Math.min(max,Math.round(value))):fallback
function stitches(lines){
 const result=[]
 if(!Array.isArray(lines))return result
 let left=maxDots
 for(const stroke of lines.slice(0,maxLines)){
  if(!Array.isArray(stroke?.xy))continue
  const xy=[]
  for(let i=1;i<stroke.xy.length&&left;i+=2){
   xy.push(bounded(stroke.xy[i-1],0,256,128),bounded(stroke.xy[i],0,256,128))
   left--
  }
  if(xy.length)result.push({size:bounded(stroke.size,2,32,10),xy})
  if(!left)break
 }
 return result
}
export function cleanCape(input){
 const d=input||{}
 return {
  mark:choice(d.mark,marks,'whale'),hem:choice(d.hem,hems,'wave'),cut:choice(d.cut,cuts,'round'),
  thread:validColor(d.thread,'#ffce72'),trim:validColor(d.trim,'#ffdc83'),
  badge:stitches(d.badge),edge:stitches(d.edge),
  lengths:Array.from({length:9},(_,i)=>bounded(d.lengths?.[i],54,112,[82,99,93,100,109,100,93,99,82][i]))
 }
}
// Fractional drop measured from the shoulder yoke, from left (-1) to right (+1).
export function drop(d,u){
 const a=Math.abs(u)
 switch(d?.cut){
  case 'short':return .67-.11*a**3
  case 'split':return .63+.45*Math.sin(Math.PI*.67*a)**1.1
  case 'fang':return 1.11-.47*a
  case 'cloud':return .97-.13*a*a+.064*Math.cos(3.32*Math.PI*u)
  case 'free':{
   const x=(u+1)*4,i=Math.min(7,Math.floor(x))
   return (d.lengths[i]+(x-i)*(d.lengths[i+1]-d.lengths[i]))*.01
  }
  default:return 1-.133*a*a
 }
}
// Keep a level centre panel regardless of how wildly the player cuts the
// border. The compressed lower panel must always be tall enough to embroider.
export function yoke(d){
 let mean=0,shortest=2
 for(let i=-16;i<=16;i++){
  const length=drop(d,i/16)
  mean+=length;shortest=Math.min(shortest,length)
 }
 return Math.min(1,mean/33,shortest*1.32)
}
export const seam=.64
export function drawInk(c,lines,color){
 c.save();c.fillStyle=c.strokeStyle=color;c.lineJoin=c.lineCap='round'
 for(const {xy,size} of lines){
  c.lineWidth=size;c.beginPath()
  if(xy.length===2){c.arc(xy[0],xy[1],size*.5,0,Math.PI*2);c.fill();continue}
  c.moveTo(xy[0],xy[1])
  for(let i=2;i<xy.length-2;i+=2)c.quadraticCurveTo(xy[i],xy[i+1],(xy[i]+xy[i+2])/2,(xy[i+1]+xy[i+3])/2)
  c.lineTo(xy[xy.length-2],xy[xy.length-1]);c.stroke()
 }
 c.restore()
}
export function crest(c,d,paint,base,light){
 const {oval,stroke,fill}=paint,k=d.thread
 c.save()
 if(d.mark==='free'){
  c.translate(-227,-227);c.scale(454/256,454/256);drawInk(c,d.badge,k)
 }else if(d.mark!=='none'){
  for(let i=0;i<16;i++){
   c.rotate(Math.PI/8)
   stroke('M-26 -173 Q0 -177 26 -173',k,3)
   fill('M0 -209 Q2 -185 11 -180 Q0 -167 0 -148 Q-3 -172 -11 -180Z',i%4?k:light)
  }
  oval(0,0,159,159,k)
  oval(0,0,154,154,base)
  if(d.mark==='lotus'){
   for(let i=0;i<8;i++){
    c.rotate(Math.PI/4)
    fill('M0 -148 Q72 -82 0 -24 Q-72 -82 0 -148',k)
    fill('M0 -128 Q34 -83 0 -48 Q-34 -83 0 -128',base)
    fill('M0 -112 Q19 -89 0 -68 Q-19 -89 0 -112',light)
    oval(49,-116,5,5,light)
   }
   oval(0,0,22,22,light);oval(0,0,14,14,k)
  }
  if(d.mark==='peaks'){
   oval(34,-51,75,75,k);oval(9,-70,62,62,base)
   fill('M-147 16 L-100 -58 L-73 -36 L-44 -79 L-13 -14 L27 19 L73 -39 L148 34 Q93 15 67 -4 L39 38 L-21 12 L-44 -49 L-101 4 L-103 -19Z',k)
   fill('M-132 55 L-50 -14 L-10 36 L14 32 L32 59 L96 18 L131 58 L94 42 L35 86 L2 59 L-20 64 L-51 11Z',k)
   stroke('M-95 86 Q-51 64 -14 91 T90 85 M-61 108 Q-36 102 -8 113 T64 107',light,8)
   stroke('M-80 -95 Q-65 -94 -62 -84 Q-53 -99 -43 -97 M-36 -119 Q-27 -115 -24 -110 L-9 -122',k,5)
  }
  if(d.mark==='sword'){
   c.rotate(.44)
   fill('M0 -157 L21 -112 L14 50 H-14 L-21 -112Z M-22 50 Q-60 30 -82 53 L-12 71 H12 L82 53 Q51 30 22 50Z M-11 76 H11 V130 H-11Z',k)
   stroke('M0 -118 V34 M-11 90 L11 99 M-11 106 L11 115',base,5)
   oval(0,137,15,12,light)
   for(let i of [-1,1]){
    c.save();c.scale(i,1)
    stroke('M34 -104 Q108 -99 115 -28 Q121 25 70 20 C39 20 34 -19 60 -26 Q91 -32 80 -9 M79 -82 Q51 -29 43 -71',k,7)
    c.restore()
   }
  }
  if(d.mark==='plum'){
   for(let i=0;i<5;i++){
    c.rotate(.4*Math.PI)
    fill('M0 -22 C-122 -54 -40 -178 0 -131 C40 -178 122 -54 0 -22',k)
    stroke('M0 -32 L0 -86 M-5 -29 L-24 -71 M6 -29 L25 -71',base,5)
    oval(0,-88,6,6,base);oval(65,-88,7,7,light)
   }
   oval(0,0,19,19,light)
  }
 }
 c.restore()
}
export function edging(c,d,{oval,stroke,fill},light){
 const k=d.trim
 for(let i=0;i<8;i++){
  c.save();c.translate(i*128,856)
  if(d.hem==='free'){
   c.scale(.49,.49);drawInk(c,d.edge,k)
  }else if(d.hem==='key'){
   stroke('M0 15H116V111H12V39H92V87H37V61H67 M116 15H128 M0 111H12 M116 111H128',k,9)
   oval(66,61,7,7,light)
  }else if(d.hem==='petal'){
   c.translate(64,64)
   for(let j=0;j<4;j++){
    c.rotate(Math.PI/2)
    fill('M0 0Q-42 -42 0 -60Q42 -42 0 0',k)
    fill('M-8 -8Q-24 -51 -60 -60Q-52 -21 -8 -8',k)
    oval(0,-35,5,12,light)
   }
   oval(0,0,9,9,light)
  }else if(d.hem==='scale'){
   c.beginPath();c.rect(0,0,128,128);c.clip()
   for(let y=0;y<=4;y++)for(let x=-1;x<2;x++)for(let r=60;r>5;r-=14){
    c.beginPath();c.arc(64+128*x-(y%2)*64,45*y+52,r,Math.PI,2*Math.PI);c.lineWidth=6;c.strokeStyle=r===32?light:k;c.stroke()
   }
  }else if(d.hem==='star'){
   c.translate(64,64)
   fill('M0 -64 Q3 -9 48 0 Q4 9 0 64 Q-8 9 -48 0 Q-4 -8 0 -64',k)
   stroke('M-64 0 Q-49 -15 -36 -36 Q-17 -40 0 -64 Q19 -42 36 -36Q45 -17 64 0 M-36 36Q0 41 36 36',k,3)
   for(const x of [-36,36])for(const y of [-36,36])oval(x,y,5,5,light)
  }
  c.restore()
 }
}
