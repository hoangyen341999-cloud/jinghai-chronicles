import {shelfAt} from './skyTerrain.js'
// Geodetic data used by the chart, collision, world mesh, flight and sound.
// The snow massif rises north of the school. Each court has its own island.
const {sin,cos,hypot,min,max,abs}=Math
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
export const bounds={west:-135,east:135,north:-178,south:112}
export const bay={x:-43,z:-114,id:'bay'}
export const regions=[
 {id:'sword',x:-92,z:-63,y:32,r:6.5,radius:30,sign:'剑',name:'照雪剑屿',action:'试剑台',glyph:'blade',color:'#ffad96',view:0,info:'鹤穿云瀑，山悬海上。西北登峰，往东探洞，南下山腹，三条云桥都藏着剑屿的旧事。',route:'direct/sword'},
 {id:'horse',x:98,z:-30,y:5,r:7.2,radius:34,sign:'骑',name:'丹枫马岛',action:'长安击鞠',glyph:'horse',color:'#ffd183',view:.39,info:'枫林尽头，马蹄声渐近。唤马绕岛，或进球场挥上一杖。',route:'course/horse'},
 {id:'ski',x:3,z:-133,y:38,r:6.1,radius:42,sign:'雪',name:'霁云雪山',action:'云岫滑雪',glyph:'ski',color:'#bceaff',view:2.91,info:'选巡山线，经六处分岔滑过七段雪岭，从日照松林到灯火海港。',route:'course/ski'},
 {id:'forge',x:34,z:83,y:15,r:6.7,radius:26,sign:'火',name:'赤霄火山',action:'地火炼器',glyph:'sun',color:'#ff9167',view:0,info:'赤铜炉昼夜不息。借火锤炼寻来的奇珍，把海风与星光铸成随身灵器。',route:'forge'}
].map((a,k)=>({...a,region:true,i:k+13}))
// The sanctuary is explorable coastline, separate from the four siege regions.
export const sanctuary={id:'ling',x:-93,z:62,y:5.4,r:27,radius:31,i:17,region:true,sign:'灵',name:'御灵岛',action:'御兽之门',glyph:'spark',color:'#76f0cf',view:0,route:'ling-gate',
 info:'循琉璃光柱寻找御兽之门。领一枚召唤晶石，缔结野兽或在法阵孵化草丛中的灵兽蛋。'}
export const shores=[...regions,sanctuary]
export const region=id=>shores.find(a=>a.id===id)
export const zoneAt=(x,z,margin=0)=>shores.find(a=>(x-a.x)**2+(z-a.z)**2<(a.radius+margin)**2)
export function islandHeight(x,z,a){
 const u=x-a.x,v=z-a.z,d=hypot(u,v)
 const shore=sin(u*.31+v*.17)*1.42+sin(v*.68-u*.19)*.75+cos(u*.75)*.49
 const surf=ease((d-a.radius*.72+shore)/(a.radius*.28))
 const shape=sin(u*.47)*cos(v*.26)+sin(v*.79-u*.22)*.26+sin(v*1.16+u*.94)*.113
 const q=ease((d-7.7)/6)
 let h=a.y
 if(a.id==='ski'){
  const peak=(x,z,r,h)=>h*max(0,1-hypot(u-x,v-z)/r)**1.32
  const summit=max(peak(-8,-18,18,35),peak(11,-13,14,24),peak(-23,-5,13,25),peak(22,-4,16,19))
  const lee=.55+.35*sin(v*.69+u*.49)+.35*cos(v*.134-u*.86)
  h+=q*(summit+shape*1.3+lee*1.38)-ease((d-8)/30)*23
  h-=ease((v-6)/26)*11
  const shelf=1-ease((hypot(u+8,v+18)-3.54)/4.25)
  h+=(61.7-h)*shelf
 }else if(a.id==='ling'){
  // Flat ritual court, forest clearings and a broken ring of headlands.
  h+=ease((d-11)/8)*(.72*shape+.62*sin(u*.33+.25*v))+
    ease((d-14)/8)*(2+1.5*sin(u*.22+v*.14))-ease((d-20)/8)*6.4
 }else if(a.id==='forge'){
  const rim=hypot(u,v+9)
  h+=ease((d-4)/6)*(.89*shape-13*ease((d-9)/13))+max(0,4.1-abs(rim-5.85)*1.7)*(.92+.1*shape)*max(ease((abs(u)-1.8)/3.2),ease((-v-3)/4))
  h-=max(0,3-rim*.98)
 }else if(a.id==='sword'){
  return a.y+shelfAt(u,v)
 }else{
  h+=q*(shape*.54+sin(u*.21+.25*v)*.72+(1.5-.1*v)*ease((d-14)/8))
  h-=ease((d-18)/15)*3.6
 }
 return h-(h+5)*surf
}
export function landAt(x,z){
 for(const a of shores){
  if(abs(x-a.x)>a.radius+3||abs(z-a.z)>a.radius+3)continue
  if((x-a.x)**2+(z-a.z)**2>(a.radius+3)**2)continue
  return islandHeight(x,z,a)
 }
 return null
}

const sky=region('sword')
export function skyFloor(x,z,y=Infinity){
 const u=x-sky.x,v=z-sky.z
 if(u*u+v*v>(sky.radius+3)**2)return null
 return max(.12,sky.y+shelfAt(u,v,y-sky.y)+.055)
}
