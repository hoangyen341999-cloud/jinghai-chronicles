import * as T from 'three'
import {octants} from './compass.js'
import {revealCount} from './curriculum-rules.js'
import {dial,dialMarks,dialScore,bud} from './sundial.js'
import {gold,ruby,ink,cream,decal} from './craft.js'
const {sin,cos,PI}=Math
const jade=0x36726b,ash=0x613728,brass=0xb4843b
export function inlay(parent,state,onChange){
 const surface=document.createElement('canvas');surface.width=surface.height=1536
 const ctx=surface.getContext("2d")
 const map=new T.CanvasTexture(surface)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const stone=new T.Mesh(new T.CircleGeometry(6.43,128),new T.MeshStandardMaterial({map,roughness:.65,metalness:.074,emissiveMap:map,emissive:0x514a39}))
 stone.rotation.x=-Math.PI/2;stone.receiveShadow=true;stone.position.y=.052;parent.add(stone)
 let signature='',score,playing=-1,beat=0
 const arc=new T.Mesh(new T.RingGeometry(3.32,5.97,36,1,Math.PI/2-.37,.74),new T.MeshBasicMaterial({color:0xffcd76,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 arc.position.y=.07;arc.rotation.x=-Math.PI/2;arc.visible=false;parent.add(arc)
 function refresh(){
  const lights=dialMarks(state),sig=lights.join('/')
  if(sig===signature)return
  signature=sig;score=dialScore(lights)
  const count=score.reduce((n,row,i)=>n+(octants[i].aux?0:row.count),0)
  const ready=count>=revealCount
  onChange?.(ready)
  ctx.clearRect(0,0,1536,1536)
  if(ready)dial(ctx,768,768,768,true,lights)
  else bud(ctx,768,768,768,count)
  map.needsUpdate=true
 }
 refresh()
 return {refresh,start(now){playing=now;beat=-1},
  tick(now,on,sound,reduced){
   if(playing<0)return
   const t=(now-playing)/.54,j=Math.floor(t)
   if(!on||j>=score.length){playing=-1;arc.visible=false;return}
   if(j!==beat){
    beat=j;arc.rotation.z=-j*PI/4;arc.visible=true
    sound('inlay',score[j])
   }
   arc.material.opacity=(score[j].count?.55:.2)*(reduced?.64:1-(t-j))
  }
 }
}
function bell(b,x,y,z,s){
 const r=.216*s
 b.pole(x,y-.05*s,z,.08*s,r*1.16,brass,r*1.05,20)
 b.pole(x,y,z,.33*s,r,jade,r*.77,20)
 b.ball(x,y+.31*s,z,r*.79,.11*s,r*.79,brass,16,6)
 for(const j of [0,.067,.27])b.pole(x,y+j*s,z,.019*s,r*(1.04-j*.72),gold,r*(1.04-j*.72),20)
 for(let i=0;i<10;i++){
  const a=i*PI*.2
  b.ball(x+sin(a)*r*.91,y+.17*s,z+cos(a)*r*.91,.024*s,.036*s,.024*s,gold,6,4)
 }
 b.pole(x,y-.23*s,z,.21*s,.012*s,gold)
 b.ball(x,y-.23*s,z,.04*s,.06*s,.04*s,ruby)
 b.pole(x,y-.44*s,z,.19*s,.044*s,0xde653b,.023*s,8)
}
function blossom(b,x,y,z,s){
 b.pole(x,y,z,.024*s,.27*s,0x43826b,.28*s,16)
 for(let i=0;i<10;i++){
  let u=i*PI/5
  b.rod([x,y+.032*s,z],[x+.18*s*sin(u),y+(.12+(i%2)*.05)*s,z+.18*s*cos(u)],s*.076,.014*s,i%2?0xff9d9b:cream,9)
 }
 b.ball(x,y+.14*s,z,.056*s,.057*s,.056*s,gold,8)
}
function bamboo(b,x,z,h){
 for(let j=0;j<6;j++){
  let y=.3+h*j/6
  b.pole(x,y,z,h/6,.065,j%2?0x598753:0x49804c,.066,10)
  b.pole(x,y,z,.027,.073,0xc4ad59,.072,10)
  if(j<2)continue
  const k=(j%2?1:-1)
  b.rod([x,y,z],[x+k*.43,y+.26,z+.1],.021,.006,0x5e824c,6)
  for(let i=0;i<6;i++){
   let u=x+k*.068*i,v=y+.043*i
   b.tile([u,v,z+.01*i],[u+.16*k,v+.17,z+.06*i],[u+k*(.32-.04*i),v+.34-i*.11,z+.14],[u+.1*k,v,z+.03*i],i%2?0x73ac53:0x448755)
  }
 }
}
export function fittings(b,q){
 if(!q.gua)return
 const h=['math','ward'].includes(q.id)?2.496:3.12,z=h<3?2.94:2.48
 // Lacquer panel, stepped gold frame, brackets, wind bells, tassels.
 for(const [i,w,d,col] of [[0,2.24,.63,ash],[1,2.13,.55,gold],[2,2.07,.49,ink]]){
  b.cub(0,h-.22,z+i*.04,w,d,.07,col)
 }
 for(let side of [-1,1]){
  for(let i=0;i<4;i++){
   b.cub(side*1.45,h-.12+i*.086,z-.15,.31+i*.18,.083,.68,[brass,jade,ruby,gold][i])
  }
  bell(b,side*1.58,h-.77,z+.04,.77)
  b.pole(side*1.58,h-.5,z+.04,.48,.011,brass)
  for(let j=0;j<3;j++){
   let X=side*(3.18+j*.19)
   b.pole(X,.04,2.25,.33,.115,ink,.093,10)
   b.ball(X,.4+j*.064,2.25,.12,.11,.125,j%2?0xd67a3a:0xf1c98d,9,6)
  }
 }
 if(q.id==='jie'||q.id==='he'){
  b.pole(0,.19,.09,.46,1.43,0x446468,1.62,30)
  b.pole(0,.65,.09,.061,1.64,brass,1.62,32)
  b.pole(0,.706,.09,.01,1.5,0x48aaa6,1.5,40)
  for(const [x,z,s] of [[.4,.6,1.56],[-.77,.5,.91],[.87,-.36,.89],[-1.12,.35,.79],[-.4,-.86,1.25]])blossom(b,x,.72,z,s)
  if(q.id==='he'){
   for(const t of [-1,1]){
    b.pole(t*1.28,.71,-.29,1.74,.071,ash,.068)
    b.ball(t*1.28,2.46,-.29,.123,.17,.125,gold)
   }
   b.cub(0,2.27,-.29,3.32,.145,.194,ruby)
   b.cub(0,2.35,-.29,3.5,.035,.22,brass)
   for(let j=-1;j<=1;j++){
    const k=1.48-.2*j
    bell(b,j*.78,1.57,-.29,k)
    b.pole(j*.78,1.95,-.29,.33,.026,gold)
   }
  }else{
   for(let i=0;i<13;i++)bamboo(b,(i%2?1:-1)*(1.74+.73*sin(i*4)),.32-i*.15,1.42+.74*(1+sin(i*5)))
   b.rod([-.8,1.72,-.4],[.27,1.43,.03],.143,.143,0x9b9e52,16)
   b.pole(-.64,.24,-.39,1.39,.149,0x637a3a,.14)
   for(let j=0;j<6;j++)b.ball(.26,.76+j*.11,.054,.019,.056,.021,0xa7fff3,7,5)
  }
 }else if(q.id==='music'){
  b.cub(0,.81,.6,2.25,.16,.78,ash)
  for(let t of [-1,1])b.cub(t*.87,.55,.6,.16,.55,.45,ash)
  for(let j=0;j<12;j++)b.rod([-.98,.921,.38+j*.043],[.98,.953,.38+j*.043],.008,.008,cream,4)
  for(let i=0;i<10;i++){let x=(i-4.5)*.29;b.pole(x,.31,-.88,1.2+.84*cos(i*.4),.113,jade,.116,12);b.pole(x,1.49+.84*cos(i*.4),-.88,.044,.12,gold)}
 }else if(q.id==='li'){
  b.cub(0,.817,.58,1.03,.07,1.03,0xd69d58)
  for(let i=0;i<13;i++)for(let k=0;k<2;k++)b.cub(k?0:.08*(i-6),.857,k?.58+.08*(i-6):.58,k?.96:.008,.009,k?.008:.96,ash)
  for(let i=0;i<17;i++)b.ball((i%6-3)*.08,.876,.58+((i*7)%11-5)*.08,.033,.023,.033,i%2?cream:ink,8,5)
 }else if(q.id==='shu'){
  for(let i=0;i<7;i++){
   b.cub(.45,.88+i*.082,.63,.64,.084,.45,i%2?jade:ink)
   b.cub(.45,.88+i*.082,.858,.56,.056,.014,cream)
  }
  b.pole(-.32,.8,.6,.3,.13,jade,.135,16)
  for(let i=0;i<5;i++)b.rod([-.32,.85,.6],[-.56+i*.107,1.5+.09*sin(i),.5+i*.043],.017,.021,ash)
 }
}
export function plaque(base,a,swap){
 if(!a.gua)return
 const high=a.id!=='math'&&a.id!=='ward'
 const title=decal(a.gua+' · '+a.name,1.96,.45,{font:'bold 154px "Kaiti SC","Songti SC",serif'})
 title.position.set(0,(high?3.12:2.496)-.223,(high?2.48:2.94)+.121)
 const plain=decal(a.name,1.96,.45,{font:'bold 154px "Kaiti SC","Songti SC",serif'})
 plain.position.copy(title.position);base.add(title,plain)
 swap.push(open=>{title.visible=open;plain.visible=!open})
}
export function seal(b,q){
 if(!q.gua)return
 b.pole(0,-.067,0,.065,1.565,ink,1.565,64)
 b.band(0,.005,0,1.47,.022,brass,64)
 b.band(0,.005,0,1.38,.015,brass,64)
 for(let i=0;i<3;i++){
  const z=.39-i*.39
  if(q.yao[i]==='1')b.cub(0,.006,z,1.82,.016,.23,gold)
  else for(const s of [-1,1])b.cub(s*.551,.006,z,.72,.016,.23,gold)
 }
}
