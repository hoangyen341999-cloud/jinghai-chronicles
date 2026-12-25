import {seatAt} from './mounts.js'
import {beastOf} from './beastLore.js'

const {sin}=Math
export const saddleHeight={crane:1.615,qilin:1.754,dragon:1.679}
// Coordinates are in the mount's banking frame. Mount, hands, stirrups
// and rider are animated from a shared clock, including reduced motion.
export function beastSeat(id,time,speed=0,turn=0,still=false){
 if(!beastOf(id))return null
 const t=still?0:time
 if(id==='pegasus'){
  const v=still?0:.16+.62*speed
  const seat=seatAt('horse',t,v,turn,.89,still)
  seat.stride=v
  return seat
 }
 const crane=id==='crane',dragon=id==='dragon'
 const y=saddleHeight[id]
 const pitch=crane?-.051-.136*speed:dragon?-.127-.087*speed:-.087-.176*speed
 return {x:0,y,z:0,body:y-1.628,pitch,roll:-.054*turn,
  boot:crane?[.434,y-.515,-.299]:dragon?[.47,y-.568,-.076]:[.466,y-.582,-.08],
  hand(d){
   const grip=crane?.186:dragon?.19:.138
   return [grip*d-.026*turn,y+.169+.015*sin(t*2.4),-.342-.068*speed]
  }}
}
