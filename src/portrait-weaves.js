import * as T from 'three'
import {Batch} from './craft.js'
import {hasPlate} from './full-plates.js'

const {sin,cos,PI,pow,abs,max}=Math
const TAU=PI*2

// Measurements in head-local mm. Hair falls down the back, then one or both
// shoulders. Negative X points to the right in the portrait camera.
// width at shoulders, length, side drift, wave, shoulder locks [side, radius, length]
const lengths={
 M01:[161,1040,-143,22,[[-1,22,680]]],
 M04:[183,981,277,38,[[1,16,489],[-1,12,451]]],
 M05:[110,756,47,11,[]],
 M06:[152,810,31,23,[[1,27,704],[-1,13,454]]],
 M07:[126,1024,86,17,[[1,10,498]]],
 M09:[126,835,23,11,[]],
 F03:[146,1356,23,34,[]],
 F01:[109,690,-24,21,[[1,56,700]]],
 F10:[151,1080,162,23,[[1,31,614]]],
 N01:[133,712,26,13,[]],
 N02:[115,660,64,15,[[1,12,512]]],
 N04:[168,1048,178,22,[[1,16,630]]],
 N05:[162,930,141,32,[[1,18,512]]],
 N07:[119,664,44,9,[]],
 N09:[124,742,16,10,[[-1,10,527]]],
 B02:[129,823,-43,18,[[1,16,496]]],
 B06:[109,868,15,9,[[-1,41,798]]],
 B07:[134,785,70,26,[[1,31,686]]],
 B10:[122,920,37,14,[[1,14,705]]]
}
// Taper every tuft before its individual end. Fine strands spanning the gaps
// between tapered clumps keep the ends soft without alpha sorting or cards.
export function downHair(style,{lock,spline,rng,noise,s}){
 const profile=lengths[style.name]
 if(!profile||(!hasPlate(style.id)&&style.name!=='F03'))return false
 const [width,length,sway,wave,front]=profile
 const pony=style.back==='pony',silk=wave>20
 const featured=['M04','N04','F03'].includes(style.name)
 const main=featured?29:width>138?22:17,count=main+(featured?54:silk?36:20)
 for(let j=0;j<count;j++){
  const fly=j>=main
  const edge=fly?noise()*2:(j/(main-1)-.5)*2
  const k=abs(edge),x=width*edge+noise()*13,z=noise()*(fly?106:72)
  const lengthScale=1+.28*noise()-.13*k-(fly?.04:0)
  const end=-length*lengthScale
  const plume=(fly?1.35:1)*sway*(1+.89*noise())
  const tip=x*1.27+plume+noise()*(fly?114:59)
  const top=pony?[[x*.13,191,66+z*.42],[x*.23,239,89+z*.62],[x*.41,212,162+z*.6]]:
   [[x*.4,184,72+z*.64],[x*.62,115,137-30*k+z*.51]]
  const q=spline([...top,
   [x*.86,21,159-k*43+z*.61],[x*.93,-63,148-k*28+z*.7],
   [x+plume*.08,-156,176-k*9+z*.82],
   [x*1.06+plume*.19,-236,213+z*.87],
   [x*1.11+plume*.5,-315,247+z],
   [x*1.17+plume*.76,-342+(end+342)*.28,273+z*1.15],
   [x*1.21+plume*.98,-342+(end+342)*.56,284+z*1.35],
   [tip,-342+(end+342)*.85,286+z*1.2],[tip+noise()*57,end,275+z*1.34]
  ])
  const phase=rng()*TAU,crest=edge*1.71,span=fly?.32+1.12*rng():19+12*rng()
  lock(t=>{
   const p=q.getPoint(t),drift=s((t-.14)*1.9)*wave
   if(style.name==='F03'){
    const turn=(p.y+204)*.026+edge*.93
    const height=s((-p.y-56)/272)
    p.x+=drift*(.51*sin(23*t+crest)+.28*cos(27*t+phase))+height*(29*sin(turn)+13*cos(turn*1.31+phase))
    p.z+=drift*(.36*cos(23*t+crest))+height*(26*cos(turn)+11*sin(turn*.95+phase))
   }
   if(style.name==='M04')p.x+=s((t-.23)*3)*max(0,edge)*167*sin(PI*t)
   p.x+=drift*(sin(t*11+crest)*1.02+.42*sin(23*t+phase)+.19*sin(35*t+phase))
   p.z+=drift*(.83*sin(11*t+crest+1.6)+.35*sin(t*21+phase))
   return p
  },t=>span*(.55+.45*s(t*4))*max(.004,1-pow(t,1.95))**.88,
    {m:fly?3:featured?7:6,n:style.name==='F03'?(fly?52:68):featured?(fly?32:44):fly?25:30,flat:fly?.76:featured?.82:.94,swing:(fly?.83:.59)+.11*rng(),value:fly?1.32:.59+.58*rng()})
 }
 // Separate lightweight locks over the collar from the main cascade. The
 // negative swing code keeps these in front of the clavicle while running.
 for(const [side,r,L] of front){
  const core=r>35?10:r>18?7:4
  const cnt=core+(r>20?12:7)
  for(let j=0;j<cnt;j++){
   const a=TAU*j/core,fly=j>=core,phase=TAU*rng()
   const x=cos(a)*r*.68+noise()*10,z=sin(a)*r*.45+noise()*9
   const end=-L*(1+.28*noise())
   const q=spline([
    [side*(91+.5*x),82,65+z],[side*(115+.66*x),-27,71+z],
    [side*(126+.84*x),-91,39+z],[side*(135+x),-143,-12+z],
    [side*(148+x),-194,-105+z],[side*(161+x),-258,-162+z],
    [side*(171+x),-330,-195+z],[side*(167+x*1.2),-330+(end+330)*.36,-216+z],
    [side*(165+x*1.23),-330+(end+330)*.71,-226+z],
    [side*(172+x*1.57),end,-230+z+noise()*21]])
   const root=fly?.55+rng()*.74:r*.42+3
   lock(t=>{
    const p=q.getPoint(t),amp=s((t-.15)*1.61)*wave
    p.x+=side*amp*(.88*sin(13*t+1.8)+.32*sin(t*20+phase))
    p.z+=amp*(.33*cos(13*t)+.33*sin(t*19+phase))
    return p
   },t=>root*(.79+.21*s(t*4))*max(.002,1-t**3)**.82,
    {m:fly?3:6,n:fly?32:40,swing:fly?-.38:-.24,value:fly?1.4:.69+.54*rng()})
  }
 }
 return true
}

// A subtle crown of loose hairs breaks the helmet edge of the swept paths.
// Different seeds are deliberate, so family resemblances do not copy wisps.
export function wisps(style,{lock,comb,rng,noise,s}){
 if((!hasPlate(style?.id)&&style?.name!=='F03')||['official','sage'].includes(style.pin))return
 const loose=['swallow','dragon','ronin','frost','ocean','traveler','guard','flame'].includes(style.pin)
 const lift=loose?10:6
 for(let i=0;i<(loose?21:14);i++){
  const side=i%2?1:-1,a=side*(.21+rng()*.65)
  const start=.19+rng()*.21,span=.32+.22*rng(),h=lift*(.44+.85*rng())
  const b=noise()*.11
  lock(t=>comb(a+b*t,start+t*span,5+(h+5)*sin(t*PI)**1.2),
   t=>.06+.46*sin(PI*t)**.92,{m:3,n:10,value:1.22+rng()*.65})
 }
 // Narrow temple curls frame the ear but never cross a pupil.
 for(const side of [-1,1])for(let j=0;j<(loose?4:2);j++){
  const x=side*(103+8*rng()),z=-78+noise()*22
  const end=-79-87*rng(),phase=rng()*TAU,drift=side*(loose?81:22)*rng()
  lock(t=>{
   const p=comb(side*.9,.34*(1-t),11)
   p.x+=s(t*3)*(x-p.x+side*lift*sin(10*t+phase)+drift*t*t)
   p.z+=s(t*3)*(z-p.z+lift*.71*cos(7*t+phase))
   p.y+=s(t*2)*(end*t+84*(1-t)-p.y)
   return p
  },.34+rng()*.41,{n:15,m:3,value:1.28+rng()*.59,swing:loose?.32:.13})
 }
}

// The hinge is the earlobe. Both drops are one small batch that can swing
// with footsteps and disappear when the player picks a different accessory.
const earDesign={
 F03:[91,0xb5e0de,0xd7b780,'pearl'],F02:[58,0xc03932,0x9f7038,'fire'],F04:[42,0x1881ba,0xcaa456,'blue'],
 F05:[97,0xf7aa25,0xf1bb4f,'flower'],F08:[62,0xf0d9e5,0xdbc18f,'rose'],
 N02:[96,0xdd2f32,0xd09a43,'red'],N04:[43,0xb7ddee,0xcfdaeb,'ice'],
 N06:[56,0xc62326,0xd1a449,'red'],N09:[93,0xe5b25f,0xdbad59,'stars'],
 B01:[77,0xc5d5b6,0xd5ab69,'jade'],B06:[54,0xf1e8da,0xd6b26e,'pearl']
}
export function drops(style){
 const design=earDesign[style?.name]
 if(!design)return null
 const [l,hue,metal,kind]=design
 const b=new Batch(),warm=0xffe6ad
 for(const sign of [1,-1]){
  const p=t=>[sign*(107+12*t+3*sin(PI*t)),-l*t,-15-19*t]
  const f=(t,r,c)=>b.ball(...p(t),r,r,r,c,9,6)
  b.rod([sign*103,2,-12],p(.08),1.3,1.3,metal)
  f(0,4.7,metal)
  for(let j=0;j<8;j++)b.rod(p(j/8),p((j+1)/8),1.04,1.04,j%2?metal:warm,5,false)
  if(kind==='flower'||kind==='stars'||kind==='fire'){
   const [x,y,z]=p(.29)
   const n=kind==='stars'?8:6
   const r=kind==='fire'?6:9
   for(let j=0;j<n;j++){
    const a=TAU*j/n
    b.ball(x+r*cos(a),y+r*sin(a),z,4.8,4.5,3.1,j%2?warm:metal,7,5)
    b.rod([x,y,z],[x+r*cos(a),y+r*sin(a),z],2.5,1.6,metal,5,false)
   }
   b.ball(x,y,z-3,5.3,5.3,4.1,hue)
   f(.53,4,metal);f(.68,4,hue)
  }else if(kind!=='blue'){
   f(.22,2.9,metal);f(.43,3.6,hue);f(.62,2.9,warm)
  }
  const r=kind==='blue'?8:kind==='ice'?4.6:kind==='fire'||kind==='red'?8:6.3
  const [x,y,z]=p(1)
  b.rod([x,y+r*2.26,z],[x,y,z],1.1,r,hue,10,false)
  b.ball(x,y,z,r,r*1.19,r,hue,12,8)
  b.ball(x-2,y+2,z-r,.92,1.35,.8,0xfff7ec,5,4)
 }
 const mesh=b.mesh(new T.MeshPhongMaterial({vertexColors:true,specular:0x908579,shininess:47,side:T.DoubleSide}))
 mesh.name='耳坠'
 return mesh
}

