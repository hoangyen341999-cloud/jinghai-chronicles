import {residents,havens,age,clarity,phase,exists,other,reachable} from './siege-rules.js'
import {islands,sites} from './atlas.js'
import {regions} from './regions.js'
import {icon} from './mark.js'
import {dialogue} from './dialogue.js'

export const action=(id,html,cls='',attrs='')=>`<button type="button" data-watch="${id}" class="${cls}" ${attrs}>${html}</button>`
export const glyph=(type)=>`<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${[
 'M6 30Q30 4 54 30Q30 56 6 30ZM30 18A12 12 0 1 0 30 42A12 12 0 1 0 30 18M30 24V36M25 30H35',
 'M31 5C24 12 14 10 12 22Q11 32 21 32Q29 32 29 26Q28 20 23 23M39 12Q54 22 43 34L25 53M8 40L21 48L38 26',
 'M29 4C36 18 42 16 39 30Q46 27 46 21C56 41 40 55 29 55S8 44 15 24Q18 32 21 33C19 19 29 16 29 4ZM30 29Q16 43 30 49Q41 45 30 29Z',
 'M29 4L35 15V39L29 44L24 39V15ZM29 18V54M12 37L29 44L47 37M25 53H33M17 11L16 30L10 24ZM43 11L44 30L50 24Z'
 ][type]}"/></svg>`
const marks=['壹','贰','叁','肆']
export const faceLine=i=>`<span>${marks[i]}</span>　${residents[i].sign}`
export const siteName=k=>k==='sword'?'剑阁':'炉火'
export function frontTitle(w){
 if(w.outcome==='won')return '天光已还'
 if(w.outcome==='lost')return '夜阑'
 const a=age(w)
 if(a>=134)return '万物成尘'
 if(a>=84)return siteName(w.last)+' · 最后一战'
 if(a>=64)return siteName(other(w.last))+'将熄'
 if(a>=30)return '书院将倾'
 if(a>=0)return '外岛沉没'
 if(a>=-60)return '最后一刻'
 return '四印守灯'
}
export function currentHint(w){
 if(w.outcome==='won')return '天魔已退，今后不必再赶路。'
 if(w.last)return havens[w.last].name+'尚在。此刻回身，仍可拔剑。'
 if(age(w)>=0)return '天隙正在吞没群岛。赶往剑阁或炉火，选你要守的地方。'
 return w.known===4?'四印已齐，去剑气长城对付域外天魔。':('第'+marks[w.known]+'印 · '+residents[w.known].sign+'　去'+residents[w.known].place+'找'+residents[w.known].name+'。')
}
const stars=Array.from({length:92},(_,i)=>`<circle cx="${i*173.7%480}" cy="${(i*i*5.258+11)%395}" r="${i%3?.68:1.16}" opacity="${.18+i%4*.13}"/>`).join('')
export function chartFace(w){
 const map=[[0,0,'书院','campus'],...islands.map(q=>[q.x,q.z,q.name,q.id]),...regions.map(q=>[q.x,q.z,q.id==='sword'?'照雪剑阁':q.id==='forge'?'赤霄炉火':q.name,q.id])]
 const scale=1.42
 const path=map.map(([x,z])=>`M240 212L${240+x*scale} ${212+z*scale}`).join(' ')
 return `<svg class="sqSkyMap" viewBox="0 0 480 400" aria-label="山海战况">
  <defs><radialGradient id="sqHaze"><stop stop-color="#297783" stop-opacity=".55"/><stop offset="1" stop-color="#0d263a" stop-opacity=".07"/></radialGradient></defs>
  <circle cx="240" cy="212" r="181" fill="url(#sqHaze)"/>
  <g fill="#eed187">${stars}</g>
  <g stroke="#c5dddb" stroke-opacity=".23" fill="none">
   <path d="${path}"/><circle cx="240" cy="212" r="83"/><circle cx="240" cy="212" r="133" stroke-dasharray="3 8"/><circle cx="240" cy="212" r="179"/><circle cx="240" cy="212" r="184"/>
  </g>
  ${sites.map(q=>`<circle cx="${240+q.x*scale}" cy="${212+q.z*scale}" r="3.2" fill="${exists(w,q)?'#b6eff8':'#874652'}"/>`).join('')}
  ${map.map(([x,z,label,key])=>{
   const refuge=havens[key],alive=exists(w,{x,z}),color=alive?refuge?.tint||'#efd8a2':'#a77779'
   return `<g transform="translate(${240+x*scale},${212+z*scale})" fill="${color}" stroke="${color}">
   <circle r="${refuge?19:13}" fill="#071926" opacity=".82"/>
   ${alive?`<path d="M-9 3L-2 -6L2 0L5 -4L10 4H-10Z" stroke="none"/>`:'<path d="M-5 -5L5 5M5 -5L-5 5" stroke-width="2"/>'}
   <text text-anchor="middle" y="${refuge?37:29}" stroke="none" font-size="${refuge?17:14}">${label}</text></g>`
  }).join('')}
 </svg>`
}
export function watchBook(w){
 const won=w.outcome==='won'
 return `<section class="sqIndex" role="dialog" aria-modal="true" aria-label="守城手记">
  <header><div><small>鲸 海 纪 元　 /　 第 ${w.cycle} 日</small><h2>守城手记 <time class="sqTime"></time></h2></div>
   ${action('back',icon('close'),'sqClose','aria-label="返回"')}</header>
  <div class="sqInfo"><div class="sqCart">${chartFace(w)}
   <p>${won?'天隙合拢。朱桥上的灯火里，十岛一一重现。':age(w)<0?'鲸驮来十岛的记忆，藏在最后一盏灯里。24 分钟后魔潮吞岛。寻四印，登长城，守住回家的路。':'点亮的岛屿尚在。你留守的那一地，会坚持到最后。'}</p>
  </div>
  <div class="sqRecord"><small>${won?'守城有功':frontTitle(w)}　 ·　剑印 ${clarity(w)} / 4</small>
  <p>${currentHint(w)}</p>
  ${residents.map((q,i)=>{
   const lit=i<clarity(w),alive=reachable(w,q)
   return action('talk/'+i,`${glyph(i)}<div><b>${q.name}　<em>${q.place}</em></b><small>${lit?q.gift:i===w.known?'寻访 · '+q.job:'先向'+residents[i-1]?.name+'问个明白'}</small></div><span>${lit?'已悟':alive?i===w.known?'前往':'拜访':exists(w,q)?'路断':'已散'}</span>`,'sqCard '+(lit?'lit':w.known===i?'now':''),alive?'':'disabled')
  }).join('')}</div></div>
  <footer>${!won&&age(w)<0?action('fronts','十岛烽火','sqSoft'):''}
   ${won?action('again','重走此日','sqSoft'):action('go/sword','去剑阁','sqSoft',w.last==='forge'?'disabled':'')+action('go/forge','去炉火','sqSoft',w.last==='sword'?'disabled':'')}
   ${won?action('back','继续游历','sqBright'):action('battle',icon('blade')+(w.last?'迎战天魔':'登剑气长城'),'sqBright')}</footer>
 </section>`
}
export function talkCard(w,i,part){
 const r=residents[i],heard=w.heard&(1<<i),marked=i<clarity(w)
 const revisits=['少侠，桥上的灯我又挂起来了。你看，海面上又有了你和我的倒影。','从前不敢敲的最后一拍，今天总算能敲响了。请坐，给你单独奏上一曲。','我把最后一点炉火留着，给你温了一壶茶。剑先搁在这儿吧。','百年前我问师父，为何学剑？他说，为了有一天可以不用拔剑。今日我懂了。']
 let line=marked?w.outcome==='won'?revisits[i]:r.after:r.intro,actions=''
 const next=()=>clarity(w)>=4?action('battle','登城迎敌','sqBright'):action('talk/'+w.known,'去见'+residents[w.known].name,'sqBright')
 if(part==='hit'){
  line=r.hit;actions=next()
 }else if(marked){
  actions=action('memory','回想剑印','sqSoft')+(w.outcome==='won'?'':next())
  if(part==='memory')line=r.hit
 }else if(i>w.known){
  line='这事要从头说起。'+currentHint(w);actions=next()
 }else if(part==='more'||part==='wrong'||part==='ask'){
  line=part==='ask'?r.question:(part==='more'?r.more:r.wrong)+' '+r.question
  actions=r.answers.map((a,k)=>action('reply/'+k,a,'sqSoft')).join('')
 }else actions=action('more',r.ask,'sqSoft')+action('ask',heard?'再试一次':'我来试试','sqBright')
 return dialogue({
  kind:'sqTalk',label:'与'+r.name+'交谈',who:r.name,job:r.job,mark:glyph(i),
  header:`${action('book',icon('book')+'手记','mHome')}<small>${r.place} · ${r.sign}印</small><time class="sqTime"></time>${action('back',icon('close'),'sqClose','aria-label="结束交谈"')}`,
  body:`<p>${line}</p><footer>${actions}</footer>`
 })
}
