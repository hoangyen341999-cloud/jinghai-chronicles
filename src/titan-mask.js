import {Batch} from './craft.js'
import {TAU,random} from './atlas.js'
import {gilt,gold,bronze,wine,coal,jade,iron,edge,ivory,fire,sun,shell,spine,plate,circle,finish,light,mirrored,group,seal,sprite} from './titan-forge.js'
const {sin,cos,abs,PI}=Math

// A bronze Nuo mask on a stone skull. The eye line, brows, hook nose,
// cheeks, lower tusks and the fluted horns are all independent surfaces.
export function mask(parent,material,glow){
 const root=group(parent,0,36.4,2.2),jaw=group(root,0,-3.8,1.2),b=new Batch(),lamps=new Batch(),chin=new Batch(),eyes=[]
 shell(b,[[-9,.4,1,1],[-7.3,5.8,6.2,.9],[-4.5,7.4,7.3],[-.6,8.4,8],[3.4,8.9,7.7,-.25],[7,7.4,6.2,-1],[8.9,4,4,-1],[9.4,.2,.2,-1]],coal,36,9,.031,.78)
 shell(chin,[[-6.3,.18,1.1,5],[-5.2,3.5,2.5,4.45],[-3,5.8,3.6,3.8],[0,6.4,2.8,4.3],[1.9,6,1.8,2.7]],iron,24,6,.04,.75)
 const ridge=[[-.05,2.1,7.8],[1.6,.34,8.1],[1.05,-1.9,9.1],[2.1,-2.7,8.4],[.12,-3.36,8.7],[-2.1,-2.7,8.4],[-1.05,-1.9,9.1],[-1.6,.34,8.1]]
 plate(b,ridge,[0,-1.26,10.36],bronze,gilt,.19,.73)
 plate(b,[[0,11,1.4],[2.4,5.9,6.9],[0,1.35,8.54],[-2.4,5.9,6.9]],[0,5.8,8.9],iron,gold,.1,.62)
 // Upper lip and oral cavity.
 b.ball(0,-4.97,6.95,5.82,2,1.13,0x160d19,30,10)
 for(const side of [-1,1]){
  const p=list=>mirrored(list,side),tool=(a,c,k,e=gold,v=.13,z=.4)=>plate(b,p(a),[side*c[0],c[1],c[2]],k,e,v,z)
  const tube=(keys,k,n=10,steps,flute,flat,cuffs)=>spine(b,p(keys),k,n,steps,flute,flat,cuffs)
  const rib=(keys,r,k)=>b.path(p(keys),r,k,6)
  // Crown flames and swept stag horns.
  tube([[6.7,3.6,-1.3,3.7,bronze],[10.3,5.2,-1.5,3.46,iron],[14.5,8.3,-1.6,2.7],[17.7,13.1,-.7,2.05],[18.3,17.9,2.2,1.15,gold],[16.6,22.7,4.7,.046]],bronze,24,35,.083,1,true)
  tube([[6.2,4.2,2,2.31,bronze],[9.7,6.4,3,1.8],[11.34,10.3,3.5,.97,gold],[10.9,14.1,4.5,.025]],iron,16,16,.093,1,true)
  tube([[6.6,1,-.6,2.2],[11.4,.7,-.7,1.8],[15,2.4,.2,.93,gold],[17.3,4.8,1,.07]],bronze,12,10)
  for(let j=0;j<3;j++){
   const x=1.2+j*1.97
   tube([[x,5.8,4.9-j*.42,1.7],[x*1.17,9.7-j*.56,3.8,1.48],[x*1.33,12.8-j*.87,1.9,.74,bronze],[x*1.16,17-j*1.7,1.5,.024]],j===0?gold:iron,14,14,.057,.74)
  }
  // Deep eye sockets. Two inner surfaces keep the lid sharp at high zoom.
  tool([[.56,.15,8.11],[3.9,2.13,7.6],[7.8,2.6,5.4],[6,-1.12,7.13],[2.46,-1.73,7.85]],[3.68,.4,8.16],coal,bronze)
  const eye=p([[1.04,.34,8.68],[3.3,.76,8.27],[6.45,1.9,6.95],[5.12,.16,7.96],[3.2,-.52,8.4],[1.64,-.29,8.65]])
  plate(lamps,eye,[3.34*side,.25,8.75],fire,0xff2305,.08,.045)
  spine(lamps,p([[1.42,.08,8.84,.033],[2.87,.107,8.88,.312],[4.28,.55,8.57,.274],[5.92,1.51,7.52,.04]]),0xffeb9c,9,12,.012,.94)
  const shine=sprite(root,glow,0xff2a05,3.4*side,.23,8.97,8.8,1.4)
  const ray=sprite(root,glow,0xff540d,3.4*side,.23,9.12,15,1.14);ray.scale.y=.77
  eyes.push({shine,ray})
  // Wing-shaped brows carry on out past the cheek. Ridges terminate in a
  // hooked spiral, inlaid with thin lines of brass.
  tool([[.21,.42,8.96],[.66,3.37,8.5],[3.85,5.47,7.46],[7.55,5.94,5.43],[12.4,8.44,1.42],[9.26,3.72,4.4],[6.15,2.01,6.82],[3.39,1.06,8.38]],[4.78,3.55,9.38],iron,gold,.14,.77)
  tube([[.14,.38,9,.29],[2.8,1.36,9.24,.57],[6,2.74,8.2,.56],[8.38,4.3,6.58,.34],[12.52,8.67,1.96,.023]],gold,10,16,.041,.86)
  rib([[1.17,2.34,9],[4.39,4.65,8.84],[6.33,4.91,7.61],[5.44,3.98,8.81],[4.76,4.24,9.25]],.143,bronze)
  tool([[1.3,-1.2,8.48],[4.55,-.92,8.17],[8.96,2.02,5.62],[8.22,-1.11,6.4],[6.87,-4.9,5.95],[4.67,-3.46,7.69],[3.15,-2.62,8.55]],[5.18,-1.95,9.23],jade,gold,.15,.56)
  rib([[2.52,-1.43,8.78],[4.43,-1.38,9.13],[6.95,-.43,8.21],[5.93,-2.41,8.84],[4.63,-2.8,8.85]],.139,gold)
  b.ball(side*1.41,-2.75,9.17,.47,.27,.32,coal,10,5)
  tube([[.11,-3.43,8.5,.37],[2.11,-3.8,8.82,.72],[4.34,-3.53,8.21,.64],[6.46,-2.3,7.15,.39],[8.4,-1.7,6.91,.05]],bronze,12,15,.062,.79)
  // Teeth set against the dark recess, with a pair of longer upper canines.
  for(let i=0;i<4;i++){
   const x=.41+i*.86,z=8.41-x*.074
   tube([[x,-3.58,z,.32],[x,-4.13,z,.38],[x*.94,-4.83+.12*cos(i*3),z+.07,.035]],ivory,8,4)
   spine(chin,p([[x,-2.51,z-1.37,.32],[x,-2.18,z-1.06,.37],[x*1.13,-1.53+.084*sin(i),z-1.34,.056]]),ivory,8,4)
  }
  tube([[3.82,-3.6,8.06,.62],[3.65,-4.67,8.26,.52],[3.16,-5.94,8.68,.05]],gilt,12,9)
  spine(chin,p([[4.3,-2.84,5.83,.89,bronze],[5.61,-1.64,6.52,.77],[6.24,-.12,6.92,.57],[6.67,1.82,6.62,.047]]),ivory,14,14,.032)
  plate(chin,p([[.09,-2.97,7.55],[3.43,-2.72,7.08],[5.73,-1.62,5.88],[4.81,-4.48,5.95],[1.38,-5.7,6.46]]),[3.21*side,-3.76,7.92],bronze,gold,.13,.48)
  for(let j=0;j<6;j++){
   const x=.58+j*.97
   spine(chin,p([[x,-3.54,5.9-x*.16,1.49],[x*1.1,-6.6+j*.27,5.43-x*.12,1.08],[x*1.48,-8.34+j*.52,4.78-x*.26,.86],[x*1.97,-12.96+j*1.13,5.63-j*.87,.038]]),j%2?iron:coal,11,11,.12,.81)
  }
  // Hinged ear pendants.
  circle(b,side*9.42,-3.35,1.7,1.77,.24,gold,26)
  b.ball(side*9.42,-5.13,1.7,.58,.57,.55,bronze)
  tube([[9.42,-5,1.7,.21],[9.44,-7.46,1.2,.97],[9.65,-9.63,.91,.051]],wine,8)
  for(let j=0;j<4;j++)tube([[6.4,2-j*1.94,1.8,2.61],[9.36,-.51-j*1.97,-.46,1.91],[13.87-j*.46,1.88-j*3.4,-5.4,.093]],j%2?iron:jade,13,8,.098,.57)
 }
 const brow=seal(root,material,glow,0,5.75,8.28,1.92,1.12)
 finish(root,b,material);light(root,lamps);finish(jaw,chin,material)
 return {root,jaw,brow,eyes}
}

export function sunwheel(parent,mat,glow){
 const dial=group(parent,0,32.1,-11.4),b=new Batch(),lit=new Batch(),rnd=random(313)
 for(let i=0;i<12;i++){
  const u=i*TAU/12,t=i*TAU/12+.024
  circle(b,0,0,0,25.4,.48,bronze,16,t,t+.458)
  circle(lit,0,0,.27,24.48,.092,0xff9031,16,t,t+.458)
  circle(b,0,0,.14,22.6,.24,gold,14,u,u+.521)
  const point=(a,v,r,h)=>[sin(a)*r+cos(a)*v,cos(a)*r-sin(a)*v,h]
  const end=i%3===0?34:30+rnd()*1.8
  const hook=[[0,22.1,.76],[2.2,25.4,.01],[.56,27.55,.48],[0,end,-.35],[-1.67,26.3,.54],[-1.98,24.3,.56]].map(q=>point(u,...q))
  plate(b,hook,point(u,0,25,2),iron,gold,.23,.39)
  const q=point(u,0,25.4,2.01)
  lit.ball(...q,.53,.52,.57,sun,6,4)
  for(let j=0;j<8;j++){
   const a=t+.095+j*.044
   b.rod(point(a,0,23.21,.1),point(a,0,23.91,.1),.081,.071,gilt,5)
  }
 }
 finish(dial,b,mat);light(dial,lit)
 sprite(dial,glow,0xff500a,0,1,-1,103,.62)
 return dial
}
