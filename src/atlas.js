import {cloudsAt} from './cloud-map.js'
import {trigram} from './compass.js'
import {shores as regions,bay,landAt,skyFloor} from './regions.js'
export const TAU=2*Math.PI
export function random(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296}
export const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
export const mix=(a,b,k)=>a+(b-a)*k
export const smooth=t=>clamp(t)**2*(3-2*clamp(t))
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function dateKey(d=new Date()){return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()}
const S=[
 ['li','礼','松下弈','与人对弈',null,null,null,'#9ddfc2','落子留一线，让对手接你的行或列。','六种棋法，解残局、会棋友，也能同席双人。'],
 ['music','乐','听潮阁','古乐与合奏',null,null,null,'#fdaeaf','筝、箫、编钟、琵琶与羯鼓，共谱一曲。','自己写的歌，可以在海上灯会听。'],
 ['archery','射','逐风台','引弓迎战',null,null,null,'#ffac74','算好风向和箭的下坠，一箭破阵。','高处的风旗会告诉你该往哪边瞄。'],
 ['ward','御','归潮阵','布塔守关',null,null,null,'#d2bcff','造塔、布阵，接住一浪高过一浪的潮。','试着留一手，等敌群聚到转角。'],
 ['shu','书','归字帖','墨路与题字',null,null,null,'#f1ce81','以笔为路，拼回汉字，留下自己的墨迹。','每一笔都给下一笔留点地方。'],
 ['math','数','星垣','立体推理',null,null,null,'#93daff','绕塔看高低，找回被挡住的星光。','在桌前转一个方向，有时就看见了答案。'],
 ['rest','静','听雨石','静坐观潮',54,23,5.7,'#99e2d7','留一段没有任务的时间，听雨看海。'],
 ['tree','心','无言树','树洞寄语',-52,30,6.8,'#ffd0b1','一封信，一片叶。留在树下，等你捡起或随风放走。'],
 ['show','灯','鲸海灯会','烟花与歌',0,55,2.35,'#ffce86','把自己调的颜色、写的歌曲，送上夜空。'],
 ['dye','染','千色坞','草木调色',-52,-17,4.8,'#ffa39c','采集草木的颜色，为衣袂和花火染色。'],
 ['tower','望','凌霄上阁','乘风远眺',-2,-67,17.5,'#ffe886','云海下藏着几座离岛。登上塔顶，乘风去找。'],
 ['jie','节','节候台','听竹知止',null,null,null,'#e8c996','风过竹节，试着让三滴雨落在竹筒里。'],
 ['he','和','和鸣亭','调弦和鸣',null,null,null,'#bce8ed','拨响三枚金铃，找出与海潮相和的音程。']
]
export const sites=S.map(([id,sign,name,action,x,z,y,color,info,hint],i)=>({id,sign,name,action,x,z,y,...trigram[id],color,info,hint,i,r:i===10?6:trigram[id]?5.2:3.7}))
export const lookup=Object.fromEntries(sites.map(a=>[a.id,a]))
export const school=sites.slice(0,6)
export const islands=[
 ['east','东溟鲸渊',83,18,4.1,'望见鲸群跃出青空。','鲸蓝','#49c6e4'],
 ['south','潮生旧渡',-7,92,3.4,'桅杆上留下半束红绸，系着一只竹笛。','朱砂','#d4513e'],
 ['west','西岭晚钟',-80,-7,7.7,'风从铃铛中穿过，古塔里骤然响起潮声。','紫藤','#9678ce'],
 ['north','云阶雪岫',-30,-77,11.5,'最北的石台还亮着一束光，像留给晚归的人。','霜白','#f6f1df'],
 ['star','星落浅滩',64,-75,5.4,'俯身看海，自己的影子也连进星图。','流金','#f1b645']
].map(([id,name,x,z,y,info,tint,color])=>({id,name,x,z,y,info,tint,color,r:4.2}))
export const origin={x:0,z:30,y:6.2}
export const center={x:0,z:0,y:3.3}
const knots=[origin,center,...sites,...islands]
const ring=[7,13,4,5,6,3,14,2]
const roads=[[0,1,2.4],[0,6,2],[6,10,1.6],
 ...ring.filter(n=>n!==6).map(n=>[1,n,1.8]),...ring.map((n,j)=>[n,ring[(j+1)%8],1.55]),
 [4,8,1.45],[5,8,1.45],[3,9,1.5],[14,9,1.4],[3,10,1.5],[5,10,1.5],[2,11,1.35],[14,11,1.35],[7,12,1.6],[13,12,1.32],[2,12,1.32]]
export const paths=roads.map(([i,j,r])=>{
 const a=knots[i],b=knots[j],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)
 return {i,j,r,a,b,dx,dz,l}
})
export function nearRoad(x,z){
 let best=1e6,which,f
 for(let p of paths){
  let px=x-p.a.x,pz=z-p.a.z,k=clamp((px*p.dx+pz*p.dz)/(p.l*p.l))
  let d=(px-k*p.dx)**2+(pz-k*p.dz)**2
  if(d<best){best=d;which=p;f=k}
 }
 return {d:Math.sqrt(best),p:which,f}
}
export function roadHeight(p,t){
 if(p.i===0&&p.j===1)return 3.3+2.9*smooth((.85-t)/.7)+1.35*Math.sin(Math.PI*clamp((t-.19)/.62))
 return mix(p.a.y,p.b.y,smooth(t))
}
const {sin,cos,sqrt,hypot}=Math
// The same height field drives ray casts, player collision, vegetation and surfaces.
export function terrain(x,z,paved=false){
 const outside=landAt(x,z)
 if(outside!==null)return outside
 if(x< -99||x>99||z< -109||z>101)return -5
 let rr=nearRoad(x,z),{d,p,f}=rr
 let path=roadHeight(p,f)
 if(d>1.5&&d<14){
  let total=1,alt=path
  for(let a of paths)if(a!==p){
   let u=clamp(((x-a.a.x)*a.dx+(z-a.a.z)*a.dz)/(a.l*a.l))
   let v=(x-a.a.x-a.dx*u)**2+(z-a.a.z-a.dz*u)**2
   if(v<(d+6)*(d+6)){
    let w=(1-smooth((Math.sqrt(v)-d)/5))
    total+=w;alt+=w*roadHeight(a,u)
   }
  }
  path=mix(path,alt/total,smooth((d-1.5)/1.5))
 }
 let edge=10+sin(x*.38)*1.3+cos(z*.29)*1.6+sin(z*.83+x*.27)*.65
 let roll=1.1*sin(x*.41+z*.09)+.88*sin(z*.63-x*.14)+.5*cos(x*1.1+z*.26)
 let base=path+.58*roll+smooth((d-2)*.2)*(1.1+1.02*sin(z*.2)*cos(x*.23))
 let flat=smooth((d-p.r-.05)/2)
 let y=mix(path,base,flat)-smooth((d-edge+1)/5.4)*(base+4.6)
 const bay=clamp((Math.min(12,z*.65)-Math.abs(x))*.43)*clamp((9.5-Math.abs(z-15))*.41)
 if(bay>0)y=mix(y,-1.85+sin(x*.46+z*.3)*.7,bay)
 for(const a of knots){
  const r=a.r||(a===center?7:5)
  const sq=(x-a.x)**2+(z-a.z)**2
  if(sq<(r+7.8)**2){
   const h=sqrt(sq)
   if(a.tint)y=Math.max(y,mix(a.y,-4.5,smooth((h-6.4-roll*.4)/5.2)))
   else y=mix(y,a.y,1-smooth((h-r)/4.8))
  }
 }
 if(paved && Math.abs(x)<2.26&&z>=5.2&&z<=25)return roadHeight(paths[0],1-z/30)+.06
 return y
}
export const floor=(x,z,y=Infinity)=>cloudsAt(x,z,y)??skyFloor(x,z,y)??(Math.abs(x)<1.64&&z>54&&z<68.38?2.54:Math.max(.12,terrain(x,z,true)+.055))
export const bridge=(x,z)=>Math.abs(x)<2.45&&z>5.3&&z<25
export function around(x,z,margin=0){
 let m=Infinity,item=null
 for(const q of [...sites,...islands]){
  const d=hypot(x-q.x,z-q.z)
  if(d<q.r+1.1+margin&&d<m){m=d;item=q}
 }
 return item
}
export const pigment=[
 ['山茶','#e66854',-10,0],['明黄','#f4c850',11,-1],['竹青','#37b699',-18,20],['晴蓝','#568ddb',21,21],['绛紫','#a675ca',-12,37],['胭粉','#ef93b2',30,-10]
].map(([name,color,x,z],idx)=>({id:'hue'+idx,name,color,x,z,r:2.7}))
export const poems=[
 ['过桥','桥心有风，竹影落在你的肩上。',1,15],
 ['雨打松枝','松间有许多声音。你能分出哪一声来自海面吗？',-34,-19],
 ['风信','潮水会把你放走的念头，带到它想去的地方。',47,25],
 ['檐上月','抬头是月，低头也是月。月色曾照过谁的归路？',19,-35],
 ['鹿鸣','林子深处的脚印在这里分开。想向哪边走都好。',39,12],
 ['看山','行到水穷处，坐看云起时。',-3,-53],
 ['远灯','灯在海上摇，海也在灯里摇。',-20,38]
].map(([name,info,x,z],i)=>({id:'ink'+i,name,info,x,z,r:2.25}))
export const field=[...sites,...islands,...pigment,...poems,...regions]
export const reach=(x,z)=>field.filter(a=>(x-a.x)**2+(z-a.z)**2<(a.r+1.35)**2).sort((a,b)=>dist(a,{x,z})-dist(b,{x,z}))[0]


// Only translate a saved pre-compass location once. New navigation coordinates
// and local underwater coordinates must never pass through this transform.
export function migrateLanding(last){
 if(!last||last.map>=3)return last
 const sitesById=Object.fromEntries([...sites,...regions,...islands,bay].map(a=>[a.id,a]))
 const old=[['sword',97,-54,30],['horse',-89,63,34],['forge',89,78,26],['bay',62,62,6],
 ['south',37,88,9],['north',-46,-94,9],['li',-25,0],['music',25,2],['archery',-39,-24],['ward',36,-25],
 ['shu',-16,-42],['math',12,-48],['dye',-28,19],['rest',36,34],['tree',-31,36],['show',0,48]]
 for(const [id,x,z,r=6] of old){
  const dest=sitesById[id],dx=last.x-x,dz=last.z-z
  if(Math.hypot(dx,dz)>r)continue
  // New halls face the center. Spawn in their courts, away from the walls.
  return {...last,x:dest.x+(r>6?dx:0),z:dest.z+(r>6?dz:0),map:3}
 }
 return {...last,map:3}
}

