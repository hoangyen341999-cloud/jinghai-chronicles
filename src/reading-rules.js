import {seeded,mix,range} from './desk-rules.js'
import {tang} from './tang-models.js'

// Slots in the puzzle are visual components. They do not purport to
// explain the etymology of the characters.
const compounds=[
 ['明','日月','左右','一轮太阳，一弯月亮，照得四下亮堂。','左边是白天的太阳，右边是夜里的月亮。','目田口曰'],
 ['休','亻木','左右','走累了，靠着树歇一歇。','单人旁在左，树木在右。','扌土禾本'],
 ['尖','小大','上下','铅笔的前端细细的，越往后越粗。','上小下大，朝上露出一个细头。','少太人水'],
 ['好','女子','左右','见面问声「你□」。','女字旁在左，孩子的子在右。','了马母大'],
 ['林','木木','左右','两棵树，并排生长。','两边都是木，左边的捺变成点。','禾术本米'],
 ['问','门口','内外','到门口开口打听。','门字框在外，口在里面。','日囗田耳'],
 ['清','氵青','左右','小溪见底，水很□。','左边三点水，右边是青草的青。','冫忄晴京'],
 ['晴','日青','左右','雨停云散，天空放□。','左边是太阳，右边是青草的青。','目氵月京'],
 ['情','忄青','左右','喜怒哀乐，都在心里。','左边是竖心旁，右边是青草的青。','氵日京言'],
 ['请','讠青','左右','有礼貌地说「□进」。','左边言字旁，右边是青草的青。','忄日清扌'],
 ['采','爫木','上下','伸手到树上，摘果子。','上面爪字头，下面树木的木。','米禾艹口'],
 ['岩','山石','上下','山上坚硬的大石头。','上面是山，下面是石。','田口水土'],
 ['眠','目民','左右','闭上双眼，进入梦乡。','左边是眼睛，右边是人民的民。','日口氏由'],
 ['闻','门耳','内外','门内竖起耳朵来听。','外面是门，里面是耳朵。','心口日目'],
 ['苗','艹田','上下','田里冒出嫩绿的小芽。','草字头下有一块田。','竹木由甲'],
 ['忠','中心','上下','一心向着自己的伙伴。','上面正中，下面用心。','十口忄申'],
 ['信','亻言','左右','寄给远方朋友的一封□。','单人旁加上言语的言。','讠彳立音'],
 ['泪','氵目','左右','伤心时从眼里流出来。','三点水旁，右边是眼睛。','冫且日月'],
 ['思','田心','上下','托着下巴，动脑筋想一想。','上面是田，下面是心。','由甲忄口'],
 ['泉','白水','上下','从地下涌出的一股清水。','上面是白，下面是水。','日自氵木']
]
// Complete one or more gaps in a line. Chosen positions are zero based.
const poems=[
 ['床前明月光','李白《静夜思》','32','夜里照进窗子的是哪一颗天体？','日目朋晴明'],
 ['白日依山尽','王之涣《登鹳雀楼》','31','太阳依着远山落下。','川目夕'],
 ['春眠不觉晓','孟浩然《春晓》','10','春天睡得香，醒来天已亮。','眼困夏'],
 ['空山不见人','王维《鹿柴》','41','空旷的山里，听得见说话声。','入大川'],
 ['松下问童子','贾岛《寻隐者不遇》','12','在松树底下向小童打听。','上门间'],
 ['夜来风雨声','孟浩然《春晓》','234','昨晚刮起了风，又落了雨。','云雪生'],
 ['举头望明月','李白《静夜思》','342','抬头看向天上明亮的月亮。','日朋朝'],
 ['千山鸟飞绝','柳宗元《江雪》','012','万径人踪灭的上一句，飞鸟都不见了。','干川乌'],
 ['红豆生南国','王维《相思》','120','红色的豆子生长在南方。','头声东豆米'],
 ['明月松间照','王维《山居秋暝》','013','月亮的光从松林间洒下。','日田门'],
 ['清泉石上流','王维《山居秋暝》','012','山泉清澈，流过石面。','晴白右'],
 ['海上生明月','张九龄《望月怀远》','234','海面升起一轮明月。','升日朋'],
 ['独钓寒江雪','柳宗元《江雪》','134','一位渔翁，守在冰凉的江面和大雪里。','钩河雨'],
 ['孤帆远影碧空尽','李白《黄鹤楼送孟浩然之广陵》','130','孤零零的帆船，远去只剩影子。','凡景狐'],
 ['两岸猿声啼不住','李白《早发白帝城》','230','峡江两边，此起彼伏的是猿的叫声。','袁生江'],
 ['碧玉妆成一树高','贺知章《咏柳》','145','春柳如同碧玉，从枝到叶铺满整棵树。','王于术'],
 ['飞流直下三千尺','李白《望庐山瀑布》','453','瀑布落下，诗人夸它有几千尺高？','二干上'],
 ['小荷才露尖尖角','杨万里《小池》','014','新生的荷叶只展开了一点儿。','少何失'],
 ['停车坐爱枫林晚','杜牧《山行》','450','诗人为傍晚红艳的枫树林停下车。','风村亭'],
 ['不识庐山真面目','苏轼《题西林壁》','236','站在山里，看不清整座庐山的模样。','户川日']
]
const similar=['出仙屿凶','永冰泉木','入八大个','目白田曰','用目日朋','上卜不丁','乙二十丨','三一工土','干午十于','必小火少','右古百口','两雪西而','位音辛六','牛主王土','凡凤几飞','乏文又乙','父义丈交','丸力刀几','万力户刀','木下丕本']
export const modes={
 stone:['碑中寻字','看一眼拓片，认出今天的写法。','辨'],
 join:['偏旁合璧','猜字谜，按顺序选两块部件。','合'],
 line:['诗笺拾遗','读诗，在空白处依次放回汉字。','诗'],
 pair:['墨影翻牌','一张拓片配一张今字，翻出所有对子。','双']
}
const number=(x,limit=999999)=>Number.isSafeInteger(x)&&x>=0&&x<=limit?x:0
export function readRecord(raw){
 return {
  runs:number(raw?.runs),book:number(raw?.book??raw?.runs),next:number(raw?.next??raw?.runs),record:number(raw?.record,10000),streak:number(raw?.streak,200),
  stars:[0,1,2].map(i=>number(raw?.stars?.[i],3)),
  moves:Array.isArray(raw?.moves)?raw.moves.filter(Number.isSafeInteger).slice(0,512):[],
  report:raw?.report&&number(raw.report.stars,3)?{
   score:number(raw.report.score,10000),stars:number(raw.report.stars,3),
   streak:number(raw.report.streak,200),errors:number(raw.report.errors),helps:number(raw.report.helps),
   tier:number(raw.report.tier,3)||1,xp:number(raw.report.xp)
  }:null
 }
}
// Deterministic rotations keep an unfinished book identical after a reload.
// Each lap visits a full bank before returning to a previous item.
export function roundFor(mode,runs){
 const tier=Math.min(3,runs+1),rnd=seeded(8507+runs*73697+Object.keys(modes).indexOf(mode)*739)
 const memory=mode==='pair',count=memory?[3,4,6][tier-1]:tier+3
 const offset=memory?[0,3,7][tier-1]+Math.max(0,runs-2)*6:[0,4,9][tier-1]+Math.max(0,runs-2)*6
 const ids=mix(range(count).map(n=>(n+offset)%20),rnd)
 const picks=(answer,decoys)=>mix([...answer,...mix([...new Set([...decoys].filter(v=>!answer.includes(v)))],rnd).slice(0,1+tier)],rnd)
 const cards=memory?mix(ids.flatMap(id=>[{id,stone:true},{id,stone:false}]),rnd):[]
 const tasks=memory?[]:ids.map(id=>{
  if(mode==='stone'){
   const t=tang[id],answer=t.modern
   return {id,answer,choices:picks(answer,similar[id]),hint:t.hint,explain:'碑上「'+t.glyph+'」'+(t.glyph===answer?'，见「'+t.phrase+'」。':'，今写「'+answer+'」。')}
  }
  if(mode==='join'){
   const [glyph,answer,side,riddle,hint,other]=compounds[id]
   return {id,answer,choices:picks(answer,other),glyph,side,riddle,hint,explain:answer[0]+' ＋ '+answer[1]+' 合成「'+glyph+'」。'}
  }
  const [line,source,positions,hint,other]=poems[id]
  const gaps=[...positions].slice(0,tier).map(Number).sort((a,b)=>a-b)
  const answer=gaps.map(k=>line[k]).join('')
  return {id,answer,choices:picks(answer,other),line,gaps,source,hint,explain:'「'+line+'」 · '+source}
 })
 return {mode,book:runs,tier,count,cards,tasks,points:0,completed:0,perfect:0,streak:0,best:0,miss:0,wrong:-1,used:[],matched:[],flipped:[],helps:0,errors:0,hinted:false,msg:'',waiting:false,done:false}
}
function mistake(s,n,message){
 s.errors++;s.miss++;s.streak=0;s.wrong=n;s.msg=message
}
function correct(s,explanation){
 if(!s.miss){s.streak++;s.perfect++}
 s.best=Math.max(s.streak,s.best)
 const points=Math.max(35,100-s.miss*25)+Math.min(Math.max(s.streak-1,0),3)*10
 s.points+=points;s.completed++;s.msg=explanation+' ＋'+points+' 分'
 s.wrong=-1;s.waiting=true
}
export function advance(s,choice){
 if(s.done||!Number.isSafeInteger(choice))return false
 const memory=s.mode==='pair',task=s.tasks[s.completed]
 if(s.waiting){
  if(choice!==-2)return false
  s.done=s.completed===s.count
  s.flipped=[];s.used=[];s.miss=0;s.wrong=-1;s.hinted=false;s.waiting=false;s.msg=''
  return true
 }
 if(choice===-1){
  if(s.hinted)return false
  s.hinted=true;s.helps++;s.streak=0;s.miss++
  s.msg=memory?'看金边，记住这一对的位置。':task.hint+' 下一格试试「'+task.answer[s.used.length]+'」。'
  return true
 }
 if(memory){
  const card=s.cards[choice]
  if(!card||s.matched.includes(choice))return false
  if(s.flipped.length===2){s.flipped=[];s.wrong=-1;s.msg=''}
  if(s.flipped.includes(choice))return false
  s.flipped.push(choice)
  if(s.flipped.length===2){
   const [a,b]=s.flipped.map(k=>tang[s.cards[k].id])
   if(a===b){
    s.matched.push(...s.flipped)
    correct(s,'配成「'+a.glyph+'」'+(a.glyph!==a.modern?'与「'+a.modern+'」':'')+'。')
   }else{
    mistake(s,choice,'一个是「'+a.modern+'」，一个是「'+b.modern+'」。记住位置，再翻一张。')
   }
  }else s.msg=card.stone?'再翻它的今字。':'再翻对应的拓片。'
  return true
 }
 if(!task.choices[choice]||s.used.includes(choice))return false
 if(task.choices[choice]!==task.answer[s.used.length]){
  if(s.wrong===choice)return false
  mistake(s,choice,'再看看。'+task.hint+(s.miss>1?' 试试「'+task.answer[s.used.length]+'」。':''))
 }else{
  s.used.push(choice);s.wrong=-1;s.msg='对了，接着补下一格。'
  if(s.used.length===task.answer.length)correct(s,task.explain)
 }
 return true
}
export function replayRound(mode,record){
 const state=roundFor(mode,record.book)
 for(const n of record.moves)advance(state,n)
 return state
}
export function finishRound(record,state){
 if(!state.done||record.report)return
 const {tier,points:score,best:streak,errors,helps}=state
 const stars=errors+helps===0?3:errors+2*helps<=Math.ceil(state.count*.67)?2:1
 record.runs++;record.next=Math.max(record.next,state.book+1);record.record=Math.max(score,record.record);record.streak=Math.max(streak,record.streak)
 record.stars[tier-1]=Math.max(record.stars[tier-1],stars)
 record.moves=[]
 record.report={tier,stars,score,streak,errors,helps,xp:0}
 return record.report
}
