// Pure campaign data. Inventory is separate from account-wide six-arts medals.
export const keepers=[
 {name:'烬麟',seal:'焰',tone:'#ffb15b',region:'熔海',story:'在岩浆里守了千年的最后一枚火种。',tip:'躲开落星，迎着焰环闪避。',gem:'赤麟玉',mark:'劫火',ability:'连斩伤害',stats:[12,18,25],unit:'%',end:'烬麟收起利爪，掌心还留着一团小小的火。'},
 {name:'玄霜螭',seal:'霜',tone:'#75eaff',region:'冰渊',story:'它冻住了曾经吞没村庄的潮水，也困住了自己。',tip:'进入青色暖泉，留意回卷的冰环。',gem:'凝雪髓',mark:'雪佑',ability:'气血上限',stats:[22,36,55],unit:'',end:'冰层下响起解冻的水声，游鱼又回来了。'},
 {name:'雷翎鸾',seal:'雷',tone:'#ffde7d',region:'云岫',story:'一声惊雷之后，迷途的候鸟再没听见它的歌。',tip:'电网会转向，落雷有连续两击。',gem:'惊弦羽',mark:'鸣雷',ability:'每剑额外剑意',stats:[2,3,4],unit:'',end:'群鸟穿过雷云，把一支久违的春歌带回山间。'},
 {name:'蚀月魇',seal:'月',tone:'#e0a2ff',region:'幽都',story:'它把人们的噩梦藏进尾巴，慢慢忘了自己的梦。',tip:'追着月光移动。月光消散时离开原地。',gem:'月华晶',mark:'回梦',ability:'完美闪避回复气血',stats:[5,9,14],unit:'',end:'它安静地闭上眼，今晚终于可以做自己的梦。'}
]
export const ranks=[
 {id:'calm',name:'游习',lv:1,hp:152,body:770,speed:.76,hit:16,gain:6,tip:'放慢招式 · 熟悉步法'},
 {id:'normal',name:'初阶',lv:6,hp:100,body:1080,speed:1,hit:21,gain:6,tip:'原版问剑 · 三境破阵'},
 {id:'hard',name:'劫火',lv:12,hp:100,body:1610,speed:1.21,hit:26,gain:9,tip:'攻势加快 · 闪避反击'},
 {id:'master',name:'宗师',lv:20,hp:100,body:1900,speed:1.31,hit:31,gain:12,tip:'移星结界 · 必须入圈'},
 {id:'sky',name:'天劫',lv:30,hp:100,body:2280,speed:1.42,hit:37,gain:15,tip:'移星结界 · 远攻减伤'}
]
export const safeInt=(x,cap=9999999)=>Number.isSafeInteger(x)&&x>0?Math.min(cap,x):0
const list=(src,n,max)=>Array.from({length:n},(_,i)=>safeInt(src?.[i],max))
export function relics(old){
 const levels=list(old?.levels,4,3)
 const slot=Number.isInteger(old?.slot)&&levels[old.slot]?old.slot:-1
 return {slot,levels,chains:list(old?.chains,5),shards:list(old?.shards,4),jewels:safeInt(old?.jewels),dry:safeInt(old?.dry,2),
  defeats:list(old?.defeats,20),times:list(old?.times,20),medals:list(old?.medals,20,3)}
}
export function value(r,i){
 return r?.slot===i?keepers[i].stats[r.levels?.[i]-1]||0:0
}
export function select(r,i){
 if(!Number.isInteger(i)||i<0||i>3||!r.levels[i])return false
 r.slot=r.slot===i?-1:i;return true
}
export const cost=level=>[null,[4,1],[9,2],null][level]
export function refine(r,i){
 const pair=cost(r.levels[i])
 if(!pair||r.shards[i]<pair[0]||r.jewels<pair[1])return false
 r.shards[i]-=pair[0];r.jewels-=pair[1];r.levels[i]++
 return true
}
export const keyOf=(boss,tier)=>boss*ranks.length+tier
export const monsterLevel=(boss,tier)=>ranks[tier].lv+boss
export function reward(g,r,rng=Math.random){
 const i=g.boss,k=keyOf(i,g.tier),newGem=!r.levels[i],first=!r.defeats[k]
 const shiny=r.dry>=2||g.tier===4||rng()<[.12,.18,.27,.41,1][g.tier]
 const gems=Number(shiny)+Number(first)
 const shards=1+g.tier+Number(g.hits===0)+Number(g.parries>=3)
 const ms=Math.max(1,Math.round(g.elapsed*1000)),best=!r.times[k]||ms<r.times[k]
 const stars=g.hits===0?3:g.hp>=g.health*.55?2:1
 r.defeats[k]++;r.times[k]=best?ms:r.times[k]
 r.medals[k]=Math.max(stars,r.medals[k])
 r.jewels+=gems;r.shards[i]+=shards
 r.dry=shiny?0:r.dry+1
 if(newGem)r.levels[i]=1
 const equipped=newGem&&r.slot===-1
 if(equipped)r.slot=i
 return {newGem,first,equipped,shards,gems,shiny,best,ms,stars}
}
