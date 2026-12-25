import {cleanClay} from './clay-data.js'
import {userPatch} from './own-fit.js'
import {cleanBody} from './physique.js'
import {cleanTress} from './tress-data.js'
import {animalHeads} from './zodiac.js'

// The editor, wardrobe and saved portraits use a single portable schema.
// Colour swatches are suggestions, never an allow-list for imported hexes.
const range=(key,label,value=50)=>({key,label,type:'range',min:0,max:100,step:1,default:value})
const choice=(key,label,options)=>({key,label,type:'choice',options,default:0})
const color=(key,label,options)=>({key,label,type:'color',options,default:options[0]})
export const faceGroups=[
 {id:'shape',label:'轮廓',fields:[
  color('tone','肤色',['#ffdabd','#ffe6d5','#ebbb9c','#dc9e7d','#c18260','#915a42','#65402e']),
  range('bone','骨相棱角',26),range('width','面宽'),range('length','面长'),range('cheeks','颧骨高度'),range('full','双颊丰盈'),range('jaw','下颌宽度'),range('chin','下巴长度'),range('tip','下巴翘度')
 ]},
 {id:'eye',label:'眉眼',fields:[
  color('iris','瞳色',['#95623c','#563a32','#bb812f','#12817b','#437ab5','#89448d','#92a5bb']),
  range('eyeWidth','眼裂宽度'),range('eyeHeight','眼睛开合'),range('spacing','眼距'),range('eyeY','双眼高低'),range('tilt','眼尾上扬'),range('pupil','虹膜大小'),range('socket','眼窝深度'),
  range('browY','眉眼距离'),range('browSize','眉毛粗细'),range('arch','眉峰高度'),range('browTilt','眉梢倾角')
 ]},
 {id:'nose',label:'鼻形',fields:[
  range('bridge','鼻梁高度'),range('noseLen','鼻长'),range('noseTip','鼻尖高度'),range('noseUp','鼻尖上翘'),range('ala','鼻翼宽度'),range('root','山根宽度')
 ]},
 {id:'lip',label:'唇形',fields:[
  color('rouge','唇色',['#b95a52','#bc3c46','#d26b61','#ad3047','#a7533c','#a74b69','#80504a']),
  range('mouthWidth','唇宽'),range('mouthY','唇部高低'),range('upper','上唇厚度'),range('lower','下唇厚度'),range('smile','嘴角弧度'),range('bow','唇峰起伏')
 ]},
 {id:'paint',label:'妆容',fields:[
  choice('beard','胡须',['净面','青茬','短髭','剑髯']),choice('scar','旧痕',['无','断眉','刀痕']),
  choice('mark','花钿',['随衣','素面','朱梅','新月','莲火','星雨']),
  color('ink','花钿色',['#b32d33','#cf7859','#c78e29','#207d72','#614e8a','#f5cb87']),
  range('markSize','花钿大小'),choice('mole','美人痣',['无','眼下','嘴角','眉心']),
  range('blush','胭脂',32),range('shadow','眼影',22),range('lash','眼线',45),range('freckles','雀斑',0)
 ]},
 {id:'hair',label:'发饰',fields:[
  choice('coif','发髻',['随衣','高髻','垂发','双鬟','束冠','侠髻','云龙冠']),
  choice('fringe','额发',['流苏','净额','斜绺','薄刘海','龙须','拂雪']),
  color('dye','发色',['#27222f','#342431','#633f34','#973f38','#234650','#677292','#d6d3d0']),
  choice('pin','簪花',['随衣','不簪','玉步摇','双流苏','竹玉簪']),
  choice('ear','耳坠',['青玉','不戴','珍珠','绯玉']),
  color('metal','簪钗色',['#ecb85d','#c7d1e6','#f0bdae','#80c9bd','#9b714a'])
 ]}
]
const fields=faceGroups.flatMap(g=>g.fields)
const classic=Object.fromEntries(fields.map(f=>[f.key,f.default]))
const swordsman={
 bone:79,width:47,length:72,cheeks:59,full:42,jaw:54,chin:59,tip:67,tone:'#f7cbaa',
 eyeWidth:53,eyeHeight:48,spacing:50,tilt:61,pupil:49,socket:58,browSize:60,browY:26,browTilt:74,arch:56,iris:'#50362a',
 bridge:68,noseLen:66,noseTip:56,noseUp:39,ala:49,root:47,rouge:'#9c453b',mouthWidth:52,smile:45,upper:40,lower:42,
 mark:1,coif:5,fringe:4,ear:1,pin:1,dye:'#221f2d',metal:'#ddaa5a',blush:11,shadow:9,lash:18
}
for(const field of fields)field.default=swordsman[field.key]??field.default
export function cleanFace(raw){
 const face={}
 if(!raw||typeof raw!=='object'||Array.isArray(raw))raw={}
 for(const item of fields){
  const v=Object.hasOwn(raw,item.key)?raw[item.key]:undefined,valid=typeof v==='number'&&Number.isFinite(v)
  face[item.key]=item.type==='color'?(typeof v==='string'&&/^#[\da-f]{6}$/i.test(v)?v.toLowerCase():item.default):
   item.type==='choice'?(valid&&Number.isInteger(v)&&v>=0&&v<item.options.length?v:item.default):
    valid?Math.min(100,Math.max(0,Math.round(v))):item.default
 }
 face.animal=Number.isInteger(raw.animal)&&raw.animal>0&&raw.animal<=animalHeads.length?raw.animal:0
 const body=cleanBody(raw.body),clay=cleanClay(raw.clay),tress=cleanTress(raw.tress)
 if([0,7,8,9].includes(raw.likeness)||(Number.isInteger(raw.likeness)&&raw.likeness>=16&&raw.likeness<=62))face.likeness=raw.likeness
 if(body)face.body=body
 if(face.likeness>=16&&userPatch(raw.personal))face.personal=raw.personal
 if(clay)face.clay=clay
 if(tress)face.tress=tress
 return face
}
export const facePresets=[
 ['照川',{}],
 ['绛雪',{width:44,length:42,cheeks:63,jaw:31,chin:32,eyeWidth:57,eyeHeight:62,tilt:69,iris:'#b36941',browSize:31,browY:49,browTilt:57,noseLen:32,bridge:41,ala:39,mouthWidth:41,upper:62,lower:63,bow:65,smile:57,mark:2,coif:3,pin:3,fringe:1,ear:3,blush:52,rouge:'#c03a47',tone:'#ffe3d2',shadow:51,lash:74}],
 ['逐风',{width:59,length:78,cheeks:48,jaw:82,chin:57,tip:65,eyeHeight:26,tilt:52,browY:14,browSize:87,browTilt:66,arch:23,bridge:66,root:53,noseLen:65,noseTip:63,ala:67,shadow:6,mouthWidth:62,smile:31,upper:37,lower:34,coif:4,fringe:2,pin:1,ear:1,blush:7,lash:12,rouge:'#a36451',tone:'#e9b997',iris:'#664031'}],
 ['听澜',{width:37,length:56,cheeks:56,jaw:43,chin:56,eyeY:41,eyeHeight:37,tilt:83,iris:'#188982',browTilt:76,arch:61,noseLen:57,root:34,ala:38,mouthWidth:49,upper:42,lower:56,smile:41,mark:3,ink:'#267b79',mole:1,coif:2,dye:'#253d52',fringe:1,pin:2,ear:2,metal:'#c7d1e6',rouge:'#a74b69',tone:'#ffe6d5',shadow:65,lash:77}],
 ['麦秋',{width:59,length:39,jaw:53,chin:40,full:78,eyeWidth:58,eyeHeight:82,spacing:61,browY:69,browSize:59,tilt:37,bridge:32,ala:64,noseLen:34,noseUp:68,rouge:'#b64c40',smile:79,bow:40,lower:74,iris:'#bb812f',tone:'#d99973',blush:47,freckles:72,coif:2,fringe:3,dye:'#613631',ear:2,pin:1}],
 ['霜华',{width:53,length:76,jaw:76,cheeks:68,full:32,chin:53,tip:65,socket:68,eyeWidth:57,eyeHeight:34,browY:36,browTilt:78,browSize:68,tilt:69,arch:26,iris:'#437ab5',bridge:74,noseLen:57,ala:48,upper:28,mouthWidth:54,rouge:'#995650',smile:33,mark:4,ink:'#587fb8',mole:2,coif:1,fringe:0,dye:'#a4aecb',metal:'#c7d1e6',pin:1,ear:1,tone:'#f6d8bf',blush:8}],
 ['凌霄',{}],
 ['兰舟',{bone:54,width:42,full:50,jaw:57,eyeWidth:55,eyeHeight:52,tilt:71,browY:34,browSize:54,arch:51,smile:64,iris:'#397b80',tone:'#ffdbb9',mole:1,dye:'#687792',metal:'#bad9dd',coif:2,fringe:5,pin:4,ear:0,rouge:'#a35a4a',blush:18}],
 ['破虏',{bone:100,width:63,length:76,jaw:78,chin:62,full:33,tone:'#cc9172',browTilt:96,browSize:98,browY:10,eyeHeight:23,tilt:61,smile:28,bridge:82,noseLen:79,root:62,ala:69,mouthWidth:69,beard:1,scar:2,metal:'#b27642',fringe:1,coif:4,iris:'#bf772d',dye:'#32242c',rouge:'#894338'}],
 ['承天',{bone:96,width:58,length:74,jaw:75,chin:57,full:44,tone:'#e3ad84',browTilt:65,browSize:93,browY:22,eyeHeight:30,tilt:69,smile:40,bridge:81,noseLen:73,root:57,ala:61,mouthWidth:62,beard:3,metal:'#f2ba48',coif:6,fringe:1,iris:'#704429',dye:'#221a20'}]
].map(([name,face],i)=>({name,face:cleanFace(i<6?{...classic,...face}:face)}))

