import {celebrate} from './reward.js'
import {paper} from './chart.js'
import {found} from './memory.js'
import {coupled} from './verse-book.js'
import {beyond,unlocked,atHall} from './cloud-map.js'
import {btn,icon} from './mark.js'
const labels=['外环','中环','内环'],colors=['#fbd088','#7ae5d7','#ffae8d']
export function orbitTrial(sheet,s,api){
 const prior=unlocked(s)
 let turns=prior?[0,0,0]:[6,1,4],moves=0
 sheet.innerHTML=paper('orrery','<div class="orbitBoard"></div>','观星阁')
 const root=sheet.querySelector('.orbitBoard')
 function paint(){
  const complete=unlocked(s)
  const rings=turns.map((k,i)=>{
   const r=126-i*35,c=colors[i]
   return `<g stroke="${c}" fill="none"><circle cx="160" cy="160" r="${r}" opacity=".53"/><circle cx="160" cy="160" r="${r-5}" stroke-dasharray="1 6" opacity=".58"/>
   ${Array.from({length:8},(_,j)=>`<circle transform="rotate(${45*j} 160 160)" cx="160" cy="${160-r}" r="${j===k?8:2.4}" fill="${j===k?c:'#193b52'}"/>`).join('')}
   <circle cx="160" cy="${160-r}" r="12" stroke-width="1.5"/></g>`
  }).join('')
  root.innerHTML=`<svg viewBox="0 0 320 320" role="img" aria-label="三枚星珠均应朝上"><path d="M160 12V307M12 160H308M58 58L262 262M58 262L262 58" stroke="#eac787" opacity=".26"/>${rings}
  <path d="M160 1L166 14L160 12L154 14Z M160 131L166 154L189 160L166 166L160 189L154 166L131 160L154 154Z" fill="#ffeab0"/>
  <circle cx="160" cy="160" r="24" stroke="#ffeab0" fill="none"/></svg>
  <div><small>云上宫阙　/　${complete?'已得星印':'转动 '+moves+' 次'}</small><h3>${complete?'高维空间':'三星归北'}</h3>
  ${complete?`<p>星环已合。开启后，可以穿过墙柱、树干和鲸身。地面仍会托住你。在行游中可随时切换。</p>${btn('dimension',beyond(s)?'关闭穿行':'开启穿行','spark','solid')}`:
  `<p>把三颗星珠都转进正上方的空环。外环带动中环，中环带动内环。先从外环开始。</p>
  ${turns.map((k,i)=>`<div class="turnStar" style="color:${colors[i]}"><button data-rotate="${i}/-1" aria-label="${labels[i]}逆时针">${icon('undo')}</button><span>${labels[i]}　${k?'差 '+Math.min(k,8-k)+' 格':'已合'}</span><button data-rotate="${i}/1" aria-label="${labels[i]}顺时针">${icon('redo')}</button></div>`).join('')}`}
  <div class="dock">${btn('verse/12','吟《水调歌头》','book')}</div></div>`
 }
 root.onclick=e=>{
  const el=e.target.closest('[data-rotate]')
  if(!el||unlocked(s))return
  const [i,k]=el.dataset.rotate.split('/').map(Number)
  turns=coupled(turns,i,k);moves++;api.sfx('note',i*2+3)
  if(!turns.some(Boolean)&&atHall(api.p)){
   found(s,'achievement/dimension','高维空间','在云上的观星阁合拢三道星环，学会越过实体的边界。')
   s.dimension=false
   if(!api.save())api.toast('本机未能保存，请先导出行囊。')
   api.sfx('win')
   celebrate('star','三星归北 · 高维空间','转动 '+moves+' 次　·　星环已合')
  }
  paint()
  root.querySelector('[data-rotate="'+i+'/'+k+'"]')?.focus({preventScroll:true})
 }
 paint()
}
