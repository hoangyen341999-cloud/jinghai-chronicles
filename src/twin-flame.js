import {region} from './regions.js'
export const furnace=region('forge')
export const pads=[
 {x:furnace.x-2.82,z:furnace.z+.32,y:furnace.y,name:'霜',color:'#70f4ff'},
 {x:furnace.x+2.82,z:furnace.z+.32,y:furnace.y,name:'焰',color:'#ffad61'}
]
export const inForge=p=>p&&Math.hypot(p.x-furnace.x,p.z-furnace.z)<7.4&&Math.abs(p.y-furnace.y)<.9
export const padAt=p=>inForge(p)?pads.findIndex(q=>Math.hypot(q.x-p.x,q.z-p.z)<1.24):-1
export const canStrike=(flame,uid,side)=>side>=0&&(flame?.stage===1||flame?.stage===2&&flame.first[uid]===1-side)
