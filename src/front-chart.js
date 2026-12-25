import {fronts,front,total} from './front-rules.js'
import {action} from './siege-ink.js'
import {icon} from './mark.js'
const locations=[[15,32],[84,48],[44,10],[65,89],[86,68],[35,91],[14,52],[39,29],[76,23],[49,56]]
const pct=n=>Math.floor(n*100)+'%'
const path=locations.map(([x,y])=>'M245 280L'+5*x+' '+5*y).join('')
const nebula=Array.from({length:175},(_,i)=>`<circle cx="${(i*47.344)%500}" cy="${(i*i*1.756)%500}" r="${i%5?.72:1.23}" fill="#f3e6b6" opacity="${.09+i%8*.062}"/>`).join('')
const compass=Array.from({length:120},(_,i)=>`<path transform="rotate(${i*3} 250 250)" d="M250 12v${i%5?4:10}"/>`).join('')
const shores=locations.map(([x,y],i)=>{
 const k=i===9?59:i<4?49:33
 return [1.38,1.17,1,.87,.67,.5].map((s,j)=>`<polygon fill="${j===2?'#37667377':'none'}" stroke="${j>1?'#84c6c582':'#488c9947'}" points="${Array.from({length:66},(_,n)=>{
  const a=n*Math.PI/33,r=k*s*(1+.096*Math.sin(i+a*5)+.07*Math.cos(a*13)+.09*Math.cos(a*3-i))
  return (5*x+r*Math.cos(a)).toFixed(1)+','+(5*y+r*Math.sin(a)*.76).toFixed(1)
 }).join(' ')}"/>`).join('')
}).join('')
export function orderMap(){
 return `<section class="ftMap" role="dialog" aria-modal="true" aria-label="十岛烽火">
 <header><div><small>剑 气 长 城　 /　 灭 世 之 战</small><h2>十岛烽火 <time class="sqTime"></time></h2></div>
 <div class="ftRow">${action('book','寻访四印','sqSoft')}${action('back',icon('close'),'sqClose','aria-label="返回山海"')}</div></header>
 <div class="ftMapGrid"><div class="ftSea"><svg viewBox="0 0 500 500">${nebula}
 <g stroke="#eacc8c4d" fill="none"><circle cx="250" cy="250" r="235"/><circle cx="250" cy="250" r="222"/><circle cx="250" cy="250" r="140" stroke-dasharray="2 9"/>${compass}<path d="${path}" stroke-dasharray="4 6"/></g>${shores}</svg>
 ${locations.map(([x,y],i)=>action('look/'+fronts[i].id,'<i></i>'+fronts[i].name+'<span></span>','ftPin',`style="left:${x}%;top:${y}%"`)).join('')}</div>
 <div class="ftRight"><div class="ftStats"></div><div class="ftSite"></div>
 <div class="ftActions">${action('deploy','出战','sqBright')}${action('relic','赴仙宫 · 请神器','sqSoft')}</div>
 <p class="ftRule">守军没有援兵。魔兵死后会自爆，漏过金线会加剧侵蚀。净化污染，撑过全部魔潮。守住一岛，对天魔的破甲伤害增加 5%。</p>
 <div class="ftFoot">${action('scout/rift','俯瞰战局','sqSoft')}${action('battle','直面域外天魔　→','sqBare')}</div></div></div></section>`
}
export function updateOrders(box,w,id){
 const site=front(id)||fronts[0],g=w.sites[site.i]
 const stat=(k)=>w.sites.filter(q=>q.result===k).length
 const set=(el,text)=>{if(el.innerHTML!==text)el.innerHTML=text}
 box.querySelectorAll('.ftPin').forEach((el,i)=>{
  const f=w.sites[i]
  el.classList.toggle('chosen',i===site.i);el.dataset.result=f.result
  el.setAttribute('aria-pressed',i===site.i)
  el.style.setProperty('--ink',f.result==='saved'?'#92fff3':f.result?'#ada2b5':f.taint>.45?'#ff9366':'#ffe0a4')
  set(el.querySelector('span'),f.result==='saved'?'已守住':f.result?'已同化':`${f.guards.length}人 · ${pct(f.taint)}`)
 })
 set(box.querySelector('.ftStats'),`<span>守住 <b>${stat('saved')}</b></span><span>陷落 <b>${stat('lost')}</b></span><span>气血 <b>${Math.ceil(w.hp)}</b></span>`)
 set(box.querySelector('.ftSite'),`<small>${site.unit}　/　${g.result==='saved'?'此地安澜':g.result?'同化已尽':site.risk>1.15?'危急':'交战中'}</small><h3>${site.name}</h3><p>${g.result==='saved'?'山门依旧，生还的守军向你拱手致意。':g.result?'岛防已毁。击败天魔，才能令山海复原。':site.line}</p>
 <div class="ftMeters">守军　${g.guards.length} / ${site.count} <span>侵蚀　${pct(g.taint)}</span></div>
 <div class="ftThin"><i style="width:${pct(g.taint)}"></i></div>
 <div class="ftTotals">魔军余 ${total-g.kills-g.allied-g.breach}　·　亲斩 ${g.kills}　·　越线 ${g.breach}</div>`)
 const go=box.querySelector('[data-watch=deploy]'),r=box.querySelector('[data-watch=relic]')
 go.disabled=!!g.result;set(go,g.result==='saved'?'已守住':g.result?'已陷落':'驰援'+site.name)
 r.disabled=w.relic;set(r,w.relic?'已执 · 长明星':'仙宫取神器')
}
export const ritual=['鲸','月','潮']
export function shrine(chord='',error=false){
 return `<section class="ftAltar" role="dialog" aria-label="云上仙宫">
 <small>云 上 仙 宫　/　灭 世 神 器</small><h2>长明星</h2>
 <p>${chord.length===3?'剑开星芒，弓化三矢。以「星落」扫荡魔众，净去大片秽土。':error?'星序有误。再听一回，谁先出海？':'鲸出海，月出山，潮来万里。'}</p>
 <div class="ftKeys">${chord.length===3?action('receive','执神器 · 回战图','sqBright'):['潮','鲸','月'].map(k=>action('seal/'+k,k,'',chord.includes(k)?'disabled':'')).join('')}</div>
 ${chord.length<3?'<small>依诗意点印　·　'+chord.length+' / 3</small>':''}${action('fronts','返回战图','sqBare')}</section>`
}
