import * as T from 'three'
import {Batch} from './craft.js'
import {cord} from './skyAnimals.js'
import {animalModel} from './beastModels.js'
import {clamp,TAU,mix} from './atlas.js'
const {sin,cos,PI}=Math
const warm=0xfff3dc,gold=0xffcd64,ink=0x232030,red=0xc43b29
const part=(parent,x=0,y=0,z=0)=>{
 const g=new T.Group()
 g.position.set(x,y,z);parent.add(g)
 return g
}

// A snow hare and a brush-tailed spirit fox. The ears, gaze, feet and tails
// articulate independently, so resting, running and hovering read differently.
function smallAnimal(id){
 const bunny=id==='rabbit'
 const root=new T.Group(),body=part(root,0,bunny?.255:.295,0)
 const head=part(body,0,.125,bunny?-.132:-.216)
 const fur=bunny?0xf2e7ff:0xd6531e,light=bunny?0xfff9fc:0xf9ac64,dark=bunny?0x916097:0x7b2210
 const belly=new Batch(),mask=new Batch(),eyes=new Batch()
 const legs=[],ears=[],tails=[]
 belly.ball(0,0,.058,.172,.185,bunny?.243:.315,fur,20,14)
 belly.ball(0,-.038,.035,.16,.157,bunny?.245:.31,warm,20,14)
 belly.ball(0,.014,-.128,.173,.18,.17,warm,18,12)
 for(let i=0;i<13;i++){
  const t=i/12,x=.127*cos(PI*t)
  cord(belly,[[x,.073,-.23],[x,.019,-.277],[x*1.13,-.12-.045*sin(t*PI),-.282],[x*1.3,-.16-.08*sin(t*PI),-.264]],[.022,.04,.026,.001],i%2?warm:light,7)
 }
 belly.pole(0,.045,-.145,.026,.18,gold,.18,24)
 belly.pole(0,.033,-.145,.058,.177,bunny?0xb04579:0x066b75,.177,24)
 belly.ball(0,.024,-.342,.028,.028,.02,gold)
 belly.ball(0,-.034,-.35,.044,.042,.039,0xefba4b,16,10)
 belly.ball(0,-.03,-.386,.02,.019,.009,bunny?0xd361b2:0x27ead4)
 mask.ball(0,.024,0,.196,.177,.165,fur,30,21)
 mask.ball(0,-.052,-.011,.163,.121,.165,warm,24,16)
 const eye=part(head)
 for(const d of [-1,1]){
  mask.ball(d*.08,-.046,-.069,.106,.081,.106,warm,17,11)
  for(let i=0;i<5;i++){
   const u=.02*i
   cord(mask,[[d*.105,.037-u,-.081],[d*.167,.054-u,-.081],[d*.23,.047-u,-.065],[d*(.245+u*.53),.074-u*1.37,-.024]],
    [.04,.044,.022,.001],i<2?light:warm)
  }
  // Tufts edging the eyebrows and the inner cheek.
  cord(mask,[[.048*d,.059,-.142],[.094*d,.083,-.143],[.134*d,.085,-.109],[.17*d,.091,-.063]],[.002,.009,.008,.001],dark,6)
  eyes.ball(.081*d,.016,-.149,.036,.041,.027,ink,20,15)
  eyes.ball(.081*d,.015,-.159,.031,.036,.022,bunny?0x713466:0x186f77,18,14)
  eyes.ball(.081*d,.023,-.165,.019,.027,.02,0x1b1024,16,10)
  eyes.ball(.081*d+.008,.031,-.183,.009,.009,.006,0xfff7f4)
  eyes.ball(.081*d-.009,.001,-.181,.004,.004,.005,warm)
  mask.ball(.115*d,-.039,-.16,.032,.015,.016,bunny?0xf2b5d3:0xf2b397)
  mask.ball(d*.03,-.06,-.139,.058,.047,.063,0xfff9f5,16,10)
  cord(mask,[[0,-.066,-.206],[d*.017,-.08,-.202],[d*.032,-.081,-.197],[d*.049,-.075,-.192]],[.002,.003,.003,.001],ink,6)
  const ear=part(head,d*.094,.136,.012),e=new Batch()
  let tip=bunny?.39:.229
  const path=(x,y,z)=>[d*x,y*tip,z]
  cord(e,[path(0,-.19,0),path(.019,.13,0),path(.038,.52,.01),path(.047,.88,.012),path(.046,1,.01)],
   bunny?[.044,.054,.059,.035,.002]:[.077,.081,.054,.024,.001],fur,16,.62)
  cord(e,[path(0,.006,-.034),path(.021,.26,-.035),path(.036,.57,-.024),path(.041,.88,-.005)],
   bunny?[.013,.031,.031,.002]:[.038,.047,.024,.001],bunny?0xffade2:0x7f3528,13,.42)
  if(!bunny)cord(e,[path(.044,.72,.013),path(.047,.9,.014),path(.046,1.01,.01)],[.038,.024,.001],0x4e221d,10,.59)
  ear.add(e.mesh());ears.push({d,ear})
  for(const front of [-1,1]){
   const foot=part(body,.104*d,0,front*(bunny?.137:.18)),b=new Batch(),h=bunny?.215:.258
   b.ball(0,-.069,0,front===1?.086:.057,.126,front===1?.103:.061,fur,14,9)
   b.pole(0,-h,.003,.167,.052,bunny?warm:dark,.049,10)
   b.ball(0,-h,-.021,.057,.042,bunny?.09:.076,warm,14,9)
   foot.add(b.mesh());legs.push({d,foot,front})
  }
 }
 mask.ball(0,-.055,-.201,.021,.014,.014,bunny?0xe995ae:ink)
 mask.ball(0,.096,-.16,.014,.027,.008,gold)
 mask.ball(0,.098,-.17,.009,.016,.006,bunny?0xde61c5:0x26e8cd)
 for(let i=-1;i<=1;i++)cord(mask,[[0,.142,0],[i*.02,.196,.011],[i*.057,.222,.058],[i*.063,.231,.077]],[.045,.034,.011,.001],light)
 if(bunny)belly.ball(0,.041,.294,.095,.09,.087,warm,16,12)
 else for(let i=-1;i<=1;i++){
  const tail=part(body,.074*i,0,.262),b=new Batch()
  cord(b,[[0,0,0],[0,.049,.117],[0,.133,.246],[0,.27,.347],[0,.37,.347],[0,.39,.341]],
    [.035,.076,.104,.108,.097,.089],i?0xe47131:0xc34b1c,16)
  cord(b,[[0,.334,.351],[0,.39,.343],[0,.451,.318],[0,.517,.265],[0,.562,.274]],
    [.091,.098,.073,.04,.001],0xfff3db,16)
  tail.add(b.mesh());tails.push({i,tail})
 }
 body.add(belly.mesh());head.add(mask.mesh());eye.add(eyes.mesh())
 return {root,step(t,dt,v,turn,air,force,still){
  if(still)t=0
  const gait=bunny?Math.max(0,sin(t*7)):sin(t*11)
  body.position.y=(bunny?.255:.295)+.01*sin(t*2.36)+(bunny?.18*gait:.021*(1-gait))*v
  head.rotation.set(.04*sin(t*1.27)+.041+force*.16,.23*sin(t*.86)+.2*turn,.096*sin(t*.74))
  eye.scale.y=1-.98*Math.pow(Math.max(0,cos(t*1.82+2.13)),99)
  for(const {d,ear} of ears){
   ear.rotation.z=-d*((bunny?.18:.53)+.07*sin(t*2.4+d*.32))
   ear.rotation.x=.034-.11*sin(t*1.26+.91*d)+v*.42
  }
  for(const {d,foot,front} of legs)foot.rotation.x=air*.47+v*(bunny?-.51*gait*front:.65*gait*front*d)
  for(const {i,tail} of tails){
   tail.rotation.y=i*.62+.23*sin(3.58*t+i*.6)
   tail.rotation.x=.13*sin(t*2.4+i)+.32*air-.16*i*i
   tail.rotation.z=-i*.19
  }
 }}
}
export function creature(a,halo){
 const model=a.ride?animalModel(a.id,halo,true):smallAnimal(a.id)
 const {root}=model
 root.name='灵兽 · '+a.id
 const float=a.id==='dragon'||a.id==='crane'
 const lift=a.id==='dragon'?2.67:a.id==='crane'?.42:a.id==='pegasus'?.14:0
 return {root,step(t,dt,{x,y,z,yaw,scale=1,speed=0,air=0,glow=0,still=false}){
  if(still)t=0
  const k=a.scale*scale
  root.scale.setScalar(k)
  root.position.set(x,y+k*(lift+(float?.103*sin(t*2.52):air*.054*sin(t*3))),z)
  root.rotation.set(0,yaw,0)
  model.step(t,dt,speed,.38*sin(t*.84),float?1:air,glow,still)
 },dispose(){
  model.dispose?.()
  for(const w of model.wings||[])w.skeleton?.dispose()
 }}
}
