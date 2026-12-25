import {cleanFace,faceGroups} from './visage.js'

// A traveler's album. The places inform the palette, name and character story.
// Preserve all the normal editor channels so a look can be reshaped or recut.
const places=[
 ['燕山','朔雪','凌霄','飞霜','风雪封关前，曾替军中送过最后一封家书。'],
 ['江南','烟雨','砚舟','晚荷','熟悉河网里的每条水巷，凭橹声就能辨船。'],
 ['秦川','宫灯','长风','昭华','长安放灯那夜，曾在城楼上看见过天门。'],
 ['巴蜀','竹影','青崖','雨棠','行过栈道三百里，衣上还带着竹叶清香。'],
 ['河西','流沙','问沙','弦月','跟着驼铃行走，在月牙泉边学会观星。'],
 ['岭南','木棉','南熏','丹荔','木棉开遍渡头时，曾驾一叶扁舟越过鲸海。'],
 ['云贵','银铃','知岚','听泉','藏着一枚山泉磨亮的石子，走到哪里都带着。'],
 ['齐鲁','海岱','望岳','海镜','在泰山顶看过日出，至今记得海天交界的金线。']
]
const men=[
 {},
 {bone:55,width:42,length:62,jaw:43,chin:54,cheeks:44,full:54,tip:55,eyeWidth:58,eyeHeight:48,spacing:55,tilt:40,pupil:53,browY:42,browSize:49,arch:37,browTilt:60,
  bridge:64,noseLen:58,noseTip:48,root:38,ala:41,smile:63,mouthWidth:43,upper:43,lower:61,iris:'#392a25',tone:'#ffdabd',rouge:'#aa5348',mole:1,fringe:5,coif:2,pin:4,metal:'#c2dbd5',dye:'#252b37'},
 {bone:93,width:56,length:73,jaw:68,chin:67,cheeks:62,full:49,eyeWidth:61,eyeHeight:32,spacing:46,tilt:65,pupil:47,browY:29,browSize:84,arch:50,browTilt:56,
  socket:76,bridge:70,noseLen:74,noseTip:64,root:59,ala:61,smile:35,mouthWidth:63,upper:51,lower:57,iris:'#472221',tone:'#e9b892',rouge:'#8f4434',fringe:1,coif:6,dye:'#211c23',metal:'#edb65d'},
 {bone:62,width:45,length:54,jaw:53,chin:60,cheeks:42,full:46,eyeWidth:44,eyeHeight:59,eyeY:52,tilt:54,pupil:60,browY:51,browSize:62,arch:42,browTilt:38,
  bridge:55,noseLen:56,noseUp:46,ala:45,smile:66,bow:38,upper:56,mouthWidth:52,iris:'#61432b',tone:'#f7cda7',fringe:2,coif:4,metal:'#9cd4b1',dye:'#332634',pin:4,blush:21},
 {bone:97,width:48,length:74,jaw:61,chin:57,cheeks:78,full:30,eyeHeight:39,eyeWidth:53,spacing:49,eyeY:58,tilt:32,socket:84,browSize:84,browY:27,browTilt:81,arch:69,
  bridge:79,noseLen:67,noseTip:68,ala:51,root:53,smile:43,mouthWidth:64,lower:55,beard:1,scar:1,iris:'#87531c',tone:'#d2946c',rouge:'#8f473d',fringe:4,coif:2,ear:0,metal:'#d69852',dye:'#402533'},
 {bone:65,width:58,length:51,jaw:57,chin:47,cheeks:59,full:64,eyeHeight:61,spacing:44,eyeWidth:56,tilt:46,pupil:55,browY:37,browSize:69,arch:68,browTilt:41,
  bridge:57,noseLen:55,noseTip:52,noseUp:55,ala:66,smile:79,bow:34,mouthWidth:57,upper:59,lower:55,freckles:21,iris:'#362021',tone:'#dfaa7e',rouge:'#99483d',fringe:0,coif:5,dye:'#231e29',metal:'#ce7845',blush:17},
 {bone:69,width:39,length:69,jaw:49,chin:64,cheeks:52,full:41,eyeY:38,eyeHeight:50,eyeWidth:66,tilt:72,spacing:48,pupil:51,socket:59,browY:29,browSize:53,browTilt:59,arch:23,
  bridge:71,noseLen:60,noseTip:53,ala:35,smile:49,mouthWidth:42,upper:39,lower:45,mark:5,ink:'#2a7876',markSize:30,iris:'#47362b',tone:'#f8ccb0',dye:'#353448',metal:'#cdd9ed',coif:4,fringe:4,ear:2},
 {bone:95,width:66,length:66,jaw:75,chin:66,cheeks:57,full:51,eyeHeight:39,eyeWidth:54,tilt:49,eyeY:52,spacing:51,browSize:89,browY:32,arch:33,browTilt:58,
  bridge:59,noseLen:63,ala:62,root:67,noseTip:57,smile:53,mouthWidth:62,upper:45,lower:41,beard:2,iris:'#402823',tone:'#eab48c',rouge:'#a64f3b',metal:'#ceae6a',coif:4,fringe:1,dye:'#241e22'}
]
const silk={
 bone:24,width:42,length:54,jaw:37,chin:46,tip:54,full:53,cheeks:51,tone:'#ffdeca',
 eyeWidth:54,eyeHeight:53,eyeY:54,tilt:46,spacing:48,pupil:54,socket:47,browY:36,browSize:26,browTilt:38,arch:48,
 iris:'#55322b',bridge:48,noseLen:47,noseTip:52,noseUp:48,ala:41,root:37,rouge:'#b53843',mouthWidth:42,smile:52,upper:50,lower:55,bow:59,
 mark:1,coif:1,fringe:1,ear:2,pin:2,dye:'#221c29',metal:'#efbc6a',blush:35,shadow:40,lash:49
}
const women=[
 {bone:47,width:42,length:64,cheeks:61,full:41,chin:52,jaw:42,eyeHeight:46,eyeWidth:67,tilt:61,pupil:49,socket:58,browSize:37,browY:31,browTilt:63,arch:48,
  bridge:67,noseLen:57,root:45,ala:47,noseTip:55,smile:46,mouthWidth:49,lower:51,mark:1,fringe:4,coif:5,pin:1,ear:3,metal:'#c5cedd',tone:'#fdd5bb',rouge:'#ae2d40',iris:'#391f21',dye:'#211c2b',blush:23},
 {width:35,chin:48,full:50,cheeks:43,eyeHeight:48,tilt:36,browTilt:39,arch:38,browSize:23,browY:42,pupil:59,noseLen:45,mouthWidth:37,upper:47,smile:57,bow:49,
  mark:2,markSize:29,ink:'#c74146',mole:1,coif:2,fringe:1,pin:4,ear:0,metal:'#bfdbcb',rouge:'#b24851',tone:'#ffe3cf',dye:'#202531',blush:29,shadow:32},
 {bone:31,width:59,length:56,jaw:52,chin:48,cheeks:52,full:72,eyeWidth:64,eyeHeight:53,spacing:53,tilt:68,browSize:37,browY:46,arch:69,browTilt:45,pupil:58,
  bridge:57,noseLen:54,ala:52,smile:49,mouthWidth:44,upper:62,lower:64,bow:71,mark:4,markSize:57,ink:'#bd2336',fringe:1,coif:6,pin:3,ear:3,metal:'#f1b451',iris:'#48212a',tone:'#ffdabd',rouge:'#aa1830',lash:67,shadow:60,blush:46},
 {bone:18,width:48,length:45,jaw:43,chin:37,cheeks:53,full:64,eyeWidth:51,eyeHeight:67,spacing:53,eyeY:47,pupil:61,tilt:39,browY:47,browSize:34,browTilt:33,arch:53,
  noseLen:40,noseUp:59,ala:47,upper:56,lower:56,mouthWidth:47,smile:71,coif:1,fringe:2,pin:2,ear:2,mark:1,iris:'#62372b',dye:'#35232d',metal:'#f2bca2',rouge:'#ca4a4a',blush:41,shadow:32,mole:2},
 {bone:46,width:43,length:67,chin:53,full:54,cheeks:62,jaw:48,eyeWidth:61,eyeHeight:68,spacing:46,tilt:42,socket:77,pupil:53,browY:38,browSize:53,browTilt:46,arch:81,
  bridge:70,root:51,noseTip:57,noseLen:56,noseUp:42,ala:46,mouthWidth:54,upper:63,lower:62,smile:49,coif:2,fringe:4,pin:3,ear:3,metal:'#f6ba64',mark:3,ink:'#b45222',iris:'#8d5424',tone:'#eab08e',rouge:'#a72b32',dye:'#41232a',blush:35,shadow:65,lash:70},
 {bone:21,width:53,length:48,chin:48,full:55,jaw:47,cheeks:44,eyeHeight:58,spacing:49,browSize:32,browTilt:49,arch:58,pupil:57,bridge:39,noseUp:61,root:42,ala:56,
  mouthWidth:52,lower:67,bow:35,smile:81,fringe:0,coif:3,pin:2,ear:0,mark:1,freckles:35,iris:'#43251e',tone:'#efb38a',rouge:'#bf493c',dye:'#2a1c22',metal:'#d89043',blush:38},
 {bone:19,width:42,length:53,cheeks:64,eyeWidth:61,eyeHeight:61,tilt:57,pupil:62,browY:49,browSize:37,browTilt:53,arch:37,bridge:54,noseLen:49,ala:42,
  smile:66,upper:53,lower:61,fringe:1,coif:3,pin:3,ear:2,mark:5,ink:'#277974',metal:'#d2e7f5',dye:'#252034',tone:'#f8c8ad',iris:'#3b3024',shadow:49,lash:56,rouge:'#b73750'},
 {bone:36,width:54,length:61,jaw:51,cheeks:55,chin:50,tip:45,eyeWidth:49,eyeHeight:45,eyeY:58,tilt:34,spacing:52,pupil:52,browSize:44,browTilt:43,browY:29,arch:58,
  noseLen:57,bridge:57,ala:45,mouthWidth:46,mouthY:47,upper:46,lower:49,smile:55,fringe:5,coif:1,pin:1,ear:2,mark:1,metal:'#e4cc93',tone:'#fad0af',iris:'#432e27',rouge:'#a6443d',dye:'#212634',blush:22,shadow:21,lash:32}
]
export const regionFaces=[men,women].flatMap((portraits,gender)=>portraits.map((params,i)=>{
 const [region,motif,man,woman,story]=places[i]
 return {id:i+gender*places.length,region,motif,name:gender?woman:man,story,gender,face:cleanFace(gender?{...silk,...params}:params)}
}))
const keys=faceGroups.flatMap(group=>group.fields.map(f=>f.key))
export function regionOf(face){
 if(face.animal||face.clay||face.tress)return
 return regionFaces.find(role=>keys.every(k=>role.face[k]===face[k]))
}
export function wearPortrait(id,original){
 const {face,gender}=regionFaces[id]
 return cleanFace({...face,likeness:id,body:{...original.body,gender}})
}
