// Ten lenses on the same 29 characters. Original teaching diagrams, never
// diplomatic transcriptions. Ancient/modern substitutes are labelled in the UI.
// Coordinates are shared by the nib, stroke judge, keyboard and demonstrations.
export const hands=[
 {id:'bone',name:'甲骨文',era:'商代晚期',kind:'刻辞',mark:'刻',pair:'seal',example:'日',
  hint:'顺着刻痕走，转角处停一停。',feature:'短直线多，角度分明',
  title:'龟甲上的一天',source:'殷墟甲骨刻辞',
  birth:'商代晚期，王室占卜常把所问的事刻在龟甲或兽骨上。甲骨文已能记人名、时间和事件，是成熟的文字系统。',
  shift:'刻写的线条常见直折，同一字会有不同写法。商代青铜器上也有铭文，两种材料曾同时使用。',
  ask:'见到商代器物上的字，能直接称作甲骨文吗？',choices:['可以，年代相同就行','还要看它写在哪里'],answer:1,why:'甲骨文按载体得名。若字在青铜器上，通常归入金文。'},
 {id:'bronze',name:'大篆',era:'先秦',kind:'古文字的统称',mark:'籀',pair:'seal',example:'山',
  hint:'留心弧线和外轮廓的开合。',feature:'弧线有起伏，形体较自由',
  title:'石头上留下的狩猎诗',source:'秦石鼓文',
  birth:'“大篆”有不同用法。狭义常指籀文，广义也用来统称小篆以前的多种古文字。本帖从石鼓文取意。',
  shift:'秦石鼓上刻有游猎诗，字形既有圆转，也有方折。秦系文字逐渐规整，为后来的小篆奠定基础。',
  ask:'“大篆”里的“大”说的是刻字尺寸吗？',choices:['不是，它是历史分类名','是，放大就成大篆'],answer:0,why:'分类要看文字形体和历史背景。一枚小小的印也可以刻大篆。'},
 {id:'seal',name:'小篆',era:'秦',kind:'篆书',mark:'篆',pair:'clerical',example:'木',
  hint:'弧线慢转，尽量把空白分匀。',feature:'纵长匀整，圆转连贯',
  title:'让各地读懂同一纸诏令',source:'秦权量诏文与刻石',
  birth:'战国各地写法不尽相同。秦统一后推行书同文，以秦系篆书为基础整理字形，小篆用于正式铭刻等场合。',
  shift:'小篆常见修长圆转的笔线。书写事务繁多时，简便的隶写早已并行。篆书后来仍常见于印章、碑额。',
  ask:'秦代的日常文书一定都写小篆吗？',choices:['是，秦只允许一种笔法','不一定，简牍也有隶写'],answer:1,why:'规范文字和实际用笔是两件事。秦简能让我们看到书吏怎样省时落笔。'},
 {id:'clerical',name:'隶书',era:'战国秦汉',kind:'书体',mark:'隶',pair:'regular',example:'三',
  hint:'先按后提，长横末端再向上挑。',feature:'横向舒展，主笔起伏',
  title:'为什么一横像燕尾',source:'东汉《曹全碑》',
  birth:'战国秦系文字的简便写法逐渐发展成隶书。曲线变作点横撇捺，结构也随之调整，这一过程常称隶变。',
  shift:'到东汉，有的碑刻字势扁阔，长横出现明显的波磔。看看《曹全碑》，一字之内只有少数笔画特别舒展。',
  ask:'临这类汉隶，哪种做法更能突出主笔？',choices:['让一笔舒展，其余收住','把每横都挑得一样高'],answer:0,why:'主笔舒展、次笔收敛才有疏密变化。波磔也并非所有隶书的必备特征。'},
 {id:'cursive',name:'草书',era:'汉至唐',kind:'书体',mark:'草',pair:'running',example:'水',
  hint:'看清连笔省去了哪里，再一气写过。',feature:'点画有省并，转折连成势',
  title:'一笔能走多远',source:'唐孙过庭《书谱》',
  birth:'汉代隶书的快写逐渐形成有法度的草写。章草还保留一些隶意，今草更常连转、省并点画。',
  shift:'晋唐书家各擅其长。孙过庭以草书论书，唐代张旭、怀素又把起伏放大的狂草写得气象万千。',
  ask:'为何初学草书要把它与较规整的字对看？',choices:['只为判断谁写得快','找出有规律的省并'],answer:1,why:'草法有约定的符号和笔路。知道省掉、合并了什么，才能从连线里读出字。'},
 {id:'regular',name:'楷书',era:'汉末至唐',kind:'书体',mark:'楷',pair:'yan',example:'大',
  hint:'看清起止，每笔落稳再抬手。',feature:'点画独立，重心平稳',
  title:'端正的字也有性格',source:'唐欧阳询《九成宫醴泉铭》',
  birth:'汉末魏晋，新的写法在隶书基础上逐步发展。楷书点画分明，横竖撇捺各有清楚的起收，魏晋以后日益成熟。',
  shift:'到唐代，写楷书的名家留下多种范本。欧阳询结构严紧，颜真卿的成熟楷书更显宽博，端正也能有不同气质。',
  ask:'唐碑中的楷字有的紧、有的宽，说明什么？',choices:['同一书体也有个人风格','必有一件年代写错了'],answer:0,why:'书体提供共同的点画规则。不同书家对轻重、间距的处理，能让字各有性格。'},
 {id:'running',name:'行书',era:'汉末至东晋',kind:'书体',mark:'行',pair:'regular',example:'人',
  hint:'两笔之间轻轻带过，留住字的骨架。',feature:'起收呼应，偶有牵丝',
  title:'隔着千年看一次聚会',source:'传唐冯承素摹《兰亭序》',
  birth:'汉末以来的日常手写讲究流便。行书与楷、草的演变相互交织，点画之间常有呼应，有时带出细细的牵丝。',
  shift:'东晋永和九年，王羲之作《兰亭序》。原迹未见传世，今天常见的是后人的摹本和刻本。各本细节可能不同。',
  ask:'看唐摹《兰亭序》，哪句话更稳妥？',choices:['每处墨迹都出自王羲之','它保留了后人所摹的笔意'],answer:1,why:'题为“摹本”就要分清原作者与摹写者。摹本很珍贵，也保留了摹写时的选择。'},
 {id:'yan',name:'颜体',era:'唐',kind:'个人楷书风格',mark:'颜',pair:'regular',example:'田',
  hint:'横画稍收，竖画撑开，留足字内空白。',feature:'竖画丰厚，结体宽博',
  title:'同一个人，两块碑',source:'《多宝塔碑》与《颜勤礼碑》',
  birth:'颜真卿在唐代楷书的传统中磨炼笔法。天宝十一载（752）的《多宝塔碑》点画严整，结构较紧。',
  shift:'大历十四年（779）的《颜勤礼碑》更显宽博浑厚。这里选取成熟颜楷横细竖厚、外框饱满的特点来练习。',
  ask:'想看颜真卿风格怎样变化，哪组线索更合适？',choices:['比较他早晚两块碑的同字','只数一块碑有多少字'],answer:0,why:'同一书家、同一个字、不同年代，有助观察笔法的变化。也要考虑刻工和拓印造成的差异。'},
 {id:'song',name:'宋体',era:'宋刻至明清',kind:'印刷字体',mark:'刊',pair:'regular',example:'上',
  hint:'平横直竖，观察右端的三角顿角。',feature:'横细竖粗，末端有饰角',
  title:'翻开书页，看见刀与木',source:'宋、明雕版印本',
  birth:'宋代雕版印书兴盛，书写、上版、刻制和印刷共同影响字形。宋刻本仍有许多模仿楷书笔意的面貌。',
  shift:'到明代，横细竖粗、转角清楚的刻书字体逐渐定型。后来通称宋体，今天仍常用于正文排印。这里沿字的骨架描线。',
  ask:'只凭“宋体”这个名字，能把一本书断为宋版吗？',choices:['能，字名就是刻印年代','不能，还得查版刻和题记'],answer:1,why:'字体名称不等于印刷年代。宋体经历长期演变，今天的电子书也会使用。'},
 {id:'mao',name:'毛体',era:'二十世纪',kind:'个人书写风格',mark:'意',pair:'cursive',example:'天',
  hint:'轻线疾过，重笔驻留，末笔放开。',feature:'欹侧开张，轻重反差大',
  title:'把节奏写进一行诗',source:'毛泽东诗词手迹',
  birth:'“毛体”常用来称毛泽东的个人书法风格。他长期研习古代碑帖，书写从早年的工整走向更自由的行草。',
  shift:'成熟作品常以大小错落、轻重转换和长线条形成节奏。这里从行草的提按与取势入手，写一份当代教学意临。',
  ask:'看过一个放得很开的草字，能就此认定作者吗？',choices:['还要核对出处与整篇手迹','能，笔画长就是证据'],answer:0,why:'不同书家都可能拉长笔画。作者判断还要核对来源、年代和通篇笔法。'}
]
export const handById=Object.fromEntries(hands.map(h=>[h.id,h]))
const parse=s=>s.split('/').map(l=>l.split(' ').map(p=>[+p.slice(0,2),+p.slice(2)]))
const fit=(lines,x,y,w,h)=>lines.map(l=>l.map(([u,v])=>[x+u*w/100,y+v*h/100]))
const compose=(fn)=>{
 const a=Object.fromEntries(Object.entries(fn).map(([k,v])=>[k,parse(v)]))
 a.林=[...fit(a.木,2,4,51,96),...fit(a.木,43,0,55,98)]
 a.森=[...fit(a.木,11,0,78,52),...fit(a.木,0,41,50,59),...fit(a.木,43,40,56,60)]
 a.明=[...fit(a.日,0,15,49,73),...fit(a.月,40,0,61,100)]
 a.雪=[...fit(a.雨,0,2,100,52),...a.雪]
 return a
}

// Pictorial exercises and a second set of regularized seal forms. Characters
// lacking a safe historical match use a modern scaffold, not a claimed reading.
const old=compose({
 一:'1754 8450',二:'3030 7026/1675 8571',三:'2025 7821/2849 7147/1379 8774',
 上:'3642 6340/1670 8567',中:'1938 1864 8061 7936 1938/5009 4989/4814 3020 1319/4982 6685 8181',
 下:'1529 8726/3561 6560',人:'6513 4237 3365 1881/4237 6467 8181',
 大:'1435 5032 8733/5012 5050 3080 1685/5050 6877 8486',
 小:'2339 1567/5017 4983/7533 8863',口:'1829 2659 4375 6469 7751 8225/2029 8225',
 田:'1619 1781 8380 8217 1619/3719 3780/6118 6180/1741 8240/1760 8260',
 回:'5238 3442 3156 4465 6564 7350 6928 5019 2519 1139 1570 3884 6782 8970',
 山:'1930 2074 4781 8172 8131/4909 4781',川:'3215 1742 2358 1279/5614 4243 4759 3683/8318 6945 7458 6486',
 水:'6110 4341 5755 3989/2831 1745/3160 2275/7522 6535/8050 6772',
 日:'5013 2718 1441 1959 3578 5879 8066 8341 6820 5013/4550 5650',
 月:'2713 4950 2285 6271 7742 6122 2713/5942 6054',
 木:'5012 4986/1821 3341 5049 6939 7917/2157 4154 5050 6353 8368',
 王:'3021 7020/2246 7943/5019 5073/1571 5077 8571',
 玉:'2021 7818/2049 7746/1979 7776/5009 4989',
 主:'4111 5519/2029 7626/2950 7050/4928 5081/1383 8580',
 天:'3812 3928 5928 6012 3812/1741 8440/4928 4854 2581/4854 7483',
 地:'1239 3538/2315 2267/1072 3763/4229 4377 5379 8180 9065/6214 6067/3253 8128 7858 7058',
 云:'2119 7818/1338 8436/4858 5852 7161 6776 4184 2165 3037',
 雨:'1119 8720/1320 1238/8719 8738/2836 2749/4933 5047/7038 7051/2866 2879/5065 5081/7067 7282',
 雪:'2257 7956 7785 1786/2469 7869'
})
const sealForms=compose({
 一:'1850 8250',二:'2927 7127/1474 8674',三:'2120 7920/2549 7549/1480 8680',
 上:'5015 5077/1677 8477',中:'2031 2067 8067 8031 2031/5009 5091',
 下:'1622 8422/5022 5084',人:'5312 5042 3763 1587/5042 6068 8387',
 大:'1536 8536/5010 5051 3677 1688/5051 6477 8488',
 小:'3130 2952 1369/5011 5089/6930 7152 8769',
 口:'2419 2376 3182 6982 7776 7619/2419 7619',
 田:'2017 2076 2784 7384 8076 8017/2017 8017/2050 8050/5017 5084',
 回:'5011 2512 1919 1981 2588 7588 8181 8119 7512 5011/5033 3634 3665 6465 6434 5033',
 山:'2426 1755 1873 2981 5079 7181 8273 8355 7626/5010 5079',
 川:'2911 2243 2462 1588/5411 4743 4962 4088/8011 7343 7562 6688',
 水:'5310 4147 5953 4789/3224 2737 1544/3349 3068 1678/8322 7032 6749/8555 7363 6876',
 日:'5012 2912 2419 2481 2988 7188 7681 7619 7112 5012/2450 6550',
 月:'2112 5920 7840 7860 5979 2188/2112 3845 3855 2188/3850 6550',
 木:'5011 5089/1632 8432/5032 2944 1964 1386/5032 7144 8164 8786',
 王:'2316 7716/2648 7448/5016 5084/1484 8684',
 玉:'2321 7721/2349 7749/2377 7777/5008 5092',
 主:'4210 5619/2329 7729/2855 7255/5029 5084/1684 8484',
 天:'3313 6713/1635 8435/5013 5051 3677 1688/5051 6477 8488',
 地:'1237 3737/2411 2474/1078 3870/4324 4376 5086 7986 8875/6109 6168/3150 8127 8160 7158',
 云:'2218 7818/1637 8437/5037 2262 2779 5184 7577 7758 6052 4860 5367',
 雨:'1514 8514/1749 1724 1714 8314 8350/5014 5084/3140 3151/3165 3178/6940 6951/6965 6978',
 雪:'2358 7758 7785 2385/2372 7772'
})
const bronzeForms={...sealForms,
 日:parse('5011 2618 1947 2678 5087 7478 8147 7418 5011/3850 6250'),
 月:parse('2513 4450 2487 6473 7650 6725 2513/4951 6251'),
 木:parse('5010 5090/1824 2737 5041 7234 8317/1780 3062 5040 7364 8180'),
 山:parse('1825 1549 2476 4979 7775 8447 8024/4909 4979'),
 水:parse('5310 4339 5859 4689/2726 2139 1245/3053 2966 1377/8422 7132 6545/8654 7161 6576')
}
const fast=compose({
 一:'1355 2756 7043 8647',
 二:'2534 6630 6922 5934/1475 5470 7968 8772',
 三:'2528 6224 7420 3639 2749 6444 7139/1476 6071 8171 8875',
 上:'5015 4539 6932 6137 4539 4273/1181 5372 7972 8776'.replace('4639 6465 7040 6134 4539','4539 6932 6137 4539'),
 中:'1535 2066 1538 7521 8426 7260 3464 2261/5211 4590',
 下:'1129 6520 8419 4932 4488 4742 7354',
 人:'5417 4642 3058 1182/4942 5963 7481 8981',
 大:'1740 6531 8332 6732/5111 4841 3058 1185/5040 6676 8681',
 小:'5313 4677 4188 3077/2937 1749 1463/6832 8262 8662',
 口:'1733 2471/2032 7222 8028 6267 2472 6770 7374',
 田:'1819 2184/1920 7610 8518 7483 6183/3645 6541 5431 4633 4373 2678 7270',
 回:'1819 1787/1920 7110 8318 7482 6283/3240 3559 3840 5741 6256 2650 4262/1883 7077',
 山:'5509 4772 2671 1669 1835 1968 2476 7170/8429 7779',
 川:'2720 2148 1377/5121 4369 6115 7462 7381 6886',
 水:'5409 4681 4088 2978/1243 3434 3742 2367 1177/7720 6538 5139 7267 8974',
 日:'2819 2284/2921 7111 7819 6780 5979/2447 5840 5335 2377 6971',
 月:'3415 2751 1683/3418 7310 8117 6786 5280/3138 5740 2759 6050',
 木:'1538 6330 7831/5409 4589 4735 3257 1276/5237 6967 8677',
 王:'2319 7113 4628 4345 6640 3148/5242 4774/1383 5569 8170 8675',
 玉:'2319 7113 4628 4345 6640 3148/5242 4774/6253 7262/1383 5569 8170 8675',
 主:'4412 5421 4519/2029 6625 7424 4451 6850 3256 5047 4575/1282 6269 8573',
 天:'2521 6316 7014 5040 1439 7030 8133/5218 4246 3258 1280/4940 6874 8783',
 地:'1339 3531 2435 2716 2068 0973 3060/3553 7826 7551 6757/6208 5461/4426 3774 4784 8377 8963',
 云:'2520 6315 7114/1543 7233 8240 4937 2077 6766 5656 7784',
 雨:'1819 7111/1931 1481 1931 7530 8229 7681 6580/5218 4373/2646 3546 2663 3466/5844 6950 5763 6866',
 雪:'2157 7152 7856 6781 2570 6164 2170 1687 7481'
})
// Semi-cursive pairs keep the character's main strokes, with a fine return
// between selected strokes. Pairs use zero-based indices into the regular study.
const ligatures={三:[0],上:[0],中:[1],下:[1],大:[],小:[1],口:[1],田:[2],回:[3],山:[1],川:[1],水:[2],日:[2],月:[2],明:[2,6],木:[],林:[1,6],森:[2,5,10],王:[0],玉:[0,3],主:[1],天:[0],地:[1,4],云:[1],雨:[4,6],雪:[4,6,9]}
function soften(path,ratio){
 if(!ratio||path.length<3)return path
 const pts=[path[0]]
 const mix=(p,q,k)=>p.map((v,i)=>v*(1-k)+q[i]*k)
 for(let j=1;j<path.length-1;j++){
  const mid=path[j],a=mix(mid,path[j-1],ratio),b=mix(mid,path[j+1],ratio)
  pts.push(a)
  for(let m=1;m<=5;m++)pts.push(mix(mix(a,mid,m/5),mix(mid,b,m/5),m/5))
 }
 pts.push(path.at(-1))
 return pts
}
const bound=v=>Math.min(94,Math.max(6,v))
const horizontal=(a,b)=>Math.abs(a[1]-b[1])<Math.abs(a[0]-b[0])*.21
export function studyPaths(id,glyph,base){
 if(id==='regular')return base
 const ancient=['bone','bronze','seal'].includes(id),free=['cursive','mao'].includes(id)
 const source=ancient?(id==='bone'?old:id==='bronze'?bronzeForms:sealForms):free?fast:null
 let lines=source?source[glyph]:base
 return lines.map((line,i)=>{
  let path=line.map(([x,y],j)=>{
   const a=line[j-1]||line[j+1]
   if(id==='bronze')return [50+(x-50)*1.09+1.7*Math.sin(y*.12),50+(y-50)*.89+(50-x)*.063]
   if(id==='seal')return [50+(x-50)*.86,y]
   if(id==='clerical')return [50+(x-50)*1.1,51+(y-50)*.74+(x-50)*.044]
   if(id==='mao')return [x+(49-y)*.18+(j===line.length-1?(x>50?5:-4):0),y+(50-x)*.115+Math.sin(x/13)*3.4]
   if(id==='running')return [x+(50-y)*.094,y+(50-x)*.077]
   if(id==='yan')return [50+(x-50)*1.065,y+(x-50)*.031]
   if(id==='song')return [Math.abs(x-a[0])<Math.abs(y-a[1])*.1?Math.round((x+a[0])/2):x,horizontal(a,[x,y])?Math.round((a[1]+y)/2):y]
   return [x,y]
  })
  const first=path[0],last=path.at(-1)
  if(id==='song')for(let j=1;j<line.length;j++){
   if(horizontal(line[j-1],line[j]))path[j][1]=path[j-1][1]
   if(Math.abs(line[j-1][0]-line[j][0])<Math.abs(line[j-1][1]-line[j][1])*.1)path[j][0]=path[j-1][0]
  }
  if(id==='clerical'&&horizontal(first,last)&&last[0]-first[0]>54){
   const [x,y]=path.pop();path.push([x-9,y+1],[x+1,y-3])
  }
  if(['yan','running','clerical'].includes(id)&&path.length===2){
   const [x,y]=first,[u,v]=last
   path.splice(1,0,[(u+x)/2+(id==='yan'?Math.sign(x-50)*Math.abs(v-y)*.044:id==='running'?1.7:-1),(v+y)/2+(id==='running'?2:-1)])
  }
  if(id==='running'&&ligatures[glyph]?.includes(i-1))path[0][0]-=2
  path=path.map(p=>p.map(bound))
  const ratio=({bone:0,bronze:.3,seal:.41,cursive:.36,mao:.28,regular:0,running:.24,yan:.09,clerical:.14,song:0})[id]
  const curved=soften(path,ratio)
  // The keyboard follows deliberate turns, not the adaptive spline samples.
  if(curved!==path)Object.defineProperty(curved,'nodes',{value:path})
  return curved
 })
}

export function labelFor(id,glyph){
 if(['bronze','seal','bone'].includes(id)){
  if('地雪主回云'.includes(glyph))return '借今字结构练线，不作古文字例证'
  return '古文字形示意，笔路为教学设计'
 }
 if(id==='song')return '印刷字骨架描线，饰角随笔生成'
 if(id==='mao'||id==='yan')return '个人风格意临，非书家原迹'
 if(id==='cursive')return '省连练习，草法还可有别写'
 return '书院教学拟写'
}
export function nib(id,t,dx,dy,small=false){
 const vertical=Math.abs(dy)/(Math.hypot(dx,dy)||1),fade=1-t
 const press=Math.sin(Math.PI*t),start=Math.exp(-((t/.12)**2)),end=Math.exp(-((fade/.12)**2))
 const dot=small?.77:1
 if(id==='bone')return 1.42*(.65+press*.47+.08*Math.sin(18*t))*dot
 if(id==='bronze')return (2.4+press*.55+.34*Math.sin(9*t))*dot
 if(id==='seal')return 1.98*dot
 if(id==='song')return (1.08+2.57*vertical)*dot
 if(id==='clerical')return (1.83+.36*vertical+start*1.06+Math.exp(-(((t-.887)/.103)**2))*2.15-end*.92)*dot
 if(id==='cursive'||id==='running'||id==='mao'){
  const k=id==='running'?1:id==='mao'?1.21:.95
  return dot*k*(.68+Math.sin((id==='running'?1.2:2.1)*Math.PI*t+.88)**2*1.92+1.15*vertical+.8*start)*(1-.88*t**6)
 }
 const outgoing=dy>0&&dx<-.15*Math.abs(dy)
 const rising=dy<-.4*Math.abs(dx)&&t>.77
 const width=id==='yan'?1.96+vertical*2.2:2.06+vertical*.77
 const spread=dx>0&&dy>.26*dx&&dx>.3*dy
 const flick=rising?1-.98*t**5:outgoing?1-.98*t**2.5:spread?1-.99*t**8:1
 const weight=spread?Math.sin(t**2.5*Math.PI)*1.82:.52*Math.exp(-(((t-.925)/.095)**2))
 return dot*(width+start*.39+press*.06+weight)*(1-.52*t**22-.48*fade**24)*flick
}
// Sweep a variable nib over equal arc lengths. A single contour avoids the
// alpha buildup of overlapping circles and leaves the guides legible.
export function sweep(ctx,samples,id,color,small=false){
 if(samples.length<2)return
 const left=[],right=[]
 for(let i=0;i<samples.length;i++){
  const p=samples[i],a=samples[Math.max(0,i-1)],b=samples[Math.min(samples.length-1,i+1)]
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1
  const r=nib(id,i/(samples.length-1),dx,dy,small)
  left.push([p[0]-dy*r/l,p[1]+dx*r/l]);right.push([p[0]+dy*r/l,p[1]-dx*r/l])
 }
 const poly=pts=>{ctx.beginPath();ctx.moveTo(...pts[0]);for(const p of pts.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fill()}
 ctx.fillStyle=color
 poly([...left,...right.reverse()])
 const a=samples[0],b=samples.at(-1)
 const oval=([x,y],rx,ry,r)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,r,0,Math.PI*2);ctx.fill()}
 const [x,y]=b,[u,v]=a
 const angle=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0])
 if(id==='song'){
  if(horizontal(samples.at(-3)||a,b)&&x>u)poly([[x-7,y+.9],[x-3,y-4.1],[x+2.2,y+.25],[x+2.2,y+1.02]])
  if(!horizontal(a,samples[2]||b))poly([[u-3.5,v+1.7],[u-4.3,v-1.8],[u+5.3,v+.3],[u+3,v+2.7]])
 }else if(id==='bronze'||id==='seal'){
  const r=(id==='seal'?1.98:2.45)*(small?.77:1)
  oval(a,r,r,0);oval(b,r,r,0)
 }else if(id!=='bone'){
  const thick=id==='yan'?1.25:id==='clerical'?.95:1
  const f=(small?.79:1)*thick
  const regular=id==='regular'||id==='yan'
  const s=angle(a,samples[1]),e=angle(samples.at(-2),b)
  if(regular){
   const cap=(o,theta,dir)=>{
    const cs=Math.cos(theta),sn=Math.sin(theta)
    const r=nib(id,.035,cs,sn,small)
    const pt=(h,k)=>[o[0]+r*(cs*h*dir-sn*k),o[1]+r*(sn*h*dir+cs*k)]
    const tilt=Math.abs(sn)>.8?-.29:.42
    ctx.beginPath();ctx.moveTo(...pt(-.8,-.92))
    ctx.bezierCurveTo(...pt(.31,-1.23),...pt(.81,-1),...pt(.7,tilt))
    ctx.quadraticCurveTo(...pt(.64,1.3),...pt(-.75,.94));ctx.fill()
   }
   cap(a,s,-1)
   if(Math.abs(e)<.35||Math.abs(e-Math.PI/2)<.18)cap(b,e,1)
  }else{
   oval(a,2.55*f,1.85*f,s+.7)
   if(id==='clerical'&&Math.abs(e)<.1)oval(b,2.4*f,1.6*f,-.52)
  }
 }
}
export function silk(ctx,id,glyph,i,a,b,color){
 if(id!=='running'||!ligatures[glyph]?.includes(i)||!a||!b)return
 const [x,y]=a,[u,v]=b
 ctx.strokeStyle=color;ctx.lineWidth=.67;ctx.beginPath();ctx.moveTo(x,y)
 ctx.bezierCurveTo(x+2,y+3,u-3,v-2,u,v);ctx.stroke()
}

