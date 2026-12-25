// One inked fan for the ground, the letter and the flight on the wind.
const washes=[
 ['#fff796','#ffc534','#f07b12','#ae4513'],
 ['#ffe182','#ff9f30','#dc4314','#95183c'],
 ['#ffefac','#e6cf49','#79a83f','#346743'],
 ['#ffdfae','#ff9e6a','#da493e','#982444']
]
const sheets=new Map()
export function leafArt(key){
 const tint=Number(key||0)%washes.length
 if(sheets.has(tint))return sheets.get(tint)
 const cv=document.createElement('canvas');cv.width=cv.height=384
 const c=cv.getContext('2d');c.scale(1.5,1.5)
 c.lineCap='round'
 const line=(p,color,w)=>{c.strokeStyle=color;c.lineWidth=w;c.stroke(p)}
 const stem=new Path2D('M131 139 Q122 204 68 240')
 line(stem,'#8e5016',5);line(stem,'#ffcd52',3);line(stem,'#fffab5',1)
 const path=new Path2D('M129 153 C95 144 49 148 28 132 Q15 123 21 119 L13 112 18 109 Q7 94 18 85 L12 82 Q17 63 33 63 Q27 47 55 42 L54 50 60 32 Q62 26 75 28 Q89 15 99 24 L104 19 Q115 21 117 29 L128 83 Q134 64 133 45 Q134 17 147 16 L157 20 Q166 11 180 25 L186 23 Q198 25 202 42 L211 48 203 60 Q215 44 228 66 L225 72 234 75 Q254 103 226 112 C213 138 155 134 129 153Z')
 const wash=c.createRadialGradient(128,154,0,128,147,148)
 washes[tint].forEach((v,i)=>wash.addColorStop([0,.39,.79,1][i],v))
 c.fillStyle=wash;c.fill(path);c.save();c.clip(path)
 for(let j=-56;j<=56;j++){
  const ang=j*.026,x=Math.sin(ang),y=Math.cos(ang)
  const p=new Path2D()
  p.moveTo(129,154);p.bezierCurveTo(128+x*67,151-y*38,124+x*109,169-y*118,131+x*155,148-y*166)
  line(p,j%3?'#76290037':'#ffef9c50',1.9)
  if(j%4===0)line(p,'#fffdb6d4',.95)
 }
 for(let i=0;i<1250;i++){
  c.fillStyle=i%4?'#ffec9557':'#91300a55'
  c.fillRect((i*65.318)%256,75+Math.sin(i*4.193)*71,i%2+1,.84)
 }
 c.restore();line(path,'#ffc450',2.3);line(path,'#fff8ac',1)
 sheets.set(tint,cv)
 return cv
}
const urls=new Map()
export function leafImage(key,small=false){
 const tint=key%4+(small?4:0)
 if(!urls.has(tint)){
  let cv=leafArt(key)
  if(small){
   const thumb=document.createElement('canvas');thumb.width=thumb.height=76
   thumb.getContext('2d').drawImage(cv,0,0,76,76);cv=thumb
  }
  urls.set(tint,cv.toDataURL())
 }
 return ' <img alt="" draggable="false" src="'+urls.get(tint)+'">'
}
