import * as T from 'three'
import {Batch,gold,cream,ruby} from './craft.js'
import {mix,clamp} from './atlas.js'
import {fovTangent as f} from './bow-rules.js'

// Coordinates are camera-relative. The shaft rests outside the closed fingers.
// The bowstring and the back of the shaft use the very same nocking point.
export function bowRig(){
 const b=new Batch()
 for(let s of [-1,1]){
  let list=[[0,0,0],[.02,s*.15,-.033],[.062,s*.28,-.031],[.1,s*.58,.14],[.097,s*.72,.12],[.116,s*.821,.09]]
  for(let i=1;i<list.length;i++)b.rod(list[i-1],list[i],.044-i*.0055,.041-i*.006,i===2||i===5?gold:0x722e1e,10)
  for(let k=0;k<3;k++){
   const u=.18+k*.256
   const at=v=>[mix(.062,.1,v),s*mix(.28,.58,v),mix(-.031,.14,v)]
   b.rod(at(u),at(u+.019),.032-u*.008,.032-u*.008,gold,9)
   b.rod(at(u+.047),at(u+.058),.032-u*.008,.032-u*.008,cream,9)
  }
  b.ball(.12,s*.82,.092,.022,.023,.024,0x54b0a8)
  for(let j=0;j<5;j++)b.pole(.007,j*.032*s,-.023,.009,.04,0xcea251,.04)
 }
 b.rod([-.48,-.32,.58],[0,-.025,0],.108,.066,0x133f51,12)
 b.rod([-.225,-.168,.27],[0,0,0],.089,.07,0x733520,10)
 b.rod([-.079,-.062,.11],[-.061,-.043,.07],.088,.084,gold,10)
 for(let j=0;j<3;j++){
  const p=u=>[-.225+.146*u,-.168+.106*u,.27-.16*u],u=j*.157
  b.rod(p(u),p(u+.037),.091-u*.018,.09-u*.018,gold,10)
 }
 b.ball(-.089,-.108,.198,.044,.039,.028,0x4f928f,10,6)
 b.ball(0,0,0,.081,.105,.087,0x82472c)
 for(let j=0;j<3;j++)b.ball(.048,j*.037-.025,.026,.041,.015,.048,0xb57643)
 const rest=new T.Vector3(.193,.154,0)
 b.rod([.031,.143,0],[.204,.143,0],.011,.007,gold,9)
 b.rod([.044,.103,0],[.153,.139,0],.012,.005,0x733520,8)
 let e=b.mesh()
 let strings=[]
 for(let i of [-1,1]){
  let q=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(.116,.821*i,.09),rest.clone()]),new T.LineBasicMaterial({color:0xeacdaf}))
  e.add(q);q.frustumCulled=false;strings.push(q)
 }
 const stick=new Batch()
 stick.rod([0,0,.41],[0,0,-.48],.009,.008,0xb0793c)
 stick.rod([0,0,-.46],[0,0,-.57],.023,.001,0xffe8a2,5)
 for(let s of [-1,1])stick.tile([0,0,-.438],[s*.046,0,-.441],[0,.006,-.57],[0,-.012,-.504],s<0?0xc48532:0xffd684)
 for(let j=0;j<5;j++)stick.rod([0,0,-.387-.012*j],[0,0,-.395-.012*j],.011,.012,j%2?gold:ruby,9)
 for(let s of [-1,1]){
  stick.tile([0,0,.239],[s*.032,0,.286],[s*.035,0,.384],[0,0,.373],s>0?cream:ruby)
  stick.tile([0,0,.24],[0,s*.026,.285],[0,s*.029,.385],[0,0,.37],ruby)
 }
 stick.rod([0,0,.383],[0,0,.405],.012,.011,gold,10)
 const dart=stick.mesh()
 e.add(dart)
 const origin=new T.Vector3(),target=new T.Vector3(),up=new T.Vector3(0,1,0)
 const axis=new T.Matrix4(),tip=new T.Vector3()
 function pose(g,aim,power,aspect){
  const small=clamp((1.25-aspect)*1.4)
  const low=g.count>1
  const kick=clamp(g.delay/.228)
  const scale=low?.411-.052*small:.735-.229*small
  const x=(low?-.624:-.584)+.065*aim.x+.127*small
  const y=(low?-.807:-.424-.069*small)+.075*power+.052*aim.y-.028*kick
  origin.set(x*aspect*f*1.26,y*f*1.26,-1.26)
  target.set(aim.x*aspect*f*8,aim.y*f*8,-8)
  axis.lookAt(origin,target,up)
  e.quaternion.setFromRotationMatrix(axis)
  e.rotateZ((low?.41:.224)-.08*power+.025*kick-.064*small)
  e.scale.setScalar(scale)
  e.position.copy(rest).multiplyScalar(-scale).applyQuaternion(e.quaternion).add(origin)
  const draw=kick?.041*kick*Math.sin(29*kick):.441*power
  const nock=.244+draw
  for(const q of strings){
   const points=q.geometry.attributes.position
   points.setXYZ(1,rest.x,rest.y,nock)
   points.needsUpdate=true
  }
  dart.position.copy(rest);dart.position.z=nock-.41
  dart.visible=!kick&&g.quiver>0
  tip.set(0,0,nock-.98).multiplyScalar(scale).applyQuaternion(e.quaternion).add(origin)
  return {x:tip.x/(-tip.z*aspect*f),y:tip.y/(-tip.z*f)}
 }
 return {e,pose}
}
