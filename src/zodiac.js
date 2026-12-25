import * as T from 'three'
import {kit,eyes} from './zodiac-forms.js'
import {sculpt,types} from './zodiac-skull.js'
import {pinnae,crown} from './zodiac-ears.js'
import {details,ruff,clasp} from './zodiac-details.js'

export const animalHeads=['鼠','牛','虎','兔','龙','蛇','马','羊','猴','鸡','狗','猪','猫','狐','狼','鹿','熊猫']
export const animalCoats=types.map(t=>t[8])
export function createAnimal(index){
 const i=Number.isInteger(index)&&animalHeads[index]?index:0
 const group=new T.Group()
 group.name='灵相 · '+animalHeads[i]
 group.scale.setScalar(.154)
 group.position.set(0,.026,0)
 const k=kit(),model=sculpt(i,k)
 pinnae(i,k,model);crown(i,k,model)
 details(i,k,model);ruff(i,k,model);clasp(i,k,model)
 const gaze=eyes(group,k,model.eye,model.depth),move=k.move
 k.attach(group)
 group.userData.step=(t,pose={})=>{gaze(t,pose);move(t,pose)}
 return group
}
