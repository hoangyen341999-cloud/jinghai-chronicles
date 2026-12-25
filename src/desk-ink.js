import {range,seeded,mix,distance} from './desk-rules.js'

// Each character is an orthographic puzzle split. Some components are
// simplified in print when joined. No historical etymology is implied.
const parts=`

明日月 灯火丁 松木公 涛氵寿 星日生 河氵可 晨日辰 露雨路 闻门耳 香禾日 牧牜攵 笛⺮由
晴日青 岚山风 彩采彡 虹虫工 海氵每 花艹化 红纟工 村木寸 烟火因 近辶斤 霜雨相 叶口十
落艹洛 斜余斗 阳阝日 照昭灬 寺土寸 钟钅中 鸣口鸟 梅木每 影景彡 秋禾火 意音心 浓氵农
远辶元 帆巾凡 轻车圣 湖氵胡 畔田半 听口斤 池氵也 荷艹何 岩山石 泉白水 映日央 桥木乔
拾扌合 诗讠寺 句勹口 凉冫京 伴亻半 读讠卖 新亲斤 旧丨日 鹊昔鸟 巢巛果 送辶关 客宀各
庭广廷 院阝完 筝⺮争 逐辶豕 晚日免 霞雨叚 珠王朱 碎石卒 坡土皮 变亦又 停亻亭 船舟㕣
语讠吾 迟辶尺 暮莫日 路足各 静青争 坐从土 窗穴囱 边辶力 催亻崔 猫犭苗 眠目民 敲高攴
铃钅令 惊忄京 梦林夕 靠告非 清氵青 吹口欠 动云力 绿纟录 枝木支 纸纟氏 鸥区鸟 掠扌京
过辶寸 咪口米 睡目垂 银钅艮 进辶井 杯木不 底广氐 独犭虫 看手目 桃木兆 飘票风 零雨令
鲸鱼京 歌哥欠 航舟亢
`.trim().split(/\s+/)
export const pieces=Object.fromEntries(parts.map(([z,a,b])=>[z,[a,b]]))
const originals=[
 ['明灯','渡口还亮着一盏明灯。'],
 ['松涛','枕上听松涛，恍惚又在船头。'],
 ['星河','推开一扇窗，星河伸手可及。'],
 ['晨露','晨露盛在一片叶子里。'],
 ['闻香','风过山门，未见花先闻香。'],
 ['牧笛','牧笛响过三声，牛群慢慢走下山坡。'],
 ['晴岚','一缕晴岚飘过，暮色又深了一重。'],
 ['彩虹','彩虹的另一头，兴许也有人在看。'],
 ['海花红','一夜海花红，惊醒半园的春。'],
 ['村烟近','看见村烟，家就近了。'],
 ['霜叶落','霜叶落满小径，独独留了一串脚印。'],
 ['斜阳照','斜阳照在石阶上，猫换了个地方睡觉。'],
 ['寺钟鸣','古寺钟鸣，江上有人放下了桨。'],
 ['梅花影','梅花影落在书页上，风帮我翻了一篇。'],
 ['秋意浓','蟋蟀睡了，秋意渐渐浓了。'],
 ['远帆轻','远帆轻得像云，落进了水天相接的地方。'],
 ['湖畔听松','湖畔听松，水里却藏着鸟鸣。'],
 ['池荷照影','荷叶在池中照影，鱼儿躲在暗处乘凉。'],
 ['岩泉映花','岩下清泉，映着一枝山花。'],
 ['桥畔闻笛','桥畔闻笛，吹笛人却在桥下。'],
 ['海拾诗句','潮落时，我去海边拾几句诗。'],
 ['凉灯伴读','一盏凉灯，一卷闲书，陪伴我读过整个夏天。'],
 ['新旧鹊巢','来年喜鹊在旧巢旁搭了新巢。'],
 ['晨钟送客','晨钟响，老树送客到山门。'],
 ['梅香落庭院','梅香落在庭院里，窗外还在下雪。'],
 ['轻筝逐晚霞','提一只轻巧的风筝，逐着晚霞跑。'],
 ['星海拾珠碎','我从星海里拾起细碎的珍珠。'],
 ['秋坡叶变红','谁先知秋？大概是山坡上那片变红的叶子。'],
 ['停船听鹊语','停船听鹊语，两岸全是老朋友。'],
 ['迟暮灯照路','暮色来迟，灯照归路。'],
 ['静坐窗边读','静坐窗边读书，细雨为每一个字点上句读。'],
 ['荷香催猫眠','荷香随晚风飘来，催猫入眠。'],
 ['轻敲铃惊晨梦','轻敲银铃，晨梦里惊起一群白鹭。'],
 ['晚船停靠桥边','晚船停靠在桥边，水声催人入睡。'],
 ['清晨吹动绿枝','清晨的风吹动绿枝，一只蝴蝶轻轻落下。'],
 ['纸鸥掠过星海','纸鸥掠过星海，顺着月光飞远。'],
 ['窗边猫咪睡香','窗边的猫咪睡得正香，连胡须也安静下来。'],
 ['银河落进杯底','银河落进杯底，还有一颗星留在唇边。'],
 ['独看桃花飘零','独看桃花飘零，书页间又藏了一个春天。'],
 ['鲸歌伴客远航','星光照着船头，鲸歌伴着旅客远航。']
]
export const verses=originals


// Hamiltonian backbites preserve a complete cover. Split only after a turn
// or straight section if that line never folds next to itself. The stored
// solution provides a non-destructive demonstration, not a grading key.
function weave(n,rnd){
 const m=n*n
 const path=range(m).map(i=>Math.floor(i/n)%2?n-1-i%n+Math.floor(i/n)*n:i)
 for(let t=0;t<m*4;t++){
  if(rnd()<.5)path.reverse()
  let index=path[0]
  let j=index+[1,-1,n,-n][Math.floor(rnd()*4)]
  if(j<0||j>=m||distance(j,index,n)>1||j===path[1])continue
  const k=path.indexOf(j)
  path.splice(0,k,...path.slice(0,k).reverse())
 }
 return path
}
function cut(path,count,n,rnd){
 const max=path.length,visited=new Set()
 function split(first,remaining){
  const label=first+remaining*100
  if(visited.has(label))return
  visited.add(label)
  const choices=[]
  let shortest=3
  for(let j=first;j<=max-shortest*(remaining-1)-1;j++){
   const len=j-first+1
   if(j>first&&path.slice(first,j-1).some(t=>distance(path[j],t,n)===1))break
   if(len>=shortest)choices.push(j+1)
  }
  if(remaining===1)return choices.includes(max)?[path.slice(first)]:null
  for(let at of mix(choices,rnd)){
   const rest=split(at,remaining-1)
   if(rest)return [path.slice(first,at),...rest]
  }
 }
 return split(0,count)
}
export function ink(index,seed=281234+index*8293){
 const [words,verse]=originals[index],n=words.length+1,rnd=seeded(seed)
 let best=null,score=-Infinity
 for(let k=0;k<160;k++){
  const path=weave(n,rnd)
  const run=cut(path,n-1,n,rnd)
  if(!run)continue
  const value=run.reduce((v,t)=>v+t.length-distance(t[0],t.at(-1),n),0)
  if(value>score){
   score=value;best=run
   if(score>=n*1.43||n<4)break
  }
 }
 // This fallback is a legal puzzle too, even if the search budget expires.
 if(!best){
  const snake=range(n*n).map(i=>Math.floor(i/n)%2?n-1-i%n+Math.floor(i/n)*n:i)
  best=range(n-1).map(i=>snake.slice(i*(n+1),i===n-2?undefined:(i+1)*(n+1)))
 }
 const solution=mix(best,rnd).map(line=>rnd()<.5?line.reverse():line)
 const ends=Array(n*n).fill(-1),letters=Array(n*n).fill('')
 solution.forEach((line,i)=>{
  ends[line[0]]=ends[line.at(-1)]=i
  ;[letters[line[0]],letters[line.at(-1)]]=pieces[words[i]]
 })
 return {words,verse,n,ends,letters,solution}
}
export function linked(q,line,j){
 if(!line?.length)return false
 return line.length>=2&&q.ends[line[0]]===j&&q.ends[line.at(-1)]===j
}
export function coverage(q,paths){
 const visited=new Set()
 let sum=0
 for(let [j,line] of paths.entries()){
  if(linked(q,line,j))sum++
  for(let i=0;i<line.length;i++){
   const cell=line[i]
   if(visited.has(cell)||cell<0||cell>=q.n*q.n||i>0&&distance(line[i-1],cell,q.n)!==1)return {ok:false}
   if(!i&&q.ends[cell]!==j)return {ok:false}
   if(i>0&&q.ends[cell]>=0&&(q.ends[cell]!==j||i<line.length-1))return {ok:false}
   visited.add(cell)
  }
 }
 const left=q.n*q.n-visited.size
 return {ok:true,sum,left,done:!left&&sum===q.solution.length}
}

