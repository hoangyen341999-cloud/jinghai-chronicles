import {sanctuary} from './regions.js'
import {lookup,school,islands} from './atlas.js'
import {fronts,consumed} from './front-rules.js'
import {residents,reachable} from './siege-rules.js'
import {cloudGate} from './cloud-map.js'
import {found} from './memory.js'

// One resident per island. The six masters preside over their own schools.
// Codes select the portrait, while stable place-based ids key the save file.
const wards=[
 ['sword','N04','执剑人','我在此守一座山，也守一条规矩。出剑前先看对面，剑尖指向何处，肩膀又转向何处？','试剑台','direct/sword'],
 ['horse','M02','击鞠骑将','马在转弯时容易跑过球。先把球门、马头、球连成一线，快接近时再收缰。想挑一匹合眼缘的马么？','长安击鞠','course/horse'],
 ['ski','F02','雪岭巡使','新雪上两道细蓝的影子，是我和雪豹今晨留下的。下坡前先找远处的出口，转过第一道弯再放开速度。','云岫滑雪','course/ski'],
 ['forge','N03','铸剑师','炉膛烧得最旺时，我会留一点火种。你从山海带回的奇珍，或许正缺这一点火。','地火炼器','forge'],
 ['east','N05','听鲸人','鲸群的歌到这里就断了。海那头有人捡到过它的后半段吗？陪我读一封信吧。','鲸渊来信','meet/east'],
 ['south','N06','制笛人','风穿过笛孔时，我就听见小妹说要出海。家人临走前，你会对她说什么？','旧渡来信','meet/south'],
 ['west','N07','守钟人','最后一声钟响，我总想起当年下棋的老友。若有一局棋永远下不完，也挺好。','西岭来信','meet/west'],
 ['north','N08','山间信使','我走过多少回这条雪路，可手上还有一封信。你能帮我想想，这最后一封该给谁？','雪岫来信','meet/north'],
 ['star','N09','观星者','水面能把星图翻个面，却翻不动北方。你替归舟掌灯时，会拿什么认路？','浅滩来信','meet/star'],
 ['plaza','N01','书院守桥人','渡过朱桥，六艺都可随心学。先去喜欢的岛，再请当地的书僮出三道题。要是你为长城而来，我倒有个秘密。','六艺谱','learn'],
 ['jie','M05','采药师','竹筒只盛得下几滴雨。像在林子里采芝一样，算好留给下一轮的余地，听见竹声再动手。','听竹知止','direct/jie'],
 ['he','F05','云阙舞师','让第一枚铃先响。把另外两枚慢慢挪近，留意声音如何合在一起。舞步也是这样，一人先走，众人相随。','调弦和鸣','direct/he'],
 ['rest','F08','听雨人','一阵雨，从伞面走到伞沿，只要一息。借我半刻，试试只管听，不数落了几滴。','静坐观潮','direct/rest'],
 ['tree','F01','护树医者','大树守得住秘密。一件想记住的小事，可以写下来留在树下。往后再来，看看那天的心情。','树下留书','direct/tree'],
 ['show','M03','花灯机关师','烟花好看，也要留一点夜空给人看。把最亮的那一朵留到末尾，前一拍空出来，让水里的倒影慢慢退。','编排灯会','direct/show'],
 ['dye','F04','千色染师','我把落日留在衣角，你想留哪一抹色？先铺一片底色，再让浅纹压深底，深纹压浅底。','剪裁染衣','direct/dye'],
 ['tower','F10','白鹤剑仙','仙鹤收翅时眼睛还望着远方。飞到鲸背上，往东边找海上的小岛，听鲸人还在那里等你。','乘风远眺','direct/tower'],
 ['ling','M04','御兽守门人','跟龙宫告了假，来这儿替新生的小家伙点灯。门前的召唤晶石一次只能带一枚，用完就来找我。草丛里的蛋，得带回菱晶下面孵。','御兽之门','ling-gate'],
 ['cloud','M01','云阙剑仙','从白玉石阶往北，是掌管星轨的观星阁。若想去更远的地方，穿过时空之门，看看诗里的天下。','时空之门','nine']
]
const lessons={
 li:['N15','礼学博士','B01','知所先后','遇事有三步。先看谁急，再看各人所需，最后才排座次。下棋也一样，落子前看看你给对手留下了哪一行、哪一列。','我在水榭排宴席，最怕只认座次，忘了看客人。你来替我掌一回礼单。',[
  ['约定淋雨的客人先入席。门前三人，先迎谁？',['持书来访的老友','衣衫尽湿的旅客','捧着茶壶的少年'],1,'本席以淋雨为先，先请旅客避雨更周到。'],
  ['两位客人，一人只爱书，一人书和琴都爱。只有一书一琴，书给谁？',['只爱书的人','两样都爱的人','掷签决定'],0,'先留出唯一的选择，另一位客人也能分到合意的琴。'],
  ['松下弈中，相邻四角都空。上一子落在正中，下一子不能接在哪儿？',['正上方','正左方','右上角'],2,'横行和竖列可以相接，斜角不同行也不同列。']
 ]],
 music:['N02','听潮乐正','B02','在静处数拍','听海浪，数到第四下，只抬手不出声。下次浪来，你还跟得上吗？休止时，心里的拍子照走。合奏时听同伴起落，给彼此留口气。','我替阿弦点拍。你愿意和我一起把看不见的那一拍找回来吗？',[
  ['每四拍敲前三拍，第四拍停。停下时心里怎么数？',['仍数第四拍','从头数第一拍','等下一声再说'],0,'这一拍留给安静，时间和其他拍一样长。'],
  ['每小节四拍，走完两小节，含休止共用了几拍？',['六拍','七拍','八拍'],2,'一小节四拍，两小节便是八拍。留白也在其中。'],
  ['同伴的长音还没散，你想让听众听清它的尾声，该怎样接？',['抢先连敲','留出空拍再接','同时敲得更响'],1,'把接句稍往后让，尾音有了地方，下一句也更清楚。']
 ]],
 archery:['F06','射艺教习','B06','读风与预判','旗尾往哪边飘，风就把箭往哪边带。先朝上风处留一点余量。再看靶的远近，越远，箭在空中落下的距离越长。先看落点，再修下一箭。','我在靶场记下三箭的偏差。把风和靶分开看，别忙着一起改。',[
  ['静止靶，风把箭往右带。水平方向往哪边修？',['右','不动','左'],2,'风往右推，瞄点就该往左让。'],
  ['无风时箭总比远靶低一点，下一箭怎么试？',['瞄得更低','稍抬瞄点','往右一点'],1,'箭飞向远处也会下坠，稍抬瞄点试试。'],
  ['无风，靶匀速左移。箭要飞一会儿，瞄哪儿？',['靶心左侧','靶心右侧','靶心此刻的位置'],0,'箭抵达时，靶已走到左边，所以要提前。']
 ]],
 ward:['M06','御术教头','B07','御马与守隘','骑手过弯，眼先看出路，马才好收放。看守归潮阵，也要先看路。把守军布在弯道内侧，一座塔便有机会照应两段。','我带着一张马场图和一张防线图。行路与守路，其实有几分相像。',[
  ['骑马冲向急弯，怎样更容易沿路转过去？',['出弯才减速','入弯先收速','冲到弯外再调头'],1,'入弯前留出调整的余地，转过弯才好加速。'],
  ['两座塔射程相同，哪里能覆盖更长一段折返路？',['两段平行路之间','远离道路的空地','路的尽头之外'],0,'一处能打到两段，敌军折返时还能再拦一回。'],
  ['快敌先冲，后队未到，只有一次范围技能。怎么多拦几个？',['朝空路放','只瞄落单者','等敌军聚到弯口'],2,'在路口聚集时施放，同一范围能覆盖更多敌军。']
 ]],
 shu:['M09','书法博士','B08','从结构入帖','取一个「林」字来。先看两个木字怎么让开彼此。左边最后一捺轻轻收成点，右边便能舒展。临帖时，先看空处，再看笔画。','我在给先生理字帖。先辨书体，再看结字，最后留一处让墨迹透气。',[
  ['想看清一笔一画的起落，先挑哪种范字？',['狂草','大草','楷书'],2,'楷书笔画分明，容易逐笔观察起收。'],
  ['楷书写「林」，左木末笔怎样为右木腾位置？',['捺向右伸远','收作点','盖住右木'],1,'左木收让，右木的撇与捺就有舒展的地方。'],
  ['临出的「回」字挤作一团。除了墨线，还该看什么？',['内外两口的空隙','纸张的颜色','字帖的封面'],0,'笔画之间的空白也是结构的一部分。']
 ]],
 math:['M07','算学博士','B10','一塔三看','前面矮，后面高，站在前面可以看见两座。换个方向再数，哪一座被挡住？只记比先前所有塔都高的那座，就不会重复。','我给星塔编了号，数字就是高度。假想你站在这一排的最左端，从左往右看。',[
  ['依次是二、一、三。能看到几座塔？',['一座','两座','三座'],1,'二挡住一，三比二高，所以看见二与三。'],
  ['依次是一、三、二、四。哪一座完全被挡住？',['高二的塔','高三的塔','高四的塔'],0,'三挡住了二，四仍露在三的上方。'],
  ['三座塔一样高，沿直线从任一端看，都能见到几座？',['三座','两座','一座'],2,'一样高的后塔不会露出塔顶，只有最近的一座可见。']
 ]]
}
const place=id=>[...fronts,cloudGate,sanctuary].find(a=>a.id===id)||lookup[id]
const make=(id,code,job,speech,extra={})=>({
 id,code,job,speech,place:place(id),story:residents.findIndex((q,i)=>code==='N0'+(i+1)),...extra
})
export const tutors=school.map(a=>{
 const [code,job,aid,topic,speech,review,questions]=lessons[a.id]
 return make(a.id,code,job,speech,{art:a.sign,topic,aid,review,questions,action:'十关修习',route:'chapters/'+a.id})
})
export const aides=tutors.map(t=>make(t.id,t.aid,t.art+'艺书僮',t.review,{
 id:t.id+'-aide',master:t.id,art:t.art,topic:t.topic,questions:t.questions
}))
export const hosts=[...tutors,...wards.map(([id,code,job,speech,action,route])=>make(id,code,job,speech,{action,route}))]
export const people=[...hosts,...aides]
export const person=id=>people.find(q=>q.id===id)
export const islandLetters=id=>islands.some(a=>a.id===id)
export const canMeet=(s,q)=>!!q&&!consumed(s,q.place.id)&&(!s.modes.siege||reachable(s.modes.siege,q.place))
const attendance=s=>s.modes.mentors??={seen:{},answers:{}}
export const met=(s,q)=>!!s.modes.mentors?.seen?.[q.id]||!!(q.story>=0&&(s.modes.siege?.visited&(1<<q.story)))
export const scores=(s,q)=>Number(s.modes.mentors?.answers?.[q.master||q.id])&7
export const correctCount=(s,q)=>[1,2,4].filter(mask=>scores(s,q)&mask).length
export function recordVisit(s,q){
 const book=attendance(s)
 book.seen??={}
 book.seen[q.id]=1
 if(hosts.every(t=>met(s,t)))found(s,'mentors/hosts','山海故交','踏遍山海，拜会二十五位岛主。')
 if(tutors.every(t=>met(s,t)))found(s,'mentors/masters','六艺问学','聆听六位先生亲授，带着每一门的诀窍再去闯关。')
}
export function answer(s,q,index,choice){
 if(!q?.master||!q.questions[index]||q.questions[index][2]!==choice)return false
 const book=attendance(s)
 book.answers??={}
 book.answers[q.master]=scores(s,q)|(1<<index)
 if(scores(s,q)===7)found(s,'mentors/'+q.master,q.art+'艺小笺 · '+q.topic,person(q.master).speech,q.master)
 if(tutors.every(t=>scores(s,t)===7))found(s,'mentors/review','温故知新','十八次应答，六艺小笺尽数收入游记。')
 return true
}
