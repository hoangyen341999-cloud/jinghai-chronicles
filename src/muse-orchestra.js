// Save format: retain bits 0–21 of existing works. Bits 22–28 carry the
// pipa. The two drum heads have their own bits; striking together sets both.
// The legacy pulse (bit 21) remains independent of the live percussion.
export const melodyStart=[0,7,14,22]
export const drumLeft=1<<29,drumRight=1<<30,drumBoth=drumLeft|drumRight
export const drumKey=k=>k<3?1:k===3?3:5
export const maskFor=(v,k)=>v===4?(k<3?drumLeft:k===3?drumBoth:drumRight):1<<(melodyStart[v]+k)
export const course=[
 {name:'筝',title:'宫筵和拍',score:'0235.32.0',hint:'顺着金点扫过琴弦，听听连奏与留白。',touch:'轻拨琴弦，滑过多弦可连奏',
  source:'《唐人宫乐图》 · 台北故宫博物院',
  text:'画上有人弹筝、弹琵琶，也有人站在一旁拿拍板为大家合拍。先听一遍，再替这场茶宴接一段短句。'},
 {name:'洞箫',title:'赤壁月下',score:'5.43.2.35.3',hint:'按住发长音，顺着竹管移指换音。',touch:'按住音孔吹奏，滑动可换音',
  source:'北宋 · 苏轼《赤壁赋》',
  text:'苏轼写舟中有客吹洞箫，随歌声相和。试着在两句中间松手，给想象中的歌者留一点空隙。'},
 {name:'编钟',title:'大晟余音',score:'0.5.1.6.3.0',hint:'敲响大小两钟，听一听相隔八度的宫音。',touch:'点钟腹敲响，双指可同时击钟',
  source:'上海博物馆 · 北宋大晟编钟',
  text:'徽宗时的大晟府掌管宫廷音乐。上博藏钟的正背有“大晟”和“蕤宾中声”的铭文。先敲大钟，再用小钟回答它。'},
 {name:'琵琶',title:'珠落玉盘',score:'0123.4.3210',hint:'划过四条弦扫奏，再点琴颈上的高音。',touch:'扫过四弦，长按轮奏，琴颈点高音',
  source:'上海音乐学院博物馆 · 琵琶',
  text:'唐代琵琶常用拨子弹奏，也出现了用手指弹的技法。试试连续扫弦，再按住一个音，听轮奏怎样把短音连起来。'},
 {name:'羯鼓',title:'两杖催花',score:'1.515.3.51.3',hint:'交替敲两面，点中间的金印合击。',touch:'敲左右两面，点中央金印合击',
  source:'故宫博物院 · 羯鼓，引唐南卓《羯鼓录》',
  text:'羯鼓在唐代开元、天宝年间盛行。鼓身形似漆桶，放在小座上，用两根木杖敲击。跟着示范，把轻重两种鼓声交织在一起。'}
]
export const lessonInfo='取意唐宋文物与诗文。曲句为新作，音位、指法和形制按游戏简化。'
export const phrase=i=>[...course[i].score].filter(c=>c!=='.').map(Number)
export const lessons=(catalog,i)=>Number(catalog?.[i])||0
export function nextBeat(v,seq,step,k){
 const key=v===4?drumKey(k):k
 return seq[step]===key?step+1:step
}
