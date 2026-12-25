import {fitting} from './fitted-form.js'
import {roster} from './cast-data.js'
import {tintSet} from './cast-map.js'
import {cleanFace} from './visage.js'
const colors={16:'#ded7ca',35:'#d9e0ea',42:'#d3c8b9',43:'#716867',39:'#576075',53:'#c8c3bf',55:'#ddd7c9',25:'#322927',36:'#342d2d',50:'#3a3330',19:'#192735',30:'#381e19',34:'#2a2022',45:'#352825',48:'#36221e',54:'#241f31'}
export const broad=id=>[7,17,21,23,25,31,36,38,42,50,55].includes(id)
const thick=new Set([17,23,25,31,36,38,50])
const jewels=new Set([26,28,30,32,33,35,37,39,41,44,46,51,54,59,62])
export const castList=roster.map(([code,name,job,place,story,gender],index)=>{
 const id=index+16,warrior=thick.has(id),older=[42,43,50,53,55].includes(id)
 const face=cleanFace({
  likeness:id,body:fitting[id]?.body||{gender,height:warrior?55:older?44:50,shoulder:warrior?76:gender?39:56,muscle:warrior?73:gender?36:52,girth:warrior?61:gender?39:48,leg:gender?57:50},
  coif:gender?2:5,fringe:gender?1:4,ear:fitting[id]?([30,37,41].includes(id)?3:[27,29,33,39,44,51,56].includes(id)?0:1):jewels.has(id)?[30,37,41].includes(id)?3:id===26||id===35?2:0:1,
  pin:1,mark:1,tone:tintSet[id][1],dye:colors[id]||['#1a191e','#282022','#221b1e','#231d20'][index%4],
  metal:'#ecb85d',iris:[16,19,39,47].includes(id)?'#4d656f':'#543327',
  browSize:gender?38:warrior?70:54,lash:gender?60:16,shadow:gender?32:12,blush:gender?32:14,
  bone:warrior?80:gender?42:64,width:warrior?56:gender?44:49,smile:[18,26,27,29,30,37,41,42,48,51,58,62].includes(id)?68:47,
  length:gender?45:55,jaw:gender?38:warrior?64:50,rouge:gender?'#b65051':'#9d534b'
 })
 return {id,code,name,job,place,gender,story,face,region:code,motif:job}
})
export const castById=id=>castList[id-16]
export const castByCode=code=>castList.find(x=>x.code===code)
export const woman=id=>id<16?id>=8:!!castById(id)?.gender
export const candidate=id=>id>=16&&id<=35
export const groupId=code=>code.startsWith('N')?'江湖故人':code.startsWith('M')?'男侠新相':code.startsWith('F')?'女侠新相':'水榭宾客'
export const newFace=(id,original={})=>{
 const {face,gender}=castById(id)
 return cleanFace({...face,body:{...face.body,...original.body,gender}})
}
