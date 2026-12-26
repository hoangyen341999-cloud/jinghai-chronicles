import {clamp,TAU} from './atlas.js'

// Magnify the actual spot under the finger, leaving tap coordinates untouched.
// 'width' and 'height' are either CSS pixels or the course's logical units.
export function sightPlacement(x,y,width,height,scale=1){
 const radius=Math.min(43*scale,height*.146,width*.18)
 const gap=radius*2.13
 const cx=clamp(x,radius+6,width-radius-6)
 const cy=y>gap+radius+6?y-gap:y+gap
 return {cx,cy,radius}
}
export function touchSight(c,source,x,y,width,height,scale=1){
 const {cx,cy,radius}=sightPlacement(x,y,width,height,scale)
 const d=radius*2,zoom=1.86
 const sx=source.width/width,sy=source.height/height
 c.save()
 c.beginPath();c.arc(cx,cy,radius,0,TAU)
 c.fillStyle='#10293f';c.fill()
 c.save();c.clip()
 c.drawImage(source,(x-radius/zoom)*sx,(y-radius/zoom)*sy,d*sx/zoom,d*sy/zoom,cx-radius,cy-radius,d,d)
 c.restore()
 for(const [color,stroke] of [['#10293f',5],['#fff1b7',2]]){
  c.strokeStyle=color;c.lineWidth=stroke*radius/43
  c.beginPath();c.arc(cx,cy,radius,0,TAU);c.stroke()
  c.beginPath();c.arc(cx,cy,radius*.21,0,TAU);c.stroke()
  c.beginPath()
  for(const k of [-1,1]){
   c.moveTo(cx+k*radius*.28,cy);c.lineTo(cx+k*radius*.59,cy)
   c.moveTo(cx,cy+k*radius*.28);c.lineTo(cx,cy+k*radius*.59)
  }
  c.stroke()
 }
 c.restore()
}
