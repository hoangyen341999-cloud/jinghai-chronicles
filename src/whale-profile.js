import {clamp,mix,smooth} from './atlas.js'
const {max,min,acos,sqrt,PI}=Math
// Local frame: -X travels forward. The rider and the garden sample this same
// smooth dorsal profile, so feet stay on the back when we change proportions.
//     station, half beam, deck, keel, edge of pleated throat
const frames=[
 [-9,.04,.783,.697,.748],[-8.935,.695,1.003,.39,.735],[-8.71,1.295,1.282,-.071,.64],
 [-8.25,1.83,1.577,-.68,.54],[-7.63,2.213,1.78,-1.22,.48],
 [-6.67,2.507,2.02,-1.87,.29],[-5.49,2.732,2.225,-2.31,.015],[-4.55,2.786,2.32,-2.501,-.29],
 [-3.12,2.754,2.37,-2.584,-.815],[-1,2.509,2.35,-2.365,-.91],[1.7,2.09,2.16,-1.8,-.636],
 [4,1.46,1.78,-.988,-.219],[6,.992,1.346,-.364,.036],[8,.73,1.159,.03,.338],
 [9.34,.626,1.128,.224,.479],[10.26,.435,1.175,.481,.681],[11,.072,.967,.87,.898]
]
export function station(x){
 x=clamp(x,-9,11)
 let i=1
 while(x>frames[i][0])i++
 const [a,b,c,d]=[frames[max(0,i-2)],frames[i-1],frames[i],frames[min(frames.length-1,i+1)]]
 const len=c[0]-b[0],t=(x-b[0])/len,u=1-t
 function value(j){
  const rise=(c[j]-a[j])/(c[0]-a[0]),fall=(d[j]-b[j])/(d[0]-b[0])
  return mix(b[j],c[j],smooth(t))+u*t*len*(u*rise-t*fall)
 }
 const w=value(1),roof=value(2),base=value(3),edge=value(4),cy=(roof+base)/2,h=(roof-base)/2
 return {x,w,roof,base,h,cy,edge,cut:acos(clamp((edge-cy)/h,-1,1))/PI}
}
export function dorsal(x,z=0){
 const a=station(x)
 return a.cy+a.h*sqrt(max(0,1-(z/a.w)**2))
}
