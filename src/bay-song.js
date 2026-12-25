import * as T from 'three'
import {Batch} from './craft.js'
import {TAU,clamp} from './atlas.js'
import {makeWhale} from './celestial.js'
const {cos,sin,hypot,atan2}=Math
// Three different silhouettes allow the puzzle to be played without sound or colour.
export const voices=[
 {id:'shell',x:-2.92,z:2.55,y:2.24,k:0xff8688,pitch:2,name:'贝',n:1},
 {id:'pearl',x:3.18,z:2.13,y:2.56,k:0xb2fcff,pitch:6,name:'珠',n:2},
 {id:'fin',x:-.1,z:-1.63,y:1.76,k:0xffdb6d,pitch:9,name:'鳍',n:3}
]
export function bellTrail(){
 let score=[],order=[0,2,1],solved=false
 const reset=(day=0)=>{
  const i=Math.abs(day%3)
  order=[i,(i+2)%3,(i+1)%3];score=[];solved=false
 }
 return {reset,get order(){return order},get count(){return score.length},get solved(){return solved},
  strike(i){
   if(solved)return 'again'
   if(score.includes(i))return 'known'
   if(order[score.length]!==i)return 'hint'
   score.push(i);solved=score.length===3
   return solved?'whale':'note'
  }}
}
export function songStones(scene,halo,sfx){
 const track=bellTrail(),shrines=[]
 let star=null,goal=-1,travel=false,appeared=-1,trackUntil=0,lastTime=0,delay=0,chime=0
 for(let q of voices){
  const b=new Batch()
  const spire=new Batch()
  spire.pole(q.x,-.15,q.z,.5,.48,0x505969,.43,8)
  spire.pole(q.x,.27,q.z,q.y-.9,.24,0x326163,.139,8)
  for(let j=0;j<5;j++)spire.pole(q.x,q.y-.92+j*.083,q.z,.057,.22+j*.025,0xd7a560,.239+j*.025,8)
  scene.add(spire.mesh(undefined,false,false))
  const ring=(r,k,thick)=>b.path(Array.from({length:49},(_,j)=>[r*cos(j*TAU/48),r*sin(j*TAU/48),0]),thick,k)
  ring(.415,q.k,.018);ring(.47,0xa86537,.011)
  for(let j=0;j<q.n;j++)b.ball((j-(q.n-1)*.5)*.137,.566,0,.044,.044,.044,q.k,9,5)
  if(q.n===1){
   for(let j=-5;j<=5;j++){
    const th=j*.216
    b.rod([0,-.18,0],[.32*sin(th),.37*cos(th)-.139,0],.012,.045,q.k,6)
   }
  }else if(q.n===2)b.ball(0,0,0,.217,.217,.19,q.k,24,14)
  else for(let s of [-1,1]){
   b.tile([0,0,0],[.235*s,.19,0],[.29*s,-.024,.01],[0,-.107,0],q.k)
   b.rod([0,-.18,0],[.127*s,.073,0],.035,.056,q.k)
  }
  const m=b.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}),false,false)
  const g=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,blending:T.AdditiveBlending,fog:false,opacity:.48,color:q.k,depthWrite:false}))
  g.scale.setScalar(2.9);m.add(g);scene.add(m)
  const wave=new T.Mesh(new T.RingGeometry(.94,1,64),new T.MeshBasicMaterial({color:q.k,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  wave.rotation.x=-Math.PI/2;wave.position.set(q.x,q.y,q.z);scene.add(wave)
  shrines.push({q,m,g,wave,time:-5})
 }
 function mark(eye){
  const id=track.order[track.count],q=voices[id]
  if(!q)return {done:true}
  const d=hypot(eye.x-q.x,eye.z-q.z,eye.y-q.y)
  return {id,q,d,near:d<3.38,auto:travel,count:track.count,line:track.order.map(j=>voices[j].name).join(' · ')}
 }
 function answer(eye,p){
  const q=mark(eye)
  if(q.done){trackUntil=lastTime+10;look(p,eye,star.group.position);return '镜头跟随星鲸 · 拖动可停止'}
  if(!q.near){
   travel=!travel
   if(travel)look(p,eye,q.q)
   return travel?'跟着光游，移动即可停下':'已停下'
  }
  const status=track.strike(q.id)
  travel=false
  if(status==='note'||status==='whale'){
   shrines[q.id].time=lastTime
   sfx('bayTone',q.q.pitch)
   if(status==='whale'){
    if(!star){
     star=makeWhale()
     star.group.scale.setScalar(.39);scene.add(star.group)
    }
    star.group.visible=true;appeared=lastTime;delay=1.07;chime=0
    trackUntil=lastTime+8;star.group.position.set(3.4,7.18,.71);look(p,eye,star.group.position)
    return 'whale'
   }
   return '第'+track.count+'声 · '+q.q.name+'　下一处是「'+voices[track.order[track.count]].name+'」'
  }
 }
 function look(p,eye,pt){
  p.view=atan2(eye.x-pt.x,eye.z-pt.z)
  p.pitch=clamp(atan2(pt.y-eye.y,hypot(pt.x-eye.x,pt.z-eye.z)),-1.3,1.3)
 }
 function follow(eye,p){
  if(track.solved&&lastTime<trackUntil){look(p,eye,star.group.position);return false}
  const next=mark(eye)
  if(!travel||next.done)return
  if(next.d<2.33){travel=false;return}
  look(p,eye,next.q);return true
 }
 return {mark,answer,follow,cancel(){travel=false;trackUntil=0},reset(day){
   track.reset(day);appeared=-1;travel=false;delay=0
   if(star)star.group.visible=false
   for(const o of shrines)o.time=-5
  },
  step(t,eye,still){
   const dt=t-lastTime;lastTime=t
   goal=track.order[track.count]
   for(let [i,{q,m,g,wave,time}] of shrines.entries()){
    const age=t-time,u=still?0:t
    m.position.set(q.x,q.y+.084*sin(u*1.67+i),q.z)
    m.rotation.y=atan2(eye.x-q.x,eye.z-q.z)
    g.material.opacity=i===goal?.62+.23*cos(3*u):.19
    m.scale.setScalar((i===goal?1.08:.74)+(still?0:Math.max(0,.76-age)*.31))
    wave.visible=age>=0&&age<1.6&&!still
    if(wave.visible){wave.scale.setScalar(.29+2.74*age);wave.material.opacity=.81-.5*age}
   }
   if(!track.solved||!star)return
   const age=t-appeared,f=still?.81:age*.109+.81
   star.group.position.set(5.34*cos(f),7.22+.48*sin(f*1.71),2.93-3.06*sin(f))
   star.group.rotation.set(0,atan2(-3.06*cos(f),5.34*sin(f)),.077*cos(2*f),'YXZ')
   star.step(t,still?0:Math.max(0,.72-age*.32),still)
   if(delay>0){
    delay-=dt
    if(delay<=0){
     if(chime<3){sfx('bayTone',voices[track.order[chime++]].pitch);delay=.46}
     else sfx('whale')
    }
   }
  }}
}

