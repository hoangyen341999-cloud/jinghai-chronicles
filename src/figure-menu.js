import {defaultBody,framePresets,bodyKeys,figureIndex,names} from './physique.js'

export function bodyMenu(face,button){
 const body=face.body||defaultBody()
 const index=figureIndex(body)
 const build=(b,w,h,f)=>{
  const shoulders=11+w,waist=8+b,left=22-shoulders,right=22+shoulders,head=10-h
  return `<svg viewBox="0 0 44 72" aria-hidden="true">
  <circle cx="22" cy="${head}" r="5.3" fill="currentColor"/>
  <path fill="currentColor" d="M19 ${head+5} h6 L${right} ${head+9} Q${right+3} 23 ${right+4} 42 l-4 1 -3 -15 -1 12 2 26 -6 0 -4 -24 -4 24 -6 0 2 -26 -1 -12 -3 15 -4 -1 Q${left-3} 23 ${left} ${head+9}Z" opacity=".29"/>
  <path fill="currentColor" d="M19 ${head+4}h6L${right} ${head+9} L${22+waist} 33 l${2+f} 9H${20-waist-f} l${2+f} -9 L${left} ${head+9}Z M${22-waist} 43 L${22+waist} 43 L${29+b} 67 h-5 L22 46 L20 67 h-5Z"/>
  </svg>`
 }
 return `<div class="lyShape">
 <div class="lyGenders"><strong>性别</strong>${['男','女','自定'].map((v,i)=>button('gender/'+i,v,'','','','aria-pressed="'+(body.gender===i)+'"')).join('')}</div>
 <div class="lyBuilds">${framePresets.map(([name],i)=>button('build/'+i,build(...[[-2,-3,-1,0],[-1,-1,2,0],[0,0,0,0],[2,4,2,0],[4,2,-2,1]][i])+name,'','','','aria-pressed="'+(i===index)+'"')).join('')}</div>
 ${bodyKeys.map((key,i)=>`<div class="lyRange"><label for="ly${key}">${names[i]}</label><input id="ly${key}" data-form="${key}" type="range" min="0" max="100" value="${body[key]}" style="--fill:${body[key]}%"><output>${body[key]}</output></div>`).join('')}
 <p>身形与容貌可自由组合。此处暂时收起披风，方便查看衣袍轮廓。</p></div>`
}
