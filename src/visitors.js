import * as T from 'three'
import {disposeTree} from './craft.js'
import {castById} from './cast.js'
import {createHero} from './hero.js'
import {mounts} from './mounts.js'
import {flyingBlade} from './travel.js'
import {angleDiff} from './journey.js'
import {beastOf} from './beastLore.js'
import {animalModel} from './beastModels.js'
import {haloTexture} from './beastLight.js'
import {floor,clamp} from './atlas.js'
import {lotusLights} from './vault-field.js'
import {padAt} from './twin-flame.js'
import {cleanWings,createWings} from './wing-kit.js'

export function peerWings(q,m){
 if(m.mode!=='wing'||q.wingPacket===m)return
 q.wingPacket=m
 const design=cleanWings(m.wing),key=JSON.stringify(design)
 if(q.wingKey===key)return
 q.hero.attachWings(createWings(design,{compact:true}))
 q.wingKey=key
}

// Remote riders share the real saddle and gait, but skip trails, spells,
// dynamic reins, extra wing bones and shadows. Retain only one beast per peer.
function release(q){
 if(!q.spirit)return
 const {root,dispose}=q.spirit
 q.group.remove(root);dispose?.();disposeTree(root);q.spirit=null
}
export function peerMount(q,m,t,dt,reduced,d){
 const kind=beastOf(m.mode)?.id
 if(q.kind!==kind){
  release(q)
  q.hero.group.position.y=0
  q.kind=kind;q.nextPose=0
  if(kind){
   q.spirit=animalModel(kind,kind==='dragon'?haloTexture():null,true)
   q.group.add(q.spirit.root)
  }
 }
 if(!kind)return false
 if(q.nextPose>t)return true
 q.nextPose=t+(d>36?1/12:d>18?1/24:0)
 const time=reduced?0:t,v=m.run
 const air=clamp((m.y-floor(m.x,m.z,m.y)-.027)*1.14)
 const lift=reduced?0:kind==='qilin'?.041*v*(1-Math.cos(time*11.561))+.026*air*Math.sin(time*3.4):
  kind==='crane'?.114*Math.sin(time*3.38-.96):kind==='pegasus'?.102*Math.sin(time*3.77-.92):.118*Math.sin(time*2.16-.62)
 q.hero.group.position.y=q.spirit.root.position.y=lift
 q.spirit.step(time,dt,v,0,air,0,reduced)
 q.hero.step(time,0,0,dt,0,false,{activity:kind,speed:v,turn:0,air,reduced})
 return true
}

function nameplate(name){
 const c=document.createElement('canvas')
 const ctx=c.getContext('2d')
 const font='600 38px "Songti SC",serif'
 ctx.font=font
 c.width=Math.ceil(ctx.measureText(name).width)+58;c.height=68;ctx.font=font
 ctx.fillStyle='#042735db';ctx.strokeStyle='#f4d794';ctx.lineWidth=2
 ctx.beginPath();ctx.roundRect(1,1,c.width-2,66,32);ctx.fill();ctx.stroke()
 ctx.fillStyle='#fff1c0';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(name,c.width/2,36)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const label=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
 label.scale.set(c.width/185,c.height/185,1)
 return label
}
export function visitors(scene){
 const friends=new Map()
 return (peers,p,t,dt,reduced)=>{
  for(const [id,q] of friends){
   if(peers.some(m=>m.uid===id))continue
   scene.remove(q.group);release(q);q.hero.attachWings(null);disposeTree(q.group);friends.delete(id)
  }
  for(const m of peers){
   let q=friends.get(m.uid)
   if(!q){
    const face=castById(m.avatar)?.face
    const suit={bareCape:!!face,costume:'sail',modes:{visage:{face}}}
    const hero=createHero(m.color,suit),label=nameplate(m.name),group=new T.Group()
    group.name='traveler-'+m.uid
    group.position.set(m.x,m.y,m.z);group.rotation.y=m.yaw
    group.add(hero.group,label);scene.add(group)
    q={hero,group,label,suit,avatar:m.avatar};friends.set(m.uid,q)
   }
   const {group,hero,label}=q
   const d=Math.hypot(m.x-p.x,m.y-p.y,m.z-p.z)
   // Separate people who used the same arrival point. No position change is sent to the peer.
   const spread=Math.max(0,1-d/1.35)
   const offset=spread*(peers.indexOf(m)%2?1:-1)*(1.3+Math.floor(peers.indexOf(m)/2)*.95)
   const gx=m.x+offset*Math.cos(p.view),gz=m.z-offset*Math.sin(p.view)
   group.visible=m.mode!=='away'&&m.mode!=='dive'&&d<84
   if(!group.visible)continue
   const at=group.position,k=Math.hypot(gx-at.x,m.y-at.y,gz-at.z)>7?1:1-Math.exp(-13*dt)
   at.x+=(gx-at.x)*k;at.y+=(m.y-at.y)*k;at.z+=(gz-at.z)*k
   group.rotation.y+=angleDiff(m.yaw,group.rotation.y)*k
   const horse=m.mode==='horse',blade=m.mode==='sword',fly=m.mode==='wing'
   peerWings(q,m)
   if(horse&&!q.pony){q.pony=mounts(m.coat);group.add(q.pony.group)}
   if(blade&&!q.blade){q.blade=flyingBlade();group.add(q.blade.group)}
   if(q.pony)q.pony.group.visible=horse
   if(q.blade)q.blade.group.visible=blade
   if(horse){q.pony.coat(m.coat);q.pony.step(t,dt,'horse',m.run,0,0,reduced)}
   if(blade)q.blade.step(t,m.run)
   label.position.y=beastOf(m.mode)?3.23:horse?3.07:padAt(m)>=0?2.97:m.mode==='sit'?1.6:2.4
   label.material.color.set(m.wave?0xffbc78:0xffffff)
   const size=Math.min(4,Math.max(1,d/10))
   label.scale.set(label.material.map.image.width/185*size,68/185*size,1)
   hero.group.visible=true
   if(m.avatar!==q.avatar){
    const face=castById(m.avatar)?.face
    q.avatar=m.avatar;q.suit.bareCape=!!face
    hero.setFace(face)
   }
   hero.change(m.color)
   if(m.lantern||q.lights){
    q.lights??=lotusLights(group)
    q.lights(null,reduced?0:t,!!m.lantern)
   }
   if(peerMount(q,m,t,dt,reduced,d))continue
   hero.group.position.y=m.mode==='boat'?.74:0
   hero.step(t,fly?0:m.run,fly?1:0,dt,0,false,{activity:m.mode,speed:m.run,gesture:m.wave?'wave':'',reduced,
    motion:fly?{action:'glide',grounded:false}:undefined})
  }
 }
}
