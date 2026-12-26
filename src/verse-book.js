// Classical texts are in the public domain. The paired questions, reading
// prompts and scenic associations belong to this edition.
import {readingCards,schoolScrolls} from './poetry-scrolls.js'
import {additions} from './poem-lands.js'
const tang=[
 ['静夜思','李白','床前明月光，疑是地上霜。举头望明月，低头思故乡。','把「举头」和「低头」分成两次呼吸。'],
 ['春晓','孟浩然','春眠不觉晓，处处闻啼鸟。夜来风雨声，花落知多少。','先听见鸟声，才想起昨夜的雨。'],
 ['登鹳雀楼','王之涣','白日依山尽，黄河入海流。欲穷千里目，更上一层楼。','尽，收住。流，把声音送远。'],
 ['江雪','柳宗元','千山鸟飞绝，万径人踪灭。孤舟蓑笠翁，独钓寒江雪。','读读四句的第一个字，里面还藏着一句话。'],
 ['鹿柴','王维','空山不见人，但闻人语响。返景入深林，复照青苔上。','鹿柴的「柴」读 zhài。你听见声音时，看见人了吗？'],
 ['独坐敬亭山','李白','众鸟高飞尽，孤云独去闲。相看两不厌，只有敬亭山。','读到「相看」停一拍，试试让山也望着你。'],
 ['望庐山瀑布','李白','日照香炉生紫烟，遥看瀑布挂前川。飞流直下三千尺，疑是银河落九天。','先把水挂在山前，再让它一口气飞落。'],
 ['早发白帝城','李白','朝辞白帝彩云间，千里江陵一日还。两岸猿声啼不住，轻舟已过万重山。','读到最后把节奏提起来，轻舟已经越过了山。'],
 ['绝句','杜甫','两个黄鹂鸣翠柳，一行白鹭上青天。窗含西岭千秋雪，门泊东吴万里船。','找四种颜色，看看画面怎样从近处走到远山。'],
 ['枫桥夜泊','张继','月落乌啼霜满天，江枫渔火对愁眠。姑苏城外寒山寺，夜半钟声到客船。','「到」字轻一点，钟声从很远的地方来。'],
 ['山行','杜牧','远上寒山石径斜，白云生处有人家。停车坐爱枫林晚，霜叶红于二月花。','坐在这里是因为的意思。是什么让诗人停下？'],
 ['鸟鸣涧','王维','人闲桂花落，夜静春山空。月出惊山鸟，时鸣春涧中。','读完「时鸣」留一点安静，听它的回声。']
]
const song=[
 ['水调歌头·明月几时有','苏轼','明月几时有？把酒问青天。不知天上宫阙，今夕是何年。我欲乘风归去，又恐琼楼玉宇，高处不胜寒。起舞弄清影，何似在人间。转朱阁，低绮户，照无眠。不应有恨，何事长向别时圆？人有悲欢离合，月有阴晴圆缺，此事古难全。但愿人长久，千里共婵娟。','把开头的问句送给月亮，结尾的祝愿留给远方的人。'],
 ['如梦令·常记溪亭日暮','李清照','常记溪亭日暮，沉醉不知归路。兴尽晚回舟，误入藕花深处。争渡，争渡，惊起一滩鸥鹭。','两个「争渡」试试一次比一次急。'],
 ['西江月·夜行黄沙道中','辛弃疾','明月别枝惊鹊，清风半夜鸣蝉。稻花香里说丰年，听取蛙声一片。七八个星天外，两三点雨山前。旧时茅店社林边，路转溪桥忽见。','从鹊到蝉再到蛙声，听见夜色越来越近了吗？'],
 ['浣溪沙·一曲新词酒一杯','晏殊','一曲新词酒一杯，去年天气旧亭台。夕阳西下几时回？无可奈何花落去，似曾相识燕归来。小园香径独徘徊。','读到燕归来时，想想归来的燕子，和去年是同一只吗？'],
 ['苏幕遮·怀旧','范仲淹','碧云天，黄叶地，秋色连波，波上寒烟翠。山映斜阳天接水，芳草无情，更在斜阳外。黯乡魂，追旅思，夜夜除非，好梦留人睡。明月楼高休独倚，酒入愁肠，化作相思泪。','先从天读到地，再把目光移向水天相接的地方。'],
 ['青玉案·元夕','辛弃疾','东风夜放花千树，更吹落，星如雨。宝马雕车香满路。凤箫声动，玉壶光转，一夜鱼龙舞。蛾儿雪柳黄金缕，笑语盈盈暗香去。众里寻他千百度，蓦然回首，那人却在，灯火阑珊处。','热闹了一整夜，读到灯火稀疏处，声音可以慢慢静下来。'],
 ['如梦令·昨夜雨疏风骤','李清照','昨夜雨疏风骤，浓睡不消残酒。试问卷帘人，却道海棠依旧。知否，知否？应是绿肥红瘦。','两个人在说话，试着给她们不同的语气。'],
 ['卜算子·我住长江头','李之仪','我住长江头，君住长江尾。日日思君不见君，共饮长江水。此水几时休？此恨何时已？只愿君心似我心，定不负相思意。','在「头」和「尾」之间，留一条江的距离。'],
 ['鹊桥仙·纤云弄巧','秦观','纤云弄巧，飞星传恨，银汉迢迢暗度。金风玉露一相逢，便胜却人间无数。柔情似水，佳期如梦，忍顾鹊桥归路。两情若是久长时，又岂在朝朝暮暮。','上下片都从两个四字短句开始，试着读出相同的节拍。'],
 ['定风波·莫听穿林打叶声','苏轼','莫听穿林打叶声，何妨吟啸且徐行。竹杖芒鞋轻胜马，谁怕？一蓑烟雨任平生。料峭春风吹酒醒，微冷，山头斜照却相迎。回首向来萧瑟处，归去，也无风雨也无晴。','「谁怕」「微冷」「归去」，三次停顿，心情有何变化？'],
 ['清平乐·村居','辛弃疾','茅檐低小，溪上青青草。醉里吴音相媚好，白发谁家翁媪？大儿锄豆溪东，中儿正织鸡笼。最喜小儿亡赖，溪头卧剥莲蓬。','「亡赖」读 wú lài。最后一个「卧」字，读得自在一点。'],
 ['卜算子·咏梅','陆游','驿外断桥边，寂寞开无主。已是黄昏独自愁，更著风和雨。无意苦争春，一任群芳妒。零落成泥碾作尘，只有香如故。','从断桥边的梅花读到最后，什么一直留着？']
]
const variants='觀观滄沧懷怀嶽岳發发賦赋錢钱黃黄鶴鹤涼凉廣广陵陵廬庐瀑瀑絕绝蒼苍帶带曠旷霧雾鄉乡馬马雖虽鳴鸣詞词華华樂乐盧卢採采蓮莲馮冯靈灵猶犹遙遥鬆松濤涛臨临嘯啸頭头亂乱鶯莺爭争蒼苍猶犹岡冈實实斜斜轉转楓枫麓麓懶懒書书歸归靜静舉举頭头鄉乡曉晓處处聞闻鳥鸟來来風风聲声萬万盡尽黃黄窮穷層层樓楼絕绝徑径蹤踪滅灭獨独釣钓見见語语響响飛飞雲云閒闲兩两厭厌簾帘時时宮宫闕阙歸归幾几裏里裡里長长嬋婵鵑鹃詩诗詞词開开燈灯驚惊鵲鹊聽听說说豐丰鷺鹭別别潔洁橋桥夢梦發发龍龙蘇苏軾轼晝昼氣气黃黄紅红漢汉麗丽蠶蚕葉叶顏颜點点國国還还尋寻樹树塵尘漁渔滿满羅罗鐘钟輕轻過过強强勸劝淚泪騎骑銀银遠远愛爱照照漢汉憶忆喚唤遊游應应願愿陸陆爾尔禮礼戰战靈灵詠咏鶴鹤歎叹無无遲迟楊杨門门對对師师嬰婴羈羁經经與与達达澗涧還还樞枢滿满島岛歲岁勝胜隻只燭烛塢坞麼么腳脚繞绕難难軟软數数禪禅蹤踪藥药邊边蘆芦萬万變变興兴燒烧幹干將将遷迁機机樂乐會会讓让奩奁鏡镜於于圓圆轉转雙双閣阁簫箫璧璧艷艳這这風风斷断腸肠頓顿錯错歸归試试聖圣蘭兰濃浓隱隐絲丝書书釋释關关皺皱皎皎轆辘諸诸舊旧黃黄習习頭头舖铺繡绣'
const map=new Map()
for(let i=0;i<variants.length;i+=2)map.set(variants[i],variants[i+1])
export const plain=v=>[...String(v).normalize('NFKC').replace(/[^\u3400-\u9fff]/g,'')].map(c=>map.get(c)||c).join('')
export const verses=tang.concat(song,additions,schoolScrolls).map(([title,author,text,note,era],id)=>{
 const lines=text.match(/鹅，鹅，鹅，|[^，。？！]+[，。？！]/g)
 return {title,author,text,lines,note,id,era:era||(id<tang.length?'唐':'宋'),body:plain(text)}
})
// Match a spoken or typed fragment across a caesura. Short fragments must
// match exactly. Longer lines can contain one substitution or omission.
export function lineMatch(source,query){
 if(!query)return Infinity
 if(source.includes(query))return 0
 if(query.length<4)return Infinity
 let prev=new Array(source.length+1).fill(0)
 for(let i=0;i<query.length;i++){
  let row=[i+1]
  for(let j=1;j<=source.length;j++)row[j]=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+Number(query[i]!==source[j-1]))
  prev=row
 }
 const cost=Math.min(...prev)
 return cost<=Math.min(3,Math.floor(query.length/4))?cost:Infinity
}
// Aliases cover historical titles and orthographic variants, without changing
// the public-domain text displayed for the selected book.
const aliases={
 10:['白云深处有人家'],22:['最喜小儿无赖'],26:['汉乐府民歌'],39:['遥望洞庭山水色'],41:['潇潇暮雨子规啼','游蕲水清泉寺寺临兰溪溪水西流'],
 44:['锄禾'],45:['古朗月行'],49:['池上二绝'],51:['唐伯虎'],57:['草','赋得古原草送别'],
 66:['惠崇春江晓景'],68:['江南好'],74:['浪淘沙七'],78:['卢梅坡'],83:['别董大其一'],85:['树头花落未成阴'],
 86:['江畔独步寻花其五'],89:['塞下曲其三'],90:['吾家洗砚池头树','个个花开淡墨痕'],94:['不拘一格降人才'],
 100:['夏日田园杂兴其七'],109:['艨艟巨舰一毛轻'],110:['渭城曲','阳关三叠'],116:['佚名'],120:['千锤万击出深山','粉身碎骨浑不怕'],
 121:['郑板桥'],122:['小雅采薇'],131:['山村咏怀','邵康节'],134:['钱鹤滩'],136:['王士祯'],143:['僧志南']
}
const lookup=[...verses,...readingCards].map(v=>{
 const title=plain(v.title),author=plain(v.author)
 return {v,title,author,keys:[title+author,author+title,plain(v.era+v.author+v.title),...(aliases[v.id]||[])]}
})
export function identify(q){
 q=plain(q).slice(0,128)
 if(!q)return []
 const hits=[]
 for(const {v,title,author,keys} of lookup){
  const exact=q===title||q===author
  const cost=exact||keys.some(t=>t.includes(q))?0:v.card?Infinity:lineMatch(v.body,q)
  if(Number.isFinite(cost))hits.push({v,cost,exact})
 }
 return hits.sort((a,b)=>a.cost-b.cost||Number(b.exact)-Number(a.exact)||a.v.id-b.v.id)
}
export function coupled(rings,i,step){
 const next=rings.slice()
 for(const j of [i,...(i===2?[]:[i+1])])next[j]=(next[j]+step+8)%8
 return next
}

// Phrasing for practice, with a longer lift into a question and a sustained
// cadence on the final character. This is a reading cue, not a prosody grade.
export function phrasing(line,number){
 const count=plain(line).length
 const stop=!line.endsWith('，'),question=line.endsWith('？')
 const tune=[[2,4,5,4,7,5,4,3],[4,5,7,5,4,3,2,4],[3,5,6,7,5,4,5,6],[5,4,3,4,2,3,1,2]][number%4]
 const caesura=count===5||count===4?2:count>=6?4:0
 const beats=Array.from({length:count},(_,i)=>{
  const last=i===count-1
  const note=last?(question?6:stop?2:4):tune[i%tune.length]
  const ms=last?(stop?730:615):i+1===caesura?603:count>5&&i===1?493:377
  return {note,ms}
 })
 return {beats,rate:count<=3?.66:count<7?.73:.78,pitch:question?1.08:stop?.93:1.01,pause:stop?570:291}
}
